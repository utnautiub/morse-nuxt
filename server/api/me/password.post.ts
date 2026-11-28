// Đổi mật khẩu (bắt buộc ở lần đăng nhập đầu với tài khoản do cán bộ cấp).
import { createError, defineEventHandler, readBody } from 'h3'
import { PASSWORD_MIN } from '../../../app/types/account'
import { audit, clearTempPassword, forgetAuth, requireUser, supabaseAdmin, supabaseAnon } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { userId, profile } = await requireUser(event)
  const body = await readBody<{ current?: unknown; next?: unknown }>(event)
  const current = String(body?.current || '')
  const next = String(body?.next || '')
  if (next.length < PASSWORD_MIN || next.length > 200) throw createError({ statusCode: 400, statusMessage: `Mật khẩu mới tối thiểu ${PASSWORD_MIN} ký tự.` })
  if (next === current) throw createError({ statusCode: 400, statusMessage: 'Mật khẩu mới phải khác mật khẩu cũ.' })

  const sb = supabaseAdmin(event)
  const { data: u } = await sb.auth.admin.getUserById(userId)
  const email = u.user?.email
  if (!email) throw createError({ statusCode: 400, statusMessage: 'Tài khoản không hợp lệ.' })
  const { error: signErr } = await supabaseAnon(event).auth.signInWithPassword({ email, password: current })
  if (signErr) throw createError({ statusCode: 400, statusMessage: 'Mật khẩu hiện tại không đúng.' })

  const { error } = await sb.auth.admin.updateUserById(userId, { password: next })
  if (error) throw createError({ statusCode: 400, statusMessage: 'Không đổi được mật khẩu: ' + error.message })
  await sb.from('profiles').update({ must_change_password: false, updated_at: new Date().toISOString() }).eq('id', userId)
  forgetAuth(userId)
  await clearTempPassword(event, userId)   // đã có mật khẩu riêng ⇒ xóa bản lưu mật khẩu tạm
  await audit(event, userId, 'password.change', profile.username)
  return { ok: true }
})
