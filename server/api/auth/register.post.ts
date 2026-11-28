// Người dùng tự do tự đăng ký: tên đăng nhập + email thật (để xác nhận và lấy lại mật khẩu qua Resend).
import { createError, defineEventHandler, getRequestURL, readBody } from 'h3'
import { normalizeUsername, PASSWORD_MIN, USERNAME_RE } from '../../../app/types/account'
import { audit, isInternalEmail, supabaseAdmin, supabaseAnon } from '../../utils/supabase'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default defineEventHandler(async (event) => {
  const body = await readBody<Record<string, unknown>>(event)
  const username = normalizeUsername(String(body?.username || ''))
  const email = String(body?.email || '').trim().toLowerCase()
  const password = String(body?.password || '')
  const fullName = String(body?.fullName || '').trim().slice(0, 80)

  if (!USERNAME_RE.test(username)) throw createError({ statusCode: 400, statusMessage: 'Tên đăng nhập 3–32 ký tự: chữ thường không dấu, số, dấu chấm, gạch.' })
  if (!EMAIL_RE.test(email) || email.length > 160 || isInternalEmail(email, event)) throw createError({ statusCode: 400, statusMessage: 'Email không hợp lệ.' })
  if (password.length < PASSWORD_MIN || password.length > 200) throw createError({ statusCode: 400, statusMessage: `Mật khẩu tối thiểu ${PASSWORD_MIN} ký tự.` })
  if (!fullName) throw createError({ statusCode: 400, statusMessage: 'Nhập họ và tên.' })

  const sb = supabaseAdmin(event)
  const { data: taken } = await sb.from('profiles').select('id').eq('username', username).maybeSingle()
  if (taken) throw createError({ statusCode: 409, statusMessage: 'Tên đăng nhập đã có người dùng.' })

  const origin = getRequestURL(event).origin
  const { data, error } = await supabaseAnon(event).auth.signUp({
    email, password,
    options: { emailRedirectTo: `${origin}/login?confirmed=1`, data: { username, full_name: fullName } },
  })
  if (error || !data.user) {
    throw createError({ statusCode: 400, statusMessage: /rate limit/i.test(error?.message || '') ? 'Hệ thống gửi thư đang quá tải, thử lại sau ít phút.' : 'Không đăng ký được: ' + (error?.message || 'lỗi không rõ') })
  }
  // Supabase trả người dùng "giả" (identities rỗng) khi email đã tồn tại.
  if (!data.user.identities?.length) throw createError({ statusCode: 409, statusMessage: 'Email này đã được đăng ký.' })

  const { error: pErr } = await sb.from('profiles').insert({ id: data.user.id, username, full_name: fullName, role: 'independent' })
  if (pErr) {
    await sb.auth.admin.deleteUser(data.user.id)
    throw createError({ statusCode: 409, statusMessage: /duplicate|unique/i.test(pErr.message) ? 'Tên đăng nhập đã có người dùng.' : 'Không tạo được hồ sơ.' })
  }
  await audit(event, data.user.id, 'register', username)
  // Nếu dự án tắt xác nhận email, Supabase trả luôn phiên đăng nhập.
  return {
    needsConfirmation: !data.session,
    session: data.session ? { access_token: data.session.access_token, refresh_token: data.session.refresh_token } : null,
  }
})
