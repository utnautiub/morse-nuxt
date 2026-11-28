// Cán bộ trung đội / đại đội / quản trị: tạo bài kiểm tra và giao cho học viên; quản lý bài đã giao:
//   close   : đóng bài, thu và chấm bài đang làm
//   reopen  : mở lại bài đã đóng (để giao thêm / cho làm lại)
//   add     : giao thêm cho học viên (vắng, đến muộn)
//   retake  : cho một học viên làm lại từ đầu (hỏng máy, mất mạng…)
//   delete  : xóa bài giao nhầm (kèm toàn bộ kết quả)
import { createError, defineEventHandler, readBody } from 'h3'
import type { Exam, ExamAssignment, Profile } from '../../../app/types/account'
import { makeExamSequence } from '../../../app/utils/stats/exam'
import { DIGITS, LETTERS } from '../../../app/utils/morse/code'
import { audit, requireUser, supabaseAdmin } from '../../utils/supabase'
import { canManageUser, loadUnit, managerScope } from '../../utils/manage'
import { gradeAndSave, sanitizeInput } from '../../utils/exam-grade'

export default defineEventHandler(async (event) => {
  const { userId, profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const b = await readBody<{ action?: string; id?: string; assignment_id?: string; title?: string; mode?: string; speed?: number; per_stage?: number; unit_id?: string; user_ids?: string[] }>(event)
  const sb = supabaseAdmin(event)
  const scope = await managerScope(event, me)

  /** Bài kiểm tra trong phạm vi quản lý của người gọi. */
  async function scopedExam(examId: string): Promise<Exam> {
    const { data: exam } = await sb.from('exams').select('*').eq('id', examId).maybeSingle<Exam>()
    if (!exam || (!scope.all && !scope.platoonIds.has(exam.unit_id))) throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài kiểm tra.' })
    return exam
  }

  if (b?.action === 'reopen') {
    const exam = await scopedExam(String(b.id || ''))
    if (exam.status === 'open') return { ok: true }
    await sb.from('exams').update({ status: 'open' }).eq('id', exam.id)
    await audit(event, userId, 'exam.reopen', exam.title)
    return { ok: true }
  }

  if (b?.action === 'delete') {
    const exam = await scopedExam(String(b.id || ''))
    const { count } = await sb.from('exam_assignments').select('id', { count: 'exact', head: true }).eq('exam_id', exam.id).eq('status', 'submitted')
    await sb.from('exams').delete().eq('id', exam.id)          // đáp án + bài giao tự xóa theo (on delete cascade)
    await audit(event, userId, 'exam.delete', exam.title, { submitted: count ?? 0 })
    return { ok: true }
  }

  if (b?.action === 'add') {
    const exam = await scopedExam(String(b.id || ''))
    if (exam.status !== 'open') throw createError({ statusCode: 409, statusMessage: 'Bài đã đóng. Mở lại bài trước khi giao thêm.' })
    const ids = [...new Set((b.user_ids || []).map(String))].slice(0, 300)
    const { data: targets } = await sb.from('profiles').select('*').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])
    const { data: have } = await sb.from('exam_assignments').select('user_id').eq('exam_id', exam.id)
    const already = new Set(((have || []) as { user_id: string }[]).map(x => x.user_id))
    const fresh = ((targets || []) as Profile[]).filter(t => canManageUser(me, t, scope) && t.unit_id === exam.unit_id && t.role === 'student' && !t.disabled && !already.has(t.id))
    if (!fresh.length) throw createError({ statusCode: 400, statusMessage: 'Không có học viên mới hợp lệ để giao thêm.' })
    await sb.from('exam_assignments').insert(fresh.map(t => ({ exam_id: exam.id, user_id: t.id })))
    await audit(event, userId, 'exam.add', exam.title, { students: fresh.length })
    return { ok: true, added: fresh.length }
  }

  if (b?.action === 'retake') {
    const { data: a } = await sb.from('exam_assignments').select('*').eq('id', String(b.assignment_id || '')).maybeSingle<ExamAssignment>()
    if (!a) throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài làm.' })
    const exam = await scopedExam(a.exam_id)
    if (exam.status !== 'open') throw createError({ statusCode: 409, statusMessage: 'Bài đã đóng. Mở lại bài trước khi cho làm lại.' })
    const reset: Record<string, unknown> = {
      status: 'sent', score: null, acc: null, correct: null, wrong: null, n: null, grade: null, per: null, conf: null, responses: null,
      blur_count: 0, duration_s: null, started_at: null, submitted_at: null, draft: null, draft_at: null, auto_submitted: false,
    }
    let { error } = await sb.from('exam_assignments').update(reset).eq('id', a.id)
    if (error && /draft|auto_submitted/.test(error.message)) {             // CSDL chưa cập nhật cột mới
      delete reset.draft; delete reset.draft_at; delete reset.auto_submitted
      ;({ error } = await sb.from('exam_assignments').update(reset).eq('id', a.id))
    }
    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    const { data: who } = await sb.from('profiles').select('username').eq('id', a.user_id).maybeSingle<{ username: string }>()
    await audit(event, userId, 'exam.retake', exam.title, { student: who?.username, old_score: a.score })
    return { ok: true }
  }

  if (b?.action === 'close') {
    const exam = await scopedExam(String(b.id || ''))
    // 1) Đóng đề: từ giờ không ai bắt đầu / lưu / nộp thêm được.
    await sb.from('exams').update({ status: 'closed' }).eq('id', exam.id)
    // 2) THU BÀI: ai đang làm thì chấm ngay phần đã tự lưu (câu chưa làm tính sai).
    const { data: running } = await sb.from('exam_assignments').select('*').eq('exam_id', exam.id).eq('status', 'started')
    let graded = 0
    for (const a of (running || []) as (ExamAssignment & { draft?: Record<string, unknown> | null })[]) {
      try { if (await gradeAndSave(event, a, sanitizeInput(a.draft), true)) graded++ } catch { /* bài lỗi đề: bỏ qua, không chặn đóng bài */ }
    }
    // 3) Chưa bắt đầu → không làm.
    const { data: skipped } = await sb.from('exam_assignments').update({ status: 'cancelled' }).eq('exam_id', exam.id).eq('status', 'sent').select('id')
    await audit(event, userId, 'exam.close', exam.title, { graded, skipped: skipped?.length ?? 0 })
    return { ok: true, graded, skipped: skipped?.length ?? 0 }
  }

  const mode = b?.mode === 'advanced' ? 'advanced' : 'basic'
  const [min, max] = mode === 'basic' ? [15, 45] : [45, 250]
  const speed = Math.round(Number(b?.speed) || (mode === 'basic' ? 15 : 65))
  if (speed < min || speed > max) throw createError({ statusCode: 400, statusMessage: `Tốc độ ${mode === 'basic' ? 'thi cơ bản' : 'thi nâng cao'}: ${min}–${max} chữ/phút.` })
  const perStage = 30   // khớp bảng điện 6×5 ô của trang thi
  const title = String(b?.title || '').trim().slice(0, 120) || `Kiểm tra ${mode === 'basic' ? 'cơ bản' : 'nâng cao'} ${speed} chữ/phút`

  const unit = await loadUnit(event, me.role === 'platoon' ? me.unit_id : b?.unit_id)
  if (!unit || unit.kind !== 'platoon' || !scope.platoonIds.has(unit.id)) throw createError({ statusCode: 400, statusMessage: 'Chọn trung đội.' })
  const ids = [...new Set((b?.user_ids || []).map(String))].slice(0, 300)
  if (!ids.length) throw createError({ statusCode: 400, statusMessage: 'Chọn ít nhất một học viên.' })
  const { data: targets } = await sb.from('profiles').select('*').in('id', ids)
  const allowed = ((targets || []) as Profile[]).filter(t => canManageUser(me, t, scope) && t.unit_id === unit.id && t.role === 'student' && !t.disabled)
  if (!allowed.length) throw createError({ statusCode: 400, statusMessage: 'Không có học viên hợp lệ trong danh sách.' })

  const { data: exam, error } = await sb.from('exams').insert({ created_by: userId, unit_id: unit.id, title, mode, speed, per_stage: perStage }).select().single<Exam>()
  if (error || !exam) throw createError({ statusCode: 500, statusMessage: 'Không tạo được bài kiểm tra.' })
  // Cả đơn vị dùng CHUNG một đề để so sánh công bằng; đáp án chỉ lưu ở bảng server.
  await sb.from('exam_keys').insert({ exam_id: exam.id, letters: makeExamSequence(LETTERS, perStage).join(''), digits: makeExamSequence(DIGITS, perStage).join('') })
  await sb.from('exam_assignments').insert(allowed.map(t => ({ exam_id: exam.id, user_id: t.id })))
  await audit(event, userId, 'exam.create', title, { students: allowed.length, mode, speed })
  return { exam, assigned: allowed.length }
})
