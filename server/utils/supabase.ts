// Kết nối Supabase phía server. Service role key CHỈ tồn tại ở đây (runtimeConfig riêng của server).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createError, getHeader, type H3Event } from 'h3'
import type { AppRole, Profile } from '../../app/types/account'

let admin: SupabaseClient | null = null

function cfg(event?: H3Event) {
  const c = useRuntimeConfig(event)
  const url = String(c.public.supabaseUrl || '')
  const anon = String(c.public.supabaseAnonKey || '')
  const service = String(c.supabaseServiceRoleKey || '')
  if (!url || !anon || !service) throw createError({ statusCode: 503, statusMessage: 'Máy chủ chưa cấu hình Supabase.' })
  return { url, anon, service, emailDomain: String(c.public.accountEmailDomain || 'tk.example.com') }
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }

/** Client quyền quản trị (bỏ qua RLS) — luôn tự kiểm tra quyền trước khi dùng. */
export function supabaseAdmin(event?: H3Event): SupabaseClient {
  if (!admin) { const c = cfg(event); admin = createClient(c.url, c.service, noSession) }
  return admin
}
/** Client ẩn danh mới cho mỗi lần dùng (đăng nhập/đăng ký thay người dùng). */
export function supabaseAnon(event?: H3Event): SupabaseClient {
  const c = cfg(event)
  return createClient(c.url, c.anon, noSession)
}
/** Email nội bộ cho tài khoản đơn vị (không có email thật, không bao giờ gửi thư). */
export const internalEmail = (username: string, event?: H3Event) => `${username}@${cfg(event).emailDomain}`
export const isInternalEmail = (email: string | undefined, event?: H3Event) => !!email && email.endsWith('@' + cfg(event).emailDomain)

export interface AuthContext { userId: string; profile: Profile }

/*
 * Bộ nhớ đệm xác thực ngắn hạn (20 giây, trong một tiến trình máy chủ): các lần gọi API liên tiếp của cùng
 * một phiên khỏi phải hỏi Supabase 2 lượt (xác thực token + đọc hồ sơ) mỗi lần. Khi sửa hồ sơ / khóa / đổi
 * mật khẩu thì gọi `forgetAuth()` để hiệu lực ngay.
 */
const AUTH_TTL = 20_000
const authCache = new Map<string, { ctx: AuthContext; at: number }>()
export function forgetAuth(userId?: string) {
  if (!userId) { authCache.clear(); return }
  for (const [k, v] of authCache) if (v.ctx.userId === userId) authCache.delete(k)
}

/** Đọc Bearer token, xác thực với Supabase và nạp hồ sơ. */
export async function requireUser(event: H3Event, roles?: AppRole[]): Promise<AuthContext> {
  const header = getHeader(event, 'authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw createError({ statusCode: 401, statusMessage: 'Chưa đăng nhập.' })
  let ctx = authCache.get(token)?.at && Date.now() - authCache.get(token)!.at < AUTH_TTL ? authCache.get(token)!.ctx : null
  if (!ctx) {
    const sb = supabaseAdmin(event)
    const { data, error } = await sb.auth.getUser(token)
    if (error || !data.user) throw createError({ statusCode: 401, statusMessage: 'Phiên đăng nhập hết hạn.' })
    const { data: profile } = await sb.from('profiles').select('*').eq('id', data.user.id).maybeSingle<Profile>()
    if (!profile) throw createError({ statusCode: 403, statusMessage: 'Tài khoản chưa có hồ sơ.' })
    ctx = { userId: data.user.id, profile }
    if (authCache.size > 500) authCache.clear()
    authCache.set(token, { ctx, at: Date.now() })
  }
  if (ctx.profile.disabled) throw createError({ statusCode: 403, statusMessage: 'Tài khoản đã bị khóa.' })
  if (roles && !roles.includes(ctx.profile.role)) throw createError({ statusCode: 403, statusMessage: 'Không có quyền thực hiện thao tác này.' })
  return ctx
}

/** Danh sách id trung đội mà cán bộ được thao tác (admin: mọi trung đội). */
export async function manageablePlatoons(event: H3Event, me: Profile): Promise<string[]> {
  const sb = supabaseAdmin(event)
  if (me.role === 'platoon') return me.unit_id ? [me.unit_id] : []
  if (me.role === 'admin') {
    const { data } = await sb.from('units').select('id').eq('kind', 'platoon')
    return (data || []).map(u => u.id as string)
  }
  return []
}

export async function audit(event: H3Event, actorId: string, action: string, target: string, detail: Record<string, unknown> = {}) {
  try { await supabaseAdmin(event).from('audit_log').insert({ actor_id: actorId, action, target, detail }) } catch { /* nhật ký không chặn thao tác chính */ }
}

/**
 * Mật khẩu tạm lưu MÃ HÓA (AES-256-GCM). Khóa dẫn xuất từ service role key ⇒ chỉ server giải mã được.
 * Xóa khi người dùng tự đổi mật khẩu.
 */
async function tempKey(event?: H3Event): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`morse-temp-pw:${cfg(event).service}`))
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
}
const b64 = (u: Uint8Array) => Buffer.from(u).toString('base64')
export async function saveTempPassword(event: H3Event, userId: string, password: string): Promise<void> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const enc = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await tempKey(event), new TextEncoder().encode(password)))
  await supabaseAdmin(event).from('temp_passwords').upsert({ user_id: userId, secret: `${b64(iv)}.${b64(enc)}`, created_at: new Date().toISOString() })
}
export async function readTempPasswords(event: H3Event, userIds: string[]): Promise<Record<string, string>> {
  if (!userIds.length) return {}
  const { data } = await supabaseAdmin(event).from('temp_passwords').select('user_id, secret').in('user_id', userIds)
  const key = await tempKey(event)
  const out: Record<string, string> = {}
  for (const r of (data || []) as { user_id: string; secret: string }[]) {
    try {
      const [iv, enc] = r.secret.split('.').map(x => new Uint8Array(Buffer.from(x!, 'base64')))
      out[r.user_id] = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv! }, key, enc!))
    } catch { /* khóa đổi (service role key mới) ⇒ không giải mã được, bỏ qua */ }
  }
  return out
}
export async function clearTempPassword(event: H3Event, userId: string): Promise<void> {
  await supabaseAdmin(event).from('temp_passwords').delete().eq('user_id', userId)
}

/** Mật khẩu ngẫu nhiên dễ đọc (bỏ ký tự dễ nhầm 0/O, 1/l). */
export function randomPassword(len = 10): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join('')
}
