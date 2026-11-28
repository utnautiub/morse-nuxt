// Sửa tài khoản: họ tên, khóa/mở, đặt lại mật khẩu; tiểu đoàn/đại đội đổi được vai trò và đơn vị (trong phạm vi).
import { createError, defineEventHandler, readBody } from 'h3'
import type { AppRole } from '../../../../app/types/account'
import { audit, forgetAuth, randomPassword, requireUser, saveTempPassword, supabaseAdmin } from '../../../utils/supabase'
import { assertCanCreate, assertManage, loadProfile, loadUnit, managerScope } from '../../../utils/manage'

export default defineEventHandler(async (event) => {
  const { userId, profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const b = await readBody<{ id?: string; action?: string; full_name?: string; rank?: string; disabled?: boolean; role?: AppRole; unit_id?: string | null }>(event)
  const target = await loadProfile(event, String(b?.id || ''))
  const scope = await managerScope(event, me)
  assertManage(me, target, scope)
  const sb = supabaseAdmin(event)

  if (b?.action === 'reset-password') {
    const password = randomPassword()
    const { error } = await sb.auth.admin.updateUserById(target.id, { password })
    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    await sb.from('profiles').update({ must_change_password: true, updated_at: new Date().toISOString() }).eq('id', target.id)
    await saveTempPassword(event, target.id, password).catch(() => {})
    forgetAuth(target.id)
    await audit(event, userId, 'user.reset-password', target.username)
    return { username: target.username, password }
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (typeof b?.full_name === 'string' && b.full_name.trim()) patch.full_name = b.full_name.trim().slice(0, 80)
  if (typeof b?.rank === 'string') patch.rank = b.rank.trim().slice(0, 40)
  if (typeof b?.disabled === 'boolean') patch.disabled = b.disabled
  if ((me.role === 'admin' || me.role === 'company') && (b?.role || b?.unit_id !== undefined)) {
    const role = b.role ?? target.role
    const unit = await loadUnit(event, b.unit_id === undefined ? target.unit_id : b.unit_id)
    assertCanCreate(me, role, role === 'admin' ? null : unit, scope)
    patch.role = role
    patch.unit_id = role === 'admin' ? null : unit!.id
  }
  const { error } = await sb.from('profiles').update(patch).eq('id', target.id)
  if (error) throw createError({ statusCode: 400, statusMessage: error.message })
  // Khóa ở tầng Auth để phiên hiện có không làm mới được nữa.
  if (typeof patch.disabled === 'boolean') await sb.auth.admin.updateUserById(target.id, { ban_duration: patch.disabled ? '876000h' : 'none' })
  forgetAuth(target.id)
  await audit(event, userId, 'user.update', target.username, patch)
  return { ok: true }
})
