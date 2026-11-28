// Chi tiết một bài kiểm tra đã làm.
//   Học viên (bài của mình): điểm, ký tự sai, lỗi hay nhầm; ĐỐI CHIẾU TỪNG CÂU với đáp án chỉ khi bài đã ĐÓNG
//     (cả trung đội chung một đề — hiện đáp án sớm là lộ đề cho người đang làm).
//   Cán bộ (học viên trong phạm vi quản lý): xem đầy đủ bất cứ lúc nào.
import { createError, defineEventHandler, readBody } from 'h3'
import type { Exam, ExamAssignment, Profile } from '../../../app/types/account'
import { isManager } from '../../../app/types/account'
import { requireUser, supabaseAdmin } from '../../utils/supabase'
import { canManageUser, managerScope } from '../../utils/manage'

interface Answer { target: string; answer: string; ok: boolean; ms: number | null }

export default defineEventHandler(async (event) => {
  const { userId, profile: me } = await requireUser(event)
  const body = await readBody<{ assignment_id?: string }>(event)
  const sb = supabaseAdmin(event)
  const { data: a } = await sb.from('exam_assignments').select('*').eq('id', String(body?.assignment_id || '')).maybeSingle<ExamAssignment & { responses?: { answer?: string; responseMs?: number }[] | null; auto_submitted?: boolean }>()
  const notFound = () => createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài làm.' })
  if (!a) throw notFound()

  const manager = isManager(me.role)
  if (a.user_id !== userId) {
    if (!manager) throw notFound()
    const { data: t } = await sb.from('profiles').select('*').eq('id', a.user_id).maybeSingle<Profile>()
    const scope = await managerScope(event, me)
    // Xem (không sửa): đại đội/tiểu đoàn xem cả học viên lẫn cán bộ trong phạm vi
    if (!t || !(scope.all || (t.unit_id && scope.platoonIds.has(t.unit_id)) || canManageUser(me, t, scope))) throw notFound()
  }
  const { data: exam } = await sb.from('exams').select('*').eq('id', a.exam_id).maybeSingle<Exam>()
  if (!exam) throw notFound()
  const { data: student } = await sb.from('profiles').select('full_name, username').eq('id', a.user_id).maybeSingle<{ full_name: string; username: string }>()

  const showKey = manager || exam.status === 'closed'
  let letters: Answer[] | null = null
  let digits: Answer[] | null = null
  if (a.status === 'submitted' && showKey) {
    const { data: key } = await sb.from('exam_keys').select('letters, digits').eq('exam_id', exam.id).maybeSingle<{ letters: string; digits: string }>()
    if (key) {
      const resp = Array.isArray(a.responses) ? a.responses : []
      const row = (target: string, i: number): Answer => {
        const r = resp[i] || {}
        const answer = String(r.answer ?? '').toUpperCase()
        return { target, answer, ok: !!answer && answer === target, ms: typeof r.responseMs === 'number' ? r.responseMs : null }
      }
      letters = key.letters.split('').map((t, i) => row(t, i))
      digits = key.digits.split('').map((t, i) => row(t, key.letters.length + i))
    }
  }

  return {
    exam: { id: exam.id, title: exam.title, mode: exam.mode, speed: exam.speed, status: exam.status, created_at: exam.created_at },
    student: student ?? null,
    result: {
      status: a.status, score: a.score == null ? null : Number(a.score), grade: a.grade, acc: a.acc == null ? null : Number(a.acc),
      correct: a.correct, n: a.n, blur_count: a.blur_count, duration_s: a.duration_s, submitted_at: a.submitted_at, started_at: a.started_at,
      auto_submitted: !!a.auto_submitted,
    },
    per: a.per ?? {}, conf: a.conf ?? {},
    answers: letters && digits ? { letters, digits } : null,
    key_hidden: a.status === 'submitted' && !showKey,
  }
})
