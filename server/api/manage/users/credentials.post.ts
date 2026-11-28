// Mật khẩu tạm của các tài khoản CHƯA đổi mật khẩu (do cán bộ cấp) — để cán bộ phát lại khi lỡ làm mất.
//   action 'list'    : danh sách + mật khẩu tạm (nếu còn lưu)
//   action 'reissue' : cấp mật khẩu mới cho các tài khoản `ids` (mặc định: những tài khoản chưa có mật khẩu lưu)
import { createError, defineEventHandler, readBody } from 'h3'
import type { Profile, Unit } from '../../../../app/types/account'
import { audit, forgetAuth, randomPassword, readTempPasswords, requireUser, saveTempPassword, supabaseAdmin } from '../../../utils/supabase'
import { canManageUser, managerScope } from '../../../utils/manage'

export default defineEventHandler(async (event) => {
  const { userId, profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const body = await readBody<{ action?: string; unit_id?: string; ids?: string[] }>(event)
  const sb = supabaseAdmin(event)

  // Phạm vi: trung đội của cán bộ; quản trị lọc theo đơn vị (trung đội, hoặc mọi trung đội trong đại đội).
  let q = sb.from('profiles').select('*').eq('must_change_password', true).neq('role', 'admin').neq('role', 'independent').order('full_name')
  const { data: unitRows } = await sb.from('units').select('*')
  const units = (unitRows || []) as Unit[]
  const scope = await managerScope(event, me)
  if (me.role === 'platoon') q = q.eq('unit_id', me.unit_id ?? '')
  else if (me.role === 'company' && !body?.unit_id) q = q.in('unit_id', [...scope.platoonIds, '00000000-0000-0000-0000-000000000000'])
  else if (body?.unit_id) {
    const u = units.find(x => x.id === body.unit_id)
    const ids = u?.kind === 'company' ? [u.id, ...units.filter(x => x.parent_id === u.id).map(x => x.id)] : [body.unit_id]
    q = q.in('unit_id', ids)
  }
  const { data } = await q
  const people = ((data || []) as Profile[]).filter(p => canManageUser(me, p, scope))
  const saved = await readTempPasswords(event, people.map(p => p.id))
  const unitName = (id: string | null) => {
    const u = units.find(x => x.id === id)
    const c = units.find(x => x.id === u?.parent_id)
    return u ? (c ? `${u.name} · ${c.name}` : u.name) : ''
  }

  if (body?.action === 'reissue') {
    const wanted = new Set(Array.isArray(body.ids) && body.ids.length ? body.ids : people.filter(p => !saved[p.id]).map(p => p.id))
    const targets = people.filter(p => wanted.has(p.id))
    if (!targets.length) throw createError({ statusCode: 400, statusMessage: 'Không có tài khoản nào cần cấp lại.' })
    if (targets.length > 300) throw createError({ statusCode: 400, statusMessage: 'Tối đa 300 tài khoản mỗi lần.' })
    for (const p of targets) {
      const password = randomPassword()
      const { error } = await sb.auth.admin.updateUserById(p.id, { password })
      if (error) continue
      forgetAuth(p.id)
      await saveTempPassword(event, p.id, password)
      saved[p.id] = password
    }
    await audit(event, userId, 'user.reissue', `${targets.length} tài khoản`, { count: targets.length })
  }

  return people.map(p => ({
    id: p.id, username: p.username, full_name: p.full_name, role: p.role, unit: unitName(p.unit_id),
    password: saved[p.id] ?? null, created_at: p.created_at ?? null,
  }))
})
