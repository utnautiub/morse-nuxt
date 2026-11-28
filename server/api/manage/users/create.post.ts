// Tạo một tài khoản (tiểu đoàn: mọi vai trò; đại đội: cán bộ TĐ + học viên trong đại đội; trung đội: học viên).
import { createError, defineEventHandler, readBody } from 'h3'
import type { AppRole } from '../../../../app/types/account'
import { audit, requireUser } from '../../../utils/supabase'
import { assertCanCreate, createAccount, loadUnit, managerScope } from '../../../utils/manage'

const ROLES: AppRole[] = ['admin', 'company', 'platoon', 'student']

export default defineEventHandler(async (event) => {
  const { userId, profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const b = await readBody<{ username?: string; full_name?: string; rank?: string; role?: AppRole; unit_id?: string; password?: string }>(event)
  const role = ROLES.includes(b?.role as AppRole) ? b!.role! : 'student'
  const unit = await loadUnit(event, me.role === 'platoon' ? me.unit_id : b?.unit_id)
  assertCanCreate(me, role, role === 'admin' ? null : unit, await managerScope(event, me))
  if (!String(b?.full_name || '').trim()) throw createError({ statusCode: 400, statusMessage: 'Nhập họ và tên.' })
  try {
    const made = await createAccount(event, {
      username: String(b?.username || ''), full_name: String(b?.full_name || ''),
      role, unit_id: role === 'admin' ? null : unit!.id, password: b?.password,
    })
    await audit(event, userId, 'user.create', made.username, { role, unit: unit?.name })
    return made
  } catch (e) {
    throw createError({ statusCode: 400, statusMessage: (e as Error).message })
  }
})
