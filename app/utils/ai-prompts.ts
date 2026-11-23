import type { AlignResult } from '~/types'

/** Câu báo khóa trợ lý khi đang làm bài thi. */
export const EXAM_AI_LOCK = 'Đang thi: Trợ lý AI tạm khóa đến khi nộp bài.'

/** Các ký tự sai nhiều nhất, dạng "S 2/4, H 1/3". */
export function weakFromAlign(r: AlignResult | null | undefined, limit = 6): string {
  if (!r) return ''
  return Object.entries(r.per)
    .filter(([, [n, ok]]) => ok < n)
    .sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0])
    .slice(0, limit)
    .map(([c, [n, ok]]) => `${c} ${ok}/${n}`)
    .join(', ')
}

/** Các cặp nhầm nhiều nhất trong một bài, dạng "S→H ×2". */
export function confusionsFromAlign(r: AlignResult | null | undefined, limit = 5): string {
  if (!r) return ''
  return Object.entries(r.conf)
    .flatMap(([want, got]) => Object.entries(got).map(([g, count]) => ({ pair: `${want}→${g}`, count })))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map(item => `${item.pair} ×${item.count}`)
    .join(', ')
}

/** Tóm tắt kết quả chấm theo ký tự để đưa vào câu hỏi gửi AI. */
export function alignSummary(r: AlignResult): string {
  const weak = weakFromAlign(r)
  const conf = confusionsFromAlign(r)
  return [
    `độ chính xác ${Math.round(r.acc * 100)}%`,
    `đúng ${r.correct}, sai ${r.wrong}, bỏ sót ${r.missed}${r.extra ? `, thừa ${r.extra}` : ''}`,
    weak && `ký tự cần chú ý: ${weak}`,
    conf && `hay nhầm: ${conf}`,
  ].filter(Boolean).join('; ')
}
