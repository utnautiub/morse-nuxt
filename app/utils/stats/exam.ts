import type { AlignResult } from '../../types'

export interface ExamResponse {
  target: string
  answer: string
  responseMs?: number
}

/** Chọn ngẫu nhiên có hoàn lại để mỗi lượt có thể xuất hiện lại mọi ký tự trong bộ đề. */
export function makeExamSequence(pool: string[], count = 30, random: () => number = Math.random): string[] {
  if (!pool.length || count <= 0) return []
  return Array.from({ length: Math.floor(count) }, () => {
    const index = Math.min(pool.length - 1, Math.max(0, Math.floor(random() * pool.length)))
    return pool[index]!
  })
}

/** Chấm từng ô của bài thi, giữ nguyên dữ liệu nhầm ký tự để phân tích điểm yếu. */
export function scoreExamResponses(responses: ExamResponse[]): AlignResult {
  const result: AlignResult = {
    per: {}, conf: {}, correct: 0, wrong: 0, missed: 0, extra: 0,
    n: responses.length, acc: 0,
  }

  for (const row of responses) {
    const target = row.target.toUpperCase()
    const answer = row.answer.toUpperCase()
    if (!target) continue
    const per = (result.per[target] ||= [0, 0])
    per[0]++
    if (answer === target) {
      per[1]++
      result.correct++
    } else if (!answer) {
      result.missed++
    } else {
      result.wrong++
      const conf = (result.conf[target] ||= {})
      conf[answer] = (conf[answer] || 0) + 1
    }
  }

  result.acc = result.n ? result.correct / result.n : 0
  return result
}
