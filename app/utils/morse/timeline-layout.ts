// Bố cục hình học của timeline "xem lại" (dạng sóng + nhãn lỗi + chữ giải mã + trục thời gian).
// Thuần túy để kiểm thử và để component chỉ việc vẽ; mọi tọa độ tính bằng px của hệ SVG.
import type { IssueKind, KeyingAnalysis } from './keying'

export const REVIEW_H = 188
/** Các làn theo chiều dọc. */
export const LANES = { labelRow1: 6, labelRow2: 30, high: 64, low: 124, letters: 152, axis: 178 } as const

export interface ReviewGeometry { viewStart: number; pxPerMs: number; width: number; height: number }

export type LabelTone = 'err' | 'warn'
export interface ReviewLayout {
  ticks: Array<{ x: number; label: string }>
  /** Khoảng nghỉ bị gắn lỗi. */
  bands: Array<{ x: number; w: number; tone: LabelTone }>
  marks: Array<{ index: number; x: number; w: number; kind: 'tich' | 'ta'; flagged: boolean }>
  /** Đường sóng vuông (chỉ phần nhìn thấy). */
  wave: string
  labels: Array<{ x: number; w: number; row: 0 | 1; text: string; tone: LabelTone; targetX: number; issueIndex: number }>
  letters: Array<{ x: number; text: string; flagged: boolean; invalid: boolean }>
  cursorX: number | null
}

export const ISSUE_SHORT: Record<IssueKind, string> = { meo_tich: 'Méo tích', meo_ta: 'Méo tà', nham: 'Nhầm', dinh: 'Dính', roi: 'Rời', mo_ho: 'Lửng lơ' }
export const issueTone = (kind: IssueKind): LabelTone => (kind === 'mo_ho' ? 'warn' : 'err')

/** Tích 80 ms ≈ 20 px; bài dài thì nén lại (30 phút ≈ 100 nghìn px). */
export function reviewGeometry(analysis: KeyingAnalysis | null, marksEndMs: number, marksStartMs: number): ReviewGeometry {
  const viewStart = analysis ? Math.max(-150, marksStartMs - 400) : -150
  const span = marksEndMs - viewStart
  const pxPerMs = span <= 60000 ? 0.25 : span <= 300000 ? 0.12 : 0.06
  return { viewStart, pxPerMs, width: Math.max(900, Math.round((span + 300) * pxPerMs)), height: REVIEW_H }
}

export const clock = (ms: number): string => `${Math.floor(Math.max(0, ms) / 60000)}:${String(Math.floor((Math.max(0, ms) / 1000) % 60)).padStart(2, '0')}`

/** Chiều rộng ước lượng của nhãn (px) theo số ký tự, đủ để tránh chồng nhau. */
const labelWidth = (text: string): number => Math.round(text.length * 6.3 + 14)

export function layoutReview(analysis: KeyingAnalysis, g: ReviewGeometry, visible: [number, number], cursorMs: number | null): ReviewLayout {
  const x = (ms: number): number => Math.round((ms - g.viewStart) * g.pxPerMs * 10) / 10
  const inView = (a: number, b: number): boolean => b >= visible[0] && a <= visible[1]
  const { high, low } = LANES

  const marks = analysis.marks.filter(m => inView(m.startMs, m.endMs)).map(m => ({ index: m.index, x: x(m.startMs), w: Math.max(1.5, x(m.endMs) - x(m.startMs)), kind: m.kind, flagged: m.flagged }))

  let wave = `M0 ${low}`
  for (const m of marks) wave += ` L${m.x} ${low} L${m.x} ${high} L${m.x + m.w} ${high} L${m.x + m.w} ${low}`
  wave += ` L${g.width} ${low}`

  const bands = analysis.issues.filter(i => i.part === 'gap' && inView(i.startMs, i.endMs)).map(i => ({ x: x(i.startMs), w: Math.max(3, x(i.endMs) - x(i.startMs)), tone: issueTone(i.kind) }))

  // Nhãn lỗi: xếp vào hai hàng theo kiểu tham lam để không đè lên nhau.
  const labels: ReviewLayout['labels'] = []
  const rowEnd: [number, number] = [-Infinity, -Infinity]
  analysis.issues.forEach((issue, issueIndex) => {
    if (!inView(issue.startMs, issue.endMs)) return
    const text = ISSUE_SHORT[issue.kind]
    const w = labelWidth(text)
    const cx = x((issue.startMs + issue.endMs) / 2)
    const left = cx - w / 2
    // Hàng 0 nếu còn trống, không thì hàng 1; hết chỗ cả hai thì dùng hàng đang kết thúc sớm hơn (chấp nhận chồng nhẹ).
    const row: 0 | 1 = left >= rowEnd[0] + 4 ? 0 : left >= rowEnd[1] + 4 ? 1 : rowEnd[0] <= rowEnd[1] ? 0 : 1
    rowEnd[row] = Math.max(rowEnd[row], left + w)
    labels.push({ x: left, w, row, text, tone: issueTone(issue.kind), targetX: cx, issueIndex })
  })

  // Chữ giải mã dưới dạng sóng; ẩn khi bài bị nén quá nhỏ.
  const letters: ReviewLayout['letters'] = g.pxPerMs >= 0.1
    ? analysis.chars.filter(c => inView(c.startMs, c.endMs)).map(c => ({ x: x((c.startMs + c.endMs) / 2), text: c.ch, flagged: c.flagged, invalid: c.ch === '?' }))
    : []

  const step = g.width / g.pxPerMs > 600000 ? 30000 : g.width / g.pxPerMs > 60000 ? 5000 : 1000
  const ticks: ReviewLayout['ticks'] = []
  const from = Math.max(0, Math.ceil(Math.max(g.viewStart, visible[0]) / step) * step)
  for (let t = from; t <= Math.min(visible[1], g.viewStart + g.width / g.pxPerMs); t += step) ticks.push({ x: x(t), label: clock(t) })

  return { ticks, bands, marks, wave, labels, letters, cursorX: cursorMs === null ? null : x(cursorMs) }
}
