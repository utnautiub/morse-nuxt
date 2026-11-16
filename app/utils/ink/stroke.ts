// Lõi vẽ tay cho "Luyện thu viết chữ" (Beta): làm mượt nét, bề dày theo vận tốc/áp lực, hoàn tác – làm lại, xuất SVG.
// Ý tưởng bề dày theo vận tốc và làm mượt bằng Bezier tham khảo react-native-signature-ink (MIT, https://github.com/maitrungduc1410/react-native-signature-ink);
// bản này viết lại cho canvas web, không dùng mã của thư viện đó. Thuần túy: không DOM, dùng được trong test.

export interface InkPoint { x: number; y: number; t: number; /** áp lực 0–1; chuột thường là 0 hoặc 0,5 */ p?: number }
export interface Stroke { pts: InkPoint[] }
export interface PenOptions {
  minWidth: number; maxWidth: number
  /** Vận tốc (px/ms) mà từ đó nét mảnh nhất. */
  fastSpeed: number
  /** 0–1: mức làm mượt bề dày giữa hai đoạn liên tiếp (càng cao càng ít giật). */
  smoothing: number
}
export const DEFAULT_PEN: PenOptions = { minWidth: 1.6, maxWidth: 5.2, fastSpeed: 2.2, smoothing: 0.65 }

/** Một đoạn Bezier bậc hai đã tính sẵn bề dày, sẵn sàng để vẽ. */
export interface InkSegment { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number; w0: number; w1: number }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Bề dày từ vận tốc (px/ms) và áp lực. Chậm → dày, nhanh → mảnh; có áp lực thật thì áp lực quyết định phần lớn. */
export function penWidth(speed: number, pressure: number | undefined, o: PenOptions = DEFAULT_PEN): number {
  const v = clamp(speed / o.fastSpeed, 0, 1)
  const byVelocity = o.maxWidth - (o.maxWidth - o.minWidth) * v
  if (pressure == null || pressure <= 0 || pressure === 0.5) return byVelocity
  const byPressure = o.minWidth + (o.maxWidth - o.minWidth) * clamp(pressure, 0, 1)
  return 0.35 * byVelocity + 0.65 * byPressure
}

/** Bỏ điểm trùng/quá gần để nét không bị nhiễu khi chạm đứng yên. */
export function dedupe(pts: InkPoint[], minDist = 0.6): InkPoint[] {
  const out: InkPoint[] = []
  for (const p of pts) {
    const q = out.at(-1)
    if (!q || Math.hypot(p.x - q.x, p.y - q.y) >= minDist) out.push(p)
  }
  if (pts.length && out.at(-1) !== pts.at(-1)) out.push(pts.at(-1)!)
  return out
}

/** Chuyển một nét thành các đoạn Bezier bậc hai qua trung điểm (đường cong mượt, đi qua đầu và cuối nét). */
export function strokeSegments(stroke: Stroke, o: PenOptions = DEFAULT_PEN): InkSegment[] {
  const pts = dedupe(stroke.pts)
  if (pts.length === 0) return []
  const w = (i: number, prev?: number): number => {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!
    const dt = Math.max(1, b.t - a.t)
    const raw = penWidth(Math.hypot(b.x - a.x, b.y - a.y) / dt, b.p, o)
    return prev == null ? raw : prev * o.smoothing + raw * (1 - o.smoothing)
  }
  if (pts.length === 1) { const p = pts[0]!, r = penWidth(0, p.p, o); return [{ x0: p.x, y0: p.y, cx: p.x, cy: p.y, x1: p.x + 0.01, y1: p.y, w0: r, w1: r }] }
  if (pts.length === 2) { const [a, b] = pts as [InkPoint, InkPoint], r = w(1); return [{ x0: a.x, y0: a.y, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, x1: b.x, y1: b.y, w0: r, w1: r }] }
  const segs: InkSegment[] = []
  let width = w(1)
  let sx = pts[0]!.x, sy = pts[0]!.y
  for (let i = 1; i < pts.length; i++) {
    const c = pts[i]!, n = pts[i + 1]
    const ex = n ? (c.x + n.x) / 2 : c.x, ey = n ? (c.y + n.y) / 2 : c.y
    const nw = w(i, width)
    segs.push({ x0: sx, y0: sy, cx: c.x, cy: c.y, x1: ex, y1: ey, w0: width, w1: nw })
    width = nw; sx = ex; sy = ey
  }
  return segs
}

/** Điểm trên Bezier bậc hai tại u∈[0,1]. */
export const bezierAt = (s: InkSegment, u: number): { x: number; y: number } => {
  const k = 1 - u
  return { x: k * k * s.x0 + 2 * k * u * s.cx + u * u * s.x1, y: k * k * s.y0 + 2 * k * u * s.cy + u * u * s.y1 }
}

/** Xuất các nét sang SVG (mỗi đoạn là một path riêng để giữ bề dày thay đổi). */
export function strokesToSvg(strokes: Stroke[], width: number, height: number, o: PenOptions = DEFAULT_PEN, color = '#111'): string {
  const f = (n: number) => Math.round(n * 100) / 100
  const paths: string[] = []
  for (const st of strokes) for (const s of strokeSegments(st, o)) {
    paths.push(`<path d="M${f(s.x0)} ${f(s.y0)}Q${f(s.cx)} ${f(s.cy)} ${f(s.x1)} ${f(s.y1)}" stroke-width="${f((s.w0 + s.w1) / 2)}"/>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(width)} ${f(height)}" width="${f(width)}" height="${f(height)}" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${paths.join('')}</svg>`
}

/** Khung bao của toàn bộ nét; null nếu chưa vẽ. */
export function inkBounds(strokes: Stroke[]): { x: number; y: number; w: number; h: number } | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const s of strokes) for (const p of s.pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y) }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null
}
/** Trống nếu không có nét hoặc chỉ là vài chấm li ti (chạm nhầm). */
export function isBlank(strokes: Stroke[], minExtent = 6): boolean {
  const b = inkBounds(strokes)
  return !b || Math.max(b.w, b.h) < minExtent
}

/** Lịch sử hoàn tác/làm lại bất biến. */
export interface InkState { strokes: Stroke[]; redo: Stroke[] }
export const emptyInk = (): InkState => ({ strokes: [], redo: [] })
export const addStroke = (s: InkState, stroke: Stroke): InkState => ({ strokes: [...s.strokes, stroke], redo: [] })
export const undoStroke = (s: InkState): InkState => (s.strokes.length ? { strokes: s.strokes.slice(0, -1), redo: [...s.redo, s.strokes.at(-1)!] } : s)
export const redoStroke = (s: InkState): InkState => (s.redo.length ? { strokes: [...s.strokes, s.redo.at(-1)!], redo: s.redo.slice(0, -1) } : s)
