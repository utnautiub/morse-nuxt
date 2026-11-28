// Học viên nộp bài: server CHẤM LẠI từ đáp án đã lưu, không tin điểm do máy học viên tính.
import { createError, defineEventHandler, readBody } from 'h3'
import type { ExamAssignment } from '../../../app/types/account'
import { requireUser, supabaseAdmin } from '../../utils/supabase'
import { gradeAndSave, sanitizeInput, savedResult } from '../../utils/exam-grade'

export default defineEventHandler(async (event) => {
  const { userId } = await requireUser(event, ['student'])
  const b = await readBody<Record<string, unknown> & { assignment_id?: string }>(event)
  const sb = supabaseAdmin(event)
  const { data: a } = await sb.from('exam_assignments').select('*').eq('id', String(b?.assignment_id || '')).eq('user_id', userId).maybeSingle<ExamAssignment>()
  if (!a) throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài kiểm tra.' })
  // Đã chấm (tự nộp trước đó, hoặc cán bộ đã đóng bài và hệ thống thu bài) → trả kết quả đã lưu.
  if (a.status === 'submitted') return { already: true, ...savedResult(a) }
  if (a.status !== 'started') throw createError({ statusCode: 409, statusMessage: 'Bài kiểm tra chưa bắt đầu hoặc đã đóng.' })
  try {
    const r = await gradeAndSave(event, a, sanitizeInput(b), false)
    if (r) return r
    // Vừa bị thu bài (cán bộ đóng bài cùng lúc) → trả kết quả đã chấm.
    const { data: again } = await sb.from('exam_assignments').select('*').eq('id', a.id).single<ExamAssignment>()
    return { already: true, ...savedResult(again!) }
  } catch (e) {
    throw createError({ statusCode: 500, statusMessage: (e as Error).message })
  }
})
