// Học viên bắt đầu bài kiểm tra được giao: nhận đề (chuỗi ký tự để phát âm thanh trên máy).
import { createError, defineEventHandler, readBody } from 'h3'
import type { Exam, ExamAssignment } from '../../../app/types/account'
import { requireUser, supabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { userId } = await requireUser(event, ['student'])
  const b = await readBody<{ assignment_id?: string }>(event)
  const sb = supabaseAdmin(event)
  const { data: a } = await sb.from('exam_assignments').select('*').eq('id', String(b?.assignment_id || '')).eq('user_id', userId).maybeSingle<ExamAssignment>()
  if (!a) throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài kiểm tra.' })
  if (a.status === 'submitted') throw createError({ statusCode: 409, statusMessage: 'Bạn đã nộp bài này.' })
  if (a.status === 'cancelled') throw createError({ statusCode: 410, statusMessage: 'Bài kiểm tra đã đóng.' })
  const { data: exam } = await sb.from('exams').select('*').eq('id', a.exam_id).single<Exam>()
  if (!exam || exam.status !== 'open') throw createError({ statusCode: 410, statusMessage: 'Bài kiểm tra đã đóng.' })
  const { data: key } = await sb.from('exam_keys').select('letters, digits').eq('exam_id', exam.id).single<{ letters: string; digits: string }>()
  if (!key) throw createError({ statusCode: 500, statusMessage: 'Đề bài bị thiếu.' })
  if (a.status === 'sent') {
    const { error } = await sb.from('exam_assignments').update({ status: 'started', started_at: new Date().toISOString() }).eq('id', a.id).eq('status', 'sent')
    if (error) throw createError({ statusCode: 500, statusMessage: 'Không bắt đầu được bài kiểm tra: ' + error.message })
  }
  // Làm lại từ đầu (thoát giữa chừng rồi vào lại): xóa bản lưu dở cũ.
  await sb.from('exam_assignments').update({ draft: null, draft_at: null }).eq('id', a.id)
  return {
    assignment_id: a.id,
    exam: { id: exam.id, title: exam.title, mode: exam.mode, speed: exam.speed, per_stage: exam.per_stage },
    letters: key.letters.split(''),
    digits: key.digits.split(''),
  }
})
