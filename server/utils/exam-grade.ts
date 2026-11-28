// Chấm bài kiểm tra phía server (từ đáp án lưu ở exam_keys) — dùng cho: học viên nộp, và cán bộ ĐÓNG BÀI (thu bài).
import type { H3Event } from 'h3'
import type { ExamAssignment } from '../../app/types/account'
import { scoreExamResponses, type ExamResponse } from '../../app/utils/stats/exam'
import { gradeOf, scoreFromAcc } from '../../app/config/grading'
import { supabaseAdmin } from './supabase'

/** Bài làm (đã hoặc chưa xong) do máy học viên gửi lên. */
export interface ExamInput { letters: string[]; digits: string[]; response_ms: number[]; blur_count: number; duration_s: number }

const clean = (v: unknown, pool: RegExp) => Array.isArray(v) ? v.slice(0, 60).map(x => { const c = String(x ?? '').toUpperCase().slice(0, 1); return pool.test(c) ? c : '' }) : []
const nums = (v: unknown) => Array.isArray(v) ? v.slice(0, 120).map(x => Math.max(0, Math.min(600000, Math.round(Number(x) || 0)))) : []

/** Làm sạch dữ liệu từ trình duyệt (không tin dữ liệu gửi lên). */
export function sanitizeInput(b: Record<string, unknown> | null | undefined): ExamInput {
  return {
    letters: clean(b?.letters, /^[A-Z]$/),
    digits: clean(b?.digits, /^[0-9]$/),
    response_ms: nums(b?.response_ms),
    blur_count: Math.max(0, Math.min(999, Math.round(Number(b?.blur_count) || 0))),
    duration_s: Math.max(0, Math.min(86400, Math.round(Number(b?.duration_s) || 0))),
  }
}

export interface GradeResult { score: number; grade: string; gradeLabel: string; acc: number; correct: number; n: number; answered: number; auto: boolean; per?: unknown; conf?: unknown }

/**
 * Chấm và lưu: câu chưa làm tính SAI. Chỉ cập nhật khi bài còn ở trạng thái "đang làm"
 * (tránh chấm hai lần khi học viên nộp đúng lúc cán bộ đóng bài). Trả null nếu bài đã được chấm trước đó.
 */
export async function gradeAndSave(event: H3Event, a: ExamAssignment, input: ExamInput, auto: boolean): Promise<GradeResult | null> {
  const sb = supabaseAdmin(event)
  const { data: key } = await sb.from('exam_keys').select('letters, digits').eq('exam_id', a.exam_id).single<{ letters: string; digits: string }>()
  if (!key) throw new Error('Đề bài bị thiếu.')
  const rows: ExamResponse[] = [
    ...key.letters.split('').map((target, i) => ({ target, answer: input.letters[i] || '', responseMs: input.response_ms[i] })),
    ...key.digits.split('').map((target, i) => ({ target, answer: input.digits[i] || '', responseMs: input.response_ms[key.letters.length + i] })),
  ]
  const r = scoreExamResponses(rows)
  const score = scoreFromAcc(r.acc)
  const grade = gradeOf(score)
  const answered = input.letters.filter(Boolean).length + input.digits.filter(Boolean).length
  const patch: Record<string, unknown> = {
    status: 'submitted', submitted_at: new Date().toISOString(), auto_submitted: auto,
    score, acc: Math.round(r.acc * 10000) / 10000, correct: r.correct, wrong: r.wrong + r.missed, n: r.n, grade: grade.id,
    // KHÔNG lưu đáp án vào bài làm (học viên đọc được bài của mình ⇒ lộ đề cho người đang làm). Chỉ lưu câu trả lời;
    // đáp án ghép lại ở server (/api/exams/result) từ exam_keys khi được phép xem.
    per: r.per, conf: r.conf, responses: rows.map(x => ({ answer: x.answer, responseMs: x.responseMs })), blur_count: input.blur_count, duration_s: input.duration_s || null,
  }
  const save = (p: Record<string, unknown>) => sb.from('exam_assignments').update(p).eq('id', a.id).eq('status', 'started').select('id')
  let { data, error } = await save(patch)
  // CSDL cũ chưa có cột auto_submitted (chưa chạy lại schema.sql) → vẫn lưu điểm như trước.
  if (error && /auto_submitted/.test(error.message)) {
    const { auto_submitted: _drop, ...rest } = patch
    ;({ data, error } = await save(rest))
  }
  if (error) throw new Error('Không lưu được bài làm.')
  if (!data?.length) return null
  return { score, grade: grade.id, gradeLabel: grade.label, acc: r.acc, correct: r.correct, n: r.n, answered, auto, per: r.per, conf: r.conf }
}

/** Kết quả đã lưu (khi bài đã được chấm trước đó). */
export const savedResult = (a: ExamAssignment & { auto_submitted?: boolean }): GradeResult => ({
  score: Number(a.score ?? 0), grade: a.grade ?? '', gradeLabel: '', acc: Number(a.acc ?? 0), correct: a.correct ?? 0, n: a.n ?? 0,
  answered: Array.isArray(a.responses) ? (a.responses as { answer?: string }[]).filter(x => x.answer).length : 0, auto: !!a.auto_submitted,
})
