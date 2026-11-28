// Kiểm tra quyền thao tác của cán bộ (dùng sau requireUser).
import { createError, type H3Event } from 'h3'
import type { AppRole, Profile, Unit } from '../../app/types/account'
import { USERNAME_RE, normalizeUsername, PASSWORD_MIN, usernameFromName } from '../../app/types/account'
import { internalEmail, randomPassword, saveTempPassword, supabaseAdmin } from './supabase'

export async function loadProfile(event: H3Event, id: string): Promise<Profile> {
  const { data } = await supabaseAdmin(event).from('profiles').select('*').eq('id', id).maybeSingle<Profile>()
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy tài khoản.' })
  return data
}
export async function loadUnit(event: H3Event, id: string | null | undefined): Promise<Unit | null> {
  if (!id) return null
  const { data } = await supabaseAdmin(event).from('units').select('*').eq('id', id).maybeSingle<Unit>()
  return data
}

/**
 * Phạm vi quản lý (phân cấp sát với thực tế):
 *  - Tiểu đoàn (admin): lập đại đội, cấp tài khoản cán bộ đại đội; vẫn can thiệp được mọi nơi khi cần.
 *  - Đại đội: lập/sửa trung đội của mình, quản lý cán bộ trung đội và học viên cả đại đội, giao bài.
 *  - Trung đội: quản lý học viên trung đội mình, giao bài.
 */
export interface Scope { all: boolean; platoonIds: Set<string>; companyId: string | null; units: Unit[] }
export async function managerScope(event: H3Event, me: Profile): Promise<Scope> {
  const { data } = await supabaseAdmin(event).from('units').select('*')
  const units = (data || []) as Unit[]
  const platoons = units.filter(u => u.kind === 'platoon')
  if (me.role === 'admin') return { all: true, platoonIds: new Set(platoons.map(u => u.id)), companyId: null, units }
  if (me.role === 'company') return { all: false, platoonIds: new Set(platoons.filter(u => u.parent_id === me.unit_id).map(u => u.id)), companyId: me.unit_id, units }
  if (me.role === 'platoon') return { all: false, platoonIds: new Set(me.unit_id ? [me.unit_id] : []), companyId: null, units }
  return { all: false, platoonIds: new Set(), companyId: null, units }
}

/** Cán bộ `me` có được SỬA tài khoản `t` không. */
export function canManageUser(me: Profile, t: Profile, scope: Scope): boolean {
  if (t.role === 'independent') return false
  if (me.role === 'admin') return t.id !== me.id
  if (me.role === 'company') return (t.role === 'student' || t.role === 'platoon') && !!t.unit_id && scope.platoonIds.has(t.unit_id)
  if (me.role === 'platoon') return t.role === 'student' && !!me.unit_id && t.unit_id === me.unit_id
  return false
}
export function assertManage(me: Profile, t: Profile, scope: Scope) {
  if (!canManageUser(me, t, scope)) throw createError({ statusCode: 403, statusMessage: 'Không có quyền với tài khoản này.' })
}

/** Cán bộ `me` có được tạo tài khoản vai trò `role` trong đơn vị `unit` không. */
export function assertCanCreate(me: Profile, role: AppRole, unit: Unit | null, scope: Scope) {
  if (role === 'independent') throw createError({ statusCode: 400, statusMessage: 'Người dùng tự do tự đăng ký.' })
  const needUnit = () => {
    if (!unit) throw createError({ statusCode: 400, statusMessage: 'Chọn đơn vị.' })
    const need = role === 'company' ? 'company' : 'platoon'
    if (unit.kind !== need) throw createError({ statusCode: 400, statusMessage: role === 'company' ? 'Cán bộ đại đội phải gắn với một đại đội.' : 'Học viên / cán bộ trung đội phải gắn với một trung đội.' })
  }
  if (me.role === 'admin') { if (role !== 'admin') needUnit(); return }
  if (me.role === 'company' && (role === 'student' || role === 'platoon')) {
    needUnit()
    if (scope.platoonIds.has(unit!.id)) return
  }
  if (me.role === 'platoon' && role === 'student' && unit && unit.id === me.unit_id) return
  throw createError({ statusCode: 403, statusMessage: 'Không có quyền tạo tài khoản này.' })
}

export interface NewAccount { username?: string; full_name: string; rank?: string; role: AppRole; unit_id: string | null; password?: string }

/** Tên đăng nhập chưa ai dùng, sinh từ họ tên (annv, annv2, annv3…). */
export async function uniqueUsername(event: H3Event, fullName: string): Promise<string> {
  const base = usernameFromName(fullName)
  const { data } = await supabaseAdmin(event).from('profiles').select('username').like('username', `${base}%`)
  const taken = new Set((data || []).map(r => r.username as string))
  if (!taken.has(base)) return base
  for (let n = 2; n < 10000; n++) if (!taken.has(`${base}${n}`)) return `${base}${n}`
  return `${base}${Date.now() % 100000}`
}

/** Tạo tài khoản đơn vị (email nội bộ, đã xác nhận). Trả mật khẩu đã cấp. */
export async function createAccount(event: H3Event, a: NewAccount): Promise<{ id: string; username: string; password: string }> {
  // Để trống tên đăng nhập → tự sinh từ họ tên.
  const username = a.username?.trim() ? normalizeUsername(a.username) : await uniqueUsername(event, a.full_name)
  if (!USERNAME_RE.test(username)) throw new Error(`Tên đăng nhập "${a.username}" không hợp lệ (3–32 ký tự: a-z, 0-9, . _ -)`)
  const password = a.password?.trim() || randomPassword()
  if (password.length < PASSWORD_MIN) throw new Error(`Mật khẩu của ${username} quá ngắn (tối thiểu ${PASSWORD_MIN} ký tự)`)
  const sb = supabaseAdmin(event)
  const { data: taken } = await sb.from('profiles').select('id').eq('username', username).maybeSingle()
  if (taken) throw new Error(`Tên đăng nhập "${username}" đã tồn tại`)
  const { data, error } = await sb.auth.admin.createUser({ email: internalEmail(username, event), password, email_confirm: true, app_metadata: { kind: 'unit' } })
  if (error || !data.user) throw new Error(`Không tạo được ${username}: ${error?.message || 'lỗi'}`)
  const { error: pErr } = await sb.from('profiles').insert({
    id: data.user.id, username, full_name: a.full_name.trim().slice(0, 80), rank: (a.rank || '').trim().slice(0, 40),
    role: a.role, unit_id: a.unit_id, must_change_password: true,
  })
  if (pErr) { await sb.auth.admin.deleteUser(data.user.id); throw new Error(`Không tạo được hồ sơ ${username}: ${pErr.message}`) }
  if (a.role !== 'admin') await saveTempPassword(event, data.user.id, password).catch(() => {})
  return { id: data.user.id, username, password }
}
