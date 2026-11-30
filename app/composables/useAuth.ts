import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import type { Profile, Unit } from '~/types/account'
import { isManager, normalizeUsername } from '~/types/account'
import type { DbRecord } from '~/types'
import { clearCached } from './useCached'
import { clearAllLocal, dirtyRecords, hasLocalData, markAllDirty, resetSyncCursor, setSyncTransport, syncNow } from '~/utils/db'

// Trạng thái đăng nhập dùng chung toàn ứng dụng (SPA nên dùng biến cấp module).
let client: SupabaseClient | null = null
const session = ref<Session | null>(null)
const profile = ref<Profile | null>(null)
const units = ref<Unit[]>([])
const ready = ref(false)
const OWNER = 'morse:owner'
// Chế độ khôi phục mật khẩu: liên kết trong thư tạo phiên đăng nhập ngay, nhưng người dùng
// chỉ được coi là đã đăng nhập sau khi đặt xong mật khẩu mới.
const RECOVERY = 'morse:recovery'
/** Bản sao hồ sơ + đơn vị trên máy (dùng khi mất mạng); xóa khi đăng xuất. */
const PROFILE_CACHE = 'morse:profile'
const recovering = ref(false)
const recoveryName = ref('')
let started = false

/** Client Supabase phía trình duyệt (khóa anon, được RLS bảo vệ). null nếu chưa cấu hình. */
export function useSupabase(): SupabaseClient | null {
  if (client) return client
  const c = useRuntimeConfig().public as { supabaseUrl?: string; supabaseAnonKey?: string }
  if (!c.supabaseUrl || !c.supabaseAnonKey) return null
  // Supabase đọc rồi xóa #access_token...&type=recovery khỏi URL; ghi nhận trước khi tạo client.
  if (location.hash.includes('type=recovery')) sessionStorage.setItem(RECOVERY, '1')
  client = createClient(c.supabaseUrl, c.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'morse-auth', flowType: 'implicit' },
  })
  return client
}

/** Gọi API server kèm token đăng nhập; lỗi trả về thông điệp tiếng Việt của server. */
export async function authFetch<T>(url: string, body?: unknown): Promise<T> {
  const sb = useSupabase()
  // Lấy token mới nhất từ Supabase (tự làm mới nếu đã hết hạn, ví dụ tab để lâu).
  const current = async () => (sb ? (await sb.auth.getSession()).data.session?.access_token : undefined) ?? session.value?.access_token
  const call = (token?: string) => ($fetch as (u: string, o: object) => Promise<T>)(url, { method: 'POST', body: body ?? {}, headers: token ? { Authorization: `Bearer ${token}` } : {} })
  const message = (e: unknown) => {
    const err = e as { data?: { statusMessage?: string; message?: string }; statusMessage?: string; message?: string }
    return err.data?.statusMessage || err.data?.message || err.statusMessage || err.message || 'Lỗi kết nối máy chủ'
  }
  const token = await current()
  try {
    return await call(token)
  } catch (e) {
    if ((e as { statusCode?: number }).statusCode !== 401 || !token || !sb) throw new Error(message(e))
    // Token bị từ chối (hết hạn/bị thu hồi): làm mới phiên rồi thử lại một lần.
    const { data, error } = await sb.auth.refreshSession()
    if (error || !data.session) throw new Error('Phiên đăng nhập đã hết hạn. Hãy đăng xuất rồi đăng nhập lại.')
    session.value = data.session
    try { return await call(data.session.access_token) } catch (e2) { throw new Error(message(e2)) }
  }
}

async function loadProfile(): Promise<void> {
  const sb = useSupabase()
  const uid = session.value?.user.id
  if (!sb || !uid) { profile.value = null; return }
  // Mất mạng / mạng chập chờn: dùng bản hồ sơ đã lưu trên máy để vẫn "đang đăng nhập" (không bị coi như đăng xuất).
  // Thư viện Supabase tự thử lại nhiều lần khi lỗi mạng ⇒ không chờ: đang ngoại tuyến thì dùng ngay bản lưu,
  // còn có mạng thì chờ tối đa 6 giây.
  const cacheKey = `${PROFILE_CACHE}:${uid}`
  const useCache = (): boolean => {
    try {
      const c = JSON.parse(localStorage.getItem(cacheKey) || 'null') as { profile: Profile; units: Unit[] } | null
      if (c?.profile) { profile.value = c.profile; units.value = c.units ?? []; return true }
    } catch { /* bản lưu hỏng: bỏ qua */ }
    return false
  }
  if (!navigator.onLine && useCache()) return
  type Res<T> = { data: T | null; error: unknown }
  const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), 6000))
  // Hồ sơ và danh sách đơn vị tải SONG SONG (bảng đơn vị nhỏ, ai đăng nhập cũng được đọc) — bớt một lượt chờ mạng.
  const res = await Promise.race([
    Promise.all([
      sb.from('profiles').select('*').eq('id', uid).maybeSingle<Profile>() as unknown as Promise<Res<Profile>>,
      sb.from('units').select('*').order('name') as unknown as Promise<Res<Unit[]>>,
    ]),
    timeout,
  ])
  if (!res || res[0].error || res[1].error) {
    if (useCache()) return
    if (!res) return                                   // quá lâu, chưa có bản lưu: giữ nguyên trạng thái hiện tại
  }
  const [{ data }, { data: u }] = res!
  profile.value = data
  const all = (u || []) as Unit[]
  if (data && isManager(data.role)) units.value = all
  else if (data?.unit_id) units.value = all.filter(x => x.id === data.unit_id)
  else units.value = []
  try { if (data) localStorage.setItem(cacheKey, JSON.stringify({ profile: data, units: units.value })) } catch { /* bộ nhớ đầy */ }
}

/** Đồng bộ dữ liệu luyện tập theo tài khoản qua hàm SQL sync_records. */
function accountTransport(sb: SupabaseClient) {
  return async (records: Omit<DbRecord<any>, 'dirty'>[], since: number, pull: boolean) => {
    const { data, error } = await sb.rpc('sync_records', { p_records: records, p_since: since, p_pull: pull })
    if (error) throw new Error(error.message)
    return data as { seq: number; records: DbRecord<any>[] }
  }
}

/**
 * Gắn dữ liệu trên máy với tài khoản: tránh trộn dữ liệu của người khác trên máy dùng chung.
 * Trả về false khi CHƯA gắn (để sau): khi đó không đồng bộ, dữ liệu khách trên máy giữ nguyên.
 */
async function adoptAccount(uid: string): Promise<boolean> {
  const owner = localStorage.getItem(OWNER) || ''
  if (owner === uid) return true
  if (owner) await clearAllLocal()                         // dữ liệu tài khoản khác (đã đồng bộ khi đăng xuất)
  else if (hasLocalData()) {
    // Cán bộ không luyện tập; tài khoản mới cấp đang phải đổi mật khẩu ⇒ chưa hỏi (không chen vào việc bắt buộc).
    if (!profile.value || isManager(profile.value.role) || profile.value.must_change_password) return false
    const merge = await useSystemDialog().confirm({
      title: 'Đưa dữ liệu trên máy vào tài khoản?',
      description: 'Máy này đang có lịch sử luyện tập chưa gắn với tài khoản nào. Chọn "Đưa vào" nếu đó là dữ liệu của bạn; chọn "Bỏ qua" để xóa khỏi máy và chỉ dùng dữ liệu của tài khoản.',
      confirmText: 'Đưa vào tài khoản',
      cancelText: 'Bỏ qua',
    })
    if (merge) markAllDirty()
    else await clearAllLocal()
  }
  resetSyncCursor()
  localStorage.setItem(OWNER, uid)
  return true
}

// Chạy tuần tự: sự kiện onAuthStateChange và lời gọi trực tiếp có thể đến cùng lúc.
let applying: Promise<void> = Promise.resolve()
function applySession(s: Session | null): Promise<void> {
  applying = applying.then(() => doApplySession(s)).catch(() => {})
  return applying
}

async function doApplySession(s: Session | null, force = false): Promise<void> {
  const prev = session.value?.user.id
  session.value = s
  const sb = useSupabase()
  if (!s || !sb) { profile.value = null; setSyncTransport(null); return }
  if (recovering.value) {
    // Chưa coi là đăng nhập: không tải hồ sơ đầy đủ, không đồng bộ; chỉ lấy tên để hiện trên trang đặt mật khẩu.
    profile.value = null
    setSyncTransport(null)
    const { data } = await sb.from('profiles').select('full_name, username').eq('id', s.user.id).maybeSingle<{ full_name: string; username: string }>()
    recoveryName.value = data?.full_name || data?.username || s.user.email || ''
    return
  }
  if (!force && prev === s.user.id && profile.value) return          // chỉ làm mới token
  await loadProfile()
  if (!profile.value || profile.value.disabled) { setSyncTransport(null); return }
  // Cán bộ không luyện tập ⇒ không đồng bộ dữ liệu luyện tập (bớt một lượt gọi máy chủ mỗi lần mở trang).
  setSyncTransport(!isManager(profile.value.role) && await adoptAccount(s.user.id) ? accountTransport(sb) : null)
}

/** Khởi động một lần (plugins/auth.client.ts). */
export async function initAuth(): Promise<void> {
  if (started) return
  started = true
  const sb = useSupabase()
  if (!sb) { ready.value = true; return }
  // Mở từ liên kết "đặt lại mật khẩu" (useSupabase đã ghi nhận) hoặc đang dở bước đó trong tab này.
  const fresh = location.hash.includes('type=recovery')
  recovering.value = sessionStorage.getItem(RECOVERY) === '1'
  if (recovering.value && !fresh && location.pathname !== '/account/reset') {
    // Rời trang đặt mật khẩu mà chưa lưu (tải lại ở trang khác): hủy phiên khôi phục.
    await sb.auth.signOut({ scope: 'local' }).catch(() => {})
    sessionStorage.removeItem(RECOVERY)
    recovering.value = false
  }
  try {
    const { data } = await sb.auth.getSession()
    await applySession(data.session)
  } catch { /* offline: vẫn dùng được như khách */ }
  ready.value = true
  // Liên kết trong thư có thể rơi về trang chủ (Site URL) thay vì /account/reset.
  if (recovering.value && location.pathname !== '/account/reset') void navigateTo('/account/reset')
  sb.auth.onAuthStateChange((event, s) => {
    if (event === 'INITIAL_SESSION') return
    if (event === 'PASSWORD_RECOVERY') { sessionStorage.setItem(RECOVERY, '1'); recovering.value = true; void navigateTo('/account/reset') }
    void applySession(s)
  })
}

export function useAuth() {
  const sb = useSupabase()
  const enabled = !!sb

  async function login(username: string, password: string): Promise<void> {
    if (!sb) throw new Error('Hệ thống tài khoản chưa được cấu hình.')
    const name = username.trim()
    // Đăng nhập bằng email (người dùng tự do) gọi thẳng Supabase.
    if (name.includes('@')) {
      const { data, error } = await sb.auth.signInWithPassword({ email: name.toLowerCase(), password })
      if (error) throw new Error(/not confirmed/i.test(error.message) ? 'Email chưa được xác nhận. Hãy mở thư xác nhận.' : 'Sai email hoặc mật khẩu.')
      await applySession(data.session)
      return
    }
    // Tài khoản đơn vị: đăng nhập thẳng bằng email nội bộ (mỗi máy một IP, không dồn qua server).
    const domain = String((useRuntimeConfig().public as { accountEmailDomain?: string }).accountEmailDomain || 'tk.example.com')
    const direct = await sb.auth.signInWithPassword({ email: `${normalizeUsername(name)}@${domain}`, password })
    if (direct.data.session) { await applySession(direct.data.session); return }
    if (direct.error && /banned/i.test(direct.error.message)) throw new Error('Tài khoản đã bị khóa. Liên hệ cán bộ quản lý.')
    if (direct.error && !/invalid login credentials/i.test(direct.error.message)) throw new Error(/fetch|network/i.test(direct.error.message) ? 'Không kết nối được máy chủ. Kiểm tra mạng.' : direct.error.message)
    // Người dùng tự do đăng nhập bằng tên: server tra email tương ứng.
    const tokens = await authFetch<{ access_token: string; refresh_token: string }>('/api/auth/login', { username: name, password })
    const { data, error } = await sb.auth.setSession(tokens)
    if (error) throw new Error(error.message)
    await applySession(data.session)
  }

  async function register(input: { username: string; email: string; password: string; fullName: string }): Promise<{ needsConfirmation: boolean }> {
    if (!sb) throw new Error('Hệ thống tài khoản chưa được cấu hình.')
    const out = await authFetch<{ needsConfirmation: boolean; session: { access_token: string; refresh_token: string } | null }>('/api/auth/register', input)
    if (out.session) { const { data } = await sb.auth.setSession(out.session); await applySession(data.session) }
    return { needsConfirmation: out.needsConfirmation }
  }

  /** Đăng xuất: gửi nốt dữ liệu rồi xóa khỏi máy (máy có thể dùng chung). */
  async function logout(): Promise<boolean> {
    if (!sb) return true
    if (dirtyRecords().length) await syncNow()
    const left = dirtyRecords().length
    if (left) {
      const ok = await useSystemDialog().confirm({
        title: 'Còn dữ liệu chưa gửi lên máy chủ',
        description: `${left} thay đổi chưa đồng bộ (có thể do mất mạng). Đăng xuất bây giờ sẽ mất các thay đổi này trên máy.`,
        confirmText: 'Vẫn đăng xuất', cancelText: 'Ở lại', destructive: true,
      })
      if (!ok) return false
    }
    setSyncTransport(null)
    await sb.auth.signOut().catch(() => {})
    session.value = null
    profile.value = null
    units.value = []
    await clearAllLocal()
    localStorage.removeItem(OWNER)
    for (const k of Object.keys(localStorage)) if (k.startsWith(PROFILE_CACHE + ':')) localStorage.removeItem(k)
    resetSyncCursor()
    clearCached()
    return true
  }

  async function changePassword(current: string, next: string): Promise<void> {
    await authFetch('/api/me/password', { current, next })
    // Đổi mật khẩu có thể làm Supabase thu hồi phiên cũ → đăng nhập lại ngay bằng mật khẩu mới.
    const email = session.value?.user.email
    if (sb && email) {
      const { data } = await sb.auth.signInWithPassword({ email, password: next })
      if (data.session) session.value = data.session
    }
    if (profile.value) profile.value = { ...profile.value, must_change_password: false }
    // Đã xong bước bắt buộc ⇒ giờ mới hỏi gộp dữ liệu khách (nếu có) và bật đồng bộ.
    if (sb && session.value) {
      const uid = session.value.user.id
      applying = applying.then(async () => { setSyncTransport(await adoptAccount(uid) ? accountTransport(sb) : null) }).catch(() => {})
      await applying
    }
  }

  async function updateProfile(patch: { full_name?: string; rank?: string; leaderboard_opt_in?: boolean }): Promise<void> {
    if (!sb || !profile.value) return
    const { error } = await sb.from('profiles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', profile.value.id)
    if (error) throw new Error('Không lưu được: ' + error.message)
    profile.value = { ...profile.value, ...patch }
  }

  async function requestPasswordReset(email: string): Promise<void> {
    if (!sb) throw new Error('Hệ thống tài khoản chưa được cấu hình.')
    const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${location.origin}/account/reset` })
    if (error) throw new Error(/rate limit/i.test(error.message) ? 'Gửi thư quá nhiều lần, thử lại sau ít phút.' : error.message)
  }

  /** Đã đặt mật khẩu mới: thoát chế độ khôi phục và đăng nhập đầy đủ. */
  async function finishRecovery(): Promise<void> {
    sessionStorage.removeItem(RECOVERY)
    recovering.value = false
    recoveryName.value = ''
    applying = applying.then(() => doApplySession(session.value, true)).catch(() => {})
    await applying
  }
  /** Rời trang đặt mật khẩu mà chưa lưu: hủy phiên khôi phục. */
  async function cancelRecovery(): Promise<void> {
    if (!recovering.value) return
    sessionStorage.removeItem(RECOVERY)
    recovering.value = false
    recoveryName.value = ''
    await sb?.auth.signOut({ scope: 'local' }).catch(() => {})
    session.value = null
  }

  const unitName = (id: string | null | undefined) => units.value.find(u => u.id === id)?.name ?? ''

  return {
    enabled, ready, session, profile, units, unitName,
    loggedIn: computed(() => !!session.value && !!profile.value && !recovering.value),
    recovering, recoveryName, finishRecovery, cancelRecovery,
    isManager: computed(() => isManager(profile.value?.role)),
    login, register, logout, changePassword, updateProfile, requestPasswordReset, reloadProfile: loadProfile,
  }
}
