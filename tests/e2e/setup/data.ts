// Dữ liệu kiểm thử: đơn vị + tài khoản e2e.* trên Supabase thật. Tạo ở global-setup, xóa ở global-teardown.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const HERE = path.dirname(fileURLToPath(import.meta.url))

const ROOT = path.resolve(HERE, '../../..')
if (fs.existsSync(path.join(ROOT, '.env'))) process.loadEnvFile(path.join(ROOT, '.env'))

export const STATE_FILE = path.join(HERE, '..', '.state.json')
export const COMPANY = 'Đại đội Kiểm thử (tự động)'
export const PLATOONS = ['TĐ Kiểm thử 1', 'TĐ Kiểm thử 2']
export const PREFIX = 'e2e.'
export const INDIE_EMAIL = 'e2e-tudo@morse-e2e.test'

export type Role = 'admin' | 'company' | 'platoon' | 'student' | 'independent'
export interface TestUser { key: string; username: string; full_name: string; role: Role; id: string; password: string; email: string; unit_id: string | null }
export interface State { companyId: string; platoonIds: string[]; users: Record<string, TestUser>; domain: string }

export function env() {
  const url = process.env.NUXT_PUBLIC_SUPABASE_URL!, anon = process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY!, service = process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY!
  if (!url || !anon || !service) throw new Error('Thiếu biến Supabase trong .env')
  return { url, anon, service, domain: process.env.NUXT_PUBLIC_ACCOUNT_EMAIL_DOMAIN || 'tk.example.com' }
}
export const admin = (): SupabaseClient => createClient(env().url, env().service, { auth: { persistSession: false, autoRefreshToken: false } })
export const readState = (): State => JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) as State

/** Xóa mọi thứ của các lần chạy trước (kể cả lần bị ngắt giữa chừng). */
export async function cleanup(sb = admin()): Promise<void> {
  const { data: users } = await sb.from('profiles').select('id').like('username', `${PREFIX}%`)
  const ids = (users || []).map(u => u.id as string)
  // Tài khoản do kịch bản tạo qua giao diện (tên tự sinh, không có tiền tố) nằm trong đơn vị test.
  const { data: comps0 } = await sb.from('units').select('id').eq('name', COMPANY).eq('kind', 'company')
  const unitIds = (comps0 || []).map(c => c.id as string)
  if (unitIds.length) {
    const { data: subs } = await sb.from('units').select('id').in('parent_id', unitIds)
    unitIds.push(...(subs || []).map(s => s.id as string))
    const { data: inUnits } = await sb.from('profiles').select('id').in('unit_id', unitIds)
    ids.push(...(inUnits || []).map(u => u.id as string))
  }
  // người tự học e2e (đăng nhập bằng email)
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 })
  for (const u of list?.users || []) if (u.email === INDIE_EMAIL || u.email?.startsWith(PREFIX)) ids.push(u.id)
  const uniq = [...new Set(ids)]
  if (uniq.length) await sb.from('audit_log').delete().in('actor_id', uniq)
  for (const id of uniq) await sb.auth.admin.deleteUser(id).catch(() => {})
  const { data: comps } = await sb.from('units').select('id').eq('name', COMPANY).eq('kind', 'company')
  for (const c of comps || []) {
    await sb.from('units').delete().eq('parent_id', c.id)   // trung đội (bài kiểm tra xóa theo cascade)
    await sb.from('units').delete().eq('id', c.id)
  }
}

const strong = () => `E2e-${crypto.randomBytes(9).toString('base64url')}`

/** Tạo đơn vị, tài khoản các vai trò và lịch sử luyện mẫu. */
export async function seed(): Promise<State> {
  const sb = admin()
  const { domain } = env()
  await cleanup(sb)
  const { data: c, error: cErr } = await sb.from('units').insert({ name: COMPANY, kind: 'company' }).select('id').single()
  if (cErr) throw new Error('Không tạo được đơn vị test: ' + cErr.message)
  const platoonIds: string[] = []
  for (const name of PLATOONS) {
    const { data: p } = await sb.from('units').insert({ name, kind: 'platoon', parent_id: c!.id }).select('id').single()
    platoonIds.push(p!.id)
  }
  const [P1, P2] = platoonIds as [string, string]
  const specs: Omit<TestUser, 'id' | 'password' | 'email'>[] = [
    { key: 'admin', username: 'e2e.quantri', full_name: 'E2E Quản Trị', role: 'admin', unit_id: null },
    { key: 'company', username: 'e2e.daidoi', full_name: 'E2E Cán Bộ Đại Đội', role: 'company', unit_id: c!.id },
    { key: 'td1', username: 'e2e.td1', full_name: 'E2E Cán Bộ Trung Đội Một', role: 'platoon', unit_id: P1 },
    { key: 'td2', username: 'e2e.td2', full_name: 'E2E Cán Bộ Trung Đội Hai', role: 'platoon', unit_id: P2 },
    { key: 'hv1', username: 'e2e.hv1', full_name: 'Nguyễn Văn An', role: 'student', unit_id: P1 },
    { key: 'hv2', username: 'e2e.hv2', full_name: 'Trần Minh Bảo', role: 'student', unit_id: P1 },
    { key: 'hv3', username: 'e2e.hv3', full_name: 'Lê Quốc Cường', role: 'student', unit_id: P2 },
    { key: 'hvnew', username: 'e2e.hvmoi', full_name: 'Phạm Học Viên Mới', role: 'student', unit_id: P1 },
    { key: 'tudo', username: 'e2e.tudo', full_name: 'E2E Người Tự Học', role: 'independent', unit_id: null },
  ]
  const users: Record<string, TestUser> = {}
  for (const s of specs) {
    const password = strong()
    const email = s.role === 'independent' ? INDIE_EMAIL : `${s.username}@${domain}`
    const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { kind: s.role === 'independent' ? 'self' : 'unit' } })
    if (error || !data.user) throw new Error(`Tạo ${s.username}: ${error?.message}`)
    const { error: pErr } = await sb.from('profiles').insert({
      id: data.user.id, username: s.username, full_name: s.full_name, role: s.role, unit_id: s.unit_id,
      must_change_password: s.key === 'hvnew',            // học viên mới: bắt đổi mật khẩu
    })
    if (pErr) throw new Error(`Hồ sơ ${s.username}: ${pErr.message}`)
    users[s.key] = { ...s, id: data.user.id, password, email }
  }
  // Lịch sử luyện 10 ngày cho học viên (để có số liệu theo dõi / xếp hạng)
  const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const skill: Record<string, number> = { hv1: 0.95, hv2: 0.8, hv3: 0.88 }
  for (const k of Object.keys(skill)) {
    const rows = []
    for (let d = 9; d >= 0; d--) {
      const ts = Date.now() - d * 864e5 - 3600e3
      const per: Record<string, [number, number]> = {}
      let n = 0, ok = 0
      for (let i = 0; i < 80; i++) { const ch = LET[(i * 7 + d) % 26]!; const good = ((i * 13 + d) % 100) / 100 < skill[k]!; per[ch] ||= [0, 0]; per[ch][0]++; n++; if (good) { per[ch][1]++; ok++ } }
      rows.push({ user_id: users[k]!.id, id: `e2e:${k}:${d}`, type: 'session', updated_at: ts, deleted: false,
        data: { ts, mode: 'koch', cpm: 20 + Math.round(skill[k]! * 10), sec: 600 + d * 30, n, correct: ok, wrong: n - ok, missed: 0, acc: ok / n, per, conf: {} } })
    }
    await sb.from('user_records').upsert(rows)
  }
  const state: State = { companyId: c!.id, platoonIds, users, domain }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2))
  return state
}
