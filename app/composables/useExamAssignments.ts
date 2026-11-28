import type { ExamMode } from '~/types/account'

export interface PendingAssignment {
  id: string
  status: 'sent' | 'started'
  created_at: string
  exam: { id: string; title: string; mode: ExamMode; speed: number; per_stage: number; status: 'open' | 'closed' } | null
}
export interface AssignmentStart {
  assignment_id: string
  exam: { id: string; title: string; mode: ExamMode; speed: number; per_stage: number }
  letters: string[]
  digits: string[]
}
export interface SubmitPayload {
  assignment_id: string; letters: string[]; digits: string[]; response_ms: number[]; blur_count: number; duration_s: number
}
export interface SubmitResult { score: number; grade: string; gradeLabel?: string; acc: number; correct?: number; n?: number; already?: boolean; answered?: number; auto?: boolean }
/** Kết quả tự lưu: `closed` = cán bộ đã đóng bài, hệ thống đã thu bài và chấm (`result`). */
export interface ProgressResult { ok?: boolean; closed?: boolean; result?: SubmitResult | null }

const QUEUE = 'morse:exam-submit-queue'
const pending = ref<PendingAssignment[]>([])
/** Bài đang làm (để không bật thông báo chồng lên chính bài đó). */
const activeAssignment = ref<string | null>(null)

const readQueue = (): SubmitPayload[] => { try { return JSON.parse(localStorage.getItem(QUEUE) || '[]') as SubmitPayload[] } catch { return [] } }
const writeQueue = (q: SubmitPayload[]) => { try { localStorage.setItem(QUEUE, JSON.stringify(q)) } catch { /* bỏ qua */ } }

/** Bài kiểm tra được giao cho học viên: tải danh sách, bắt đầu, nộp (có hàng đợi khi mất mạng). */
export function useExamAssignments() {
  const auth = useAuth()

  async function refresh(): Promise<void> {
    const sb = useSupabase()
    const uid = auth.profile.value?.id
    if (!sb || !uid || auth.profile.value?.role !== 'student') { pending.value = []; return }
    const { data } = await sb.from('exam_assignments')
      .select('id, status, created_at, exam:exams(id, title, mode, speed, per_stage, status)')
      .eq('user_id', uid).in('status', ['sent', 'started']).order('created_at', { ascending: false })
    const queued = new Set(readQueue().map(q => q.assignment_id))
    // Chỉ bài CÒN MỞ: bài đã đóng thì cán bộ đã thu/chấm (hoặc ghi "không làm") — không nhắc học viên nữa.
    pending.value = ((data || []) as unknown as PendingAssignment[])
      .filter(a => a.exam && !queued.has(a.id) && a.exam.status === 'open')
  }

  const start = (id: string) => authFetch<AssignmentStart>('/api/exams/start', { assignment_id: id })
  /** Tự lưu bài làm dở; lỗi mạng thì bỏ qua (lần sau gửi lại). */
  const progress = (p: SubmitPayload) => authFetch<ProgressResult>('/api/exams/progress', p).catch(() => ({ ok: false }) as ProgressResult)

  /** Nộp bài; mất mạng thì giữ lại và tự gửi khi có mạng. Trả null nếu đã xếp hàng chờ. */
  async function submit(p: SubmitPayload): Promise<SubmitResult | null> {
    try {
      const r = await authFetch<SubmitResult>('/api/exams/submit', p)
      pending.value = pending.value.filter(a => a.id !== p.assignment_id)
      return r
    } catch (e) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false || /fetch|network|kết nối/i.test((e as Error).message)) {
        writeQueue([...readQueue().filter(q => q.assignment_id !== p.assignment_id), p])
        pending.value = pending.value.filter(a => a.id !== p.assignment_id)
        return null
      }
      throw e
    }
  }

  /** Gửi lại các bài đã làm xong lúc mất mạng. */
  async function flushQueue(): Promise<number> {
    const q = readQueue()
    if (!q.length || !auth.loggedIn.value) return 0
    let sent = 0
    const left: SubmitPayload[] = []
    for (const p of q) {
      try { await authFetch('/api/exams/submit', p); sent++ } catch (e) {
        // Lỗi nghiệp vụ (bài bị đóng/không tồn tại) thì bỏ; lỗi mạng thì giữ lại.
        if (/fetch|network|kết nối|hết hạn/i.test((e as Error).message)) left.push(p)
      }
    }
    writeQueue(left)
    return sent
  }

  return { pending, activeAssignment, refresh, start, submit, progress, flushQueue, queued: () => readQueue().length }
}
