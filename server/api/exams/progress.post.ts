// Tự lưu bài làm dở (máy học viên gửi vài giây một lần trong lúc làm bài).
// Khi cán bộ ĐÓNG BÀI, hệ thống chấm luôn phần đã lưu ở đây. Trả { closed, result } để máy học viên dừng bài ngay.
import { createError, defineEventHandler, readBody } from 'h3'
import type { Exam, ExamAssignment } from '../../../app/types/account'
import { requireUser, supabaseAdmin } from '../../utils/supabase'
import { gradeAndSave, sanitizeInput, savedResult } from '../../utils/exam-grade'

export default defineEventHandler(async (event) => {
  const { userId } = await requireUser(event, ['student'])
  const b = await readBody<Record<string, unknown> & { assignment_id?: string }>(event)
  const sb = supabaseAdmin(event)
  const { data: a } = await sb.from('exam_assignments').select('*').eq('id', String(b?.assignment_id || '')).eq('user_id', userId).maybeSingle<ExamAssignment>()
  if (!a) throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài kiểm tra.' })
  if (a.status === 'submitted') return { closed: true, result: savedResult(a) }
  if (a.status === 'cancelled') return { closed: true, result: null }
  if (a.status !== 'started') return { ok: true }

  const input = sanitizeInput(b)
  const { data: exam } = await sb.from('exams').select('status').eq('id', a.exam_id).single<Pick<Exam, 'status'>>()
  if (exam?.status !== 'open') {
    // Bài vừa bị đóng mà chưa thu kịp bài này → chấm luôn phần đang có.
    const r = await gradeAndSave(event, a, input, true)
    if (r) return { closed: true, result: r }
    const { data: again } = await sb.from('exam_assignments').select('*').eq('id', a.id).single<ExamAssignment>()
    return { closed: true, result: again ? savedResult(again) : null }
  }
  const { error } = await sb.from('exam_assignments').update({ draft: input, draft_at: new Date().toISOString() }).eq('id', a.id).eq('status', 'started')
  if (error) throw createError({ statusCode: 500, statusMessage: 'Máy chủ chưa hỗ trợ tự lưu bài (cần chạy lại supabase/schema.sql).' })
  return { ok: true }
})
