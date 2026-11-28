// Đăng nhập bằng TÊN ĐĂNG NHẬP: server tra email tương ứng rồi đăng nhập Supabase, trả phiên cho trình duyệt.
import { createError, defineEventHandler, readBody } from 'h3'
import { normalizeUsername, type Profile } from '../../../app/types/account'
import { isInternalEmail, supabaseAdmin, supabaseAnon } from '../../utils/supabase'

const WRONG = 'Sai tên đăng nhập hoặc mật khẩu.'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ username?: unknown; password?: unknown }>(event)
  const username = normalizeUsername(String(body?.username || ''))
  const password = String(body?.password || '')
  if (!username || !password || password.length > 200) throw createError({ statusCode: 400, statusMessage: WRONG })

  const sb = supabaseAdmin(event)
  const { data: profile } = await sb.from('profiles').select('id, disabled').eq('username', username).maybeSingle<Pick<Profile, 'id' | 'disabled'>>()
  if (!profile) throw createError({ statusCode: 401, statusMessage: WRONG })
  if (profile.disabled) throw createError({ statusCode: 403, statusMessage: 'Tài khoản đã bị khóa. Liên hệ cán bộ quản lý.' })

  const { data: u } = await sb.auth.admin.getUserById(profile.id)
  const email = u.user?.email
  // Tài khoản đơn vị đã thử đăng nhập thẳng ở trình duyệt; đến đây nghĩa là sai mật khẩu.
  if (!email || isInternalEmail(email, event)) throw createError({ statusCode: 401, statusMessage: WRONG })

  const { data, error } = await supabaseAnon(event).auth.signInWithPassword({ email, password })
  if (error || !data.session) {
    const msg = /not confirmed/i.test(error?.message || '')
      ? 'Email chưa được xác nhận. Hãy mở thư xác nhận trong hộp thư của bạn.'
      : WRONG
    throw createError({ statusCode: 401, statusMessage: msg })
  }
  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  }
})
