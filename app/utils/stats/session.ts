import type { AlignResult, Session } from '../../types'

/** Dựng bản ghi session đầy đủ (điền mặc định) từ kết quả căn chỉnh và thông tin bài. */
export function buildSession(input: Partial<Session> & Partial<AlignResult> & { mode: string }): Session {
  const ts = input.ts || Date.now()
  const n = input.n ?? Object.values(input.per || {}).reduce((t, e) => t + e[0], 0)
  return {
    conf: {}, per: {}, wrong: 0, missed: 0, correct: 0, sec: 0,
    ...input, ts, n, acc: input.acc ?? (n ? (input.correct || 0) / n : 0),
  } as Session
}
export const newSessionId = (ts: number): string => 's:' + ts + ':' + Math.random().toString(36).slice(2, 6)
