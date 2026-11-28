// Người dùng tự do tự xóa tài khoản và toàn bộ dữ liệu (tài khoản đơn vị do cán bộ quản lý).
import { createError, defineEventHandler, readBody } from 'h3'
import { forgetAuth, requireUser, supabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { userId, profile } = await requireUser(event, ['independent'])
  forgetAuth(userId)
  const body = await readBody<{ confirm?: unknown }>(event)
  if (String(body?.confirm || '') !== profile.username) throw createError({ statusCode: 400, statusMessage: 'Nhập đúng tên đăng nhập để xác nhận.' })
  const { error } = await supabaseAdmin(event).auth.admin.deleteUser(userId)   // xóa dây chuyền: profiles → records, presence…
  if (error) throw createError({ statusCode: 500, statusMessage: 'Không xóa được tài khoản.' })
  return { ok: true }
})
