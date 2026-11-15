// Đo hiệu quả luyện tập trên chính dữ liệu của người học: các ký tự yếu lúc đầu có khá lên không, so với ký tự còn lại?
// Phương pháp "chênh lệch của chênh lệch" (difference-in-differences) để loại phần tiến bộ chung (quen tai, quen bàn phím):
//   hiệu quả = (độ chính xác ký tự yếu sau − trước) − (độ chính xác nhóm đối chứng sau − trước).
// Đây là số liệu quan sát trên một người, KHÔNG phải thử nghiệm đối chứng ngẫu nhiên; dùng làm bằng chứng sơ bộ và để huấn luyện viên AI
// biết biện pháp nào đang có tác dụng (xem docs/THU-NGHIEM-HIEU-QUA.md cho quy trình thử nghiệm nhóm).
import type { Session } from '../../types'

export interface EffectOptions {
  /** Số ký tự yếu theo dõi. */
  weakCount: number
  /** Số lượt tối thiểu của mỗi ký tự ở mỗi giai đoạn để được tính. */
  minSamples: number
  /** Số bài tối thiểu (tổng) để có báo cáo. */
  minSessions: number
  /** Ngưỡng độ chính xác để coi một ký tự là yếu ở giai đoạn đầu. */
  weakBelow: number
  /** Mức thay đổi (điểm phần trăm) coi là có ý nghĩa thực tế. */
  minDeltaPp: number
}
export const DEFAULT_EFFECT_OPTIONS: EffectOptions = { weakCount: 5, minSamples: 4, minSessions: 8, weakBelow: 0.9, minDeltaPp: 5 }

export interface Rate { n: number; k: number; acc: number }
export interface CharEffect { ch: string; before: Rate; after: Rate; deltaPp: number }
export type EffectVerdict = 'improved' | 'declined' | 'no_change' | 'unclear'
export interface EffectReport {
  ready: boolean
  /** Lý do chưa có báo cáo (khi ready = false). */
  reason?: string
  cutoffTs?: number
  beforeSessions: number
  afterSessions: number
  weak: CharEffect[]
  weakBefore?: Rate; weakAfter?: Rate
  controlBefore?: Rate; controlAfter?: Rate
  /** Thay đổi của nhóm yếu, điểm phần trăm. */
  weakDeltaPp?: number
  /** Thay đổi của nhóm đối chứng, điểm phần trăm; undefined nếu không có đối chứng. */
  controlDeltaPp?: number
  /** Hiệu quả sau khi trừ tiến bộ chung (nếu không có đối chứng thì bằng weakDeltaPp). */
  didPp?: number
  hasControl: boolean
  /** p hai phía của phép kiểm tỷ lệ hai mẫu cho nhóm yếu (trước vs sau). */
  pValue?: number
  verdict: EffectVerdict
  cpmBefore?: number; cpmAfter?: number
}

const rate = (n: number, k: number): Rate => ({ n, k, acc: n ? k / n : 0 })
function tally(sessions: Session[]): Map<string, [number, number]> {
  const m = new Map<string, [number, number]>()
  for (const s of sessions) for (const [ch, [n, k]] of Object.entries(s.per || {})) {
    const e = m.get(ch) || [0, 0]; e[0] += n; e[1] += k; m.set(ch, e)
  }
  return m
}
const avgCpm = (ss: Session[]): number | undefined => {
  const v = ss.filter(s => Number.isFinite(s.cpm) && (s.cpm || 0) > 0)
  return v.length ? Math.round(v.reduce((t, s) => t + s.cpm!, 0) / v.length) : undefined
}
/** Hàm phân phối chuẩn tích lũy (xấp xỉ Abramowitz–Stegun 7.1.26 cho erf). */
export function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x)
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf)
}
/** p hai phía, kiểm tra hai tỷ lệ độc lập bằng ước lượng gộp. */
export function twoProportionP(k1: number, n1: number, k2: number, n2: number): number {
  if (!n1 || !n2) return 1
  const p = (k1 + k2) / (n1 + n2), se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2))
  if (se === 0) return k1 / n1 === k2 / n2 ? 1 : 0
  const z = (k2 / n2 - k1 / n1) / se
  return Math.min(1, 2 * (1 - normalCdf(Math.abs(z))))
}

export function buildEffectReport(all: Session[], options: Partial<EffectOptions> = {}): EffectReport {
  const o = { ...DEFAULT_EFFECT_OPTIONS, ...options }
  const sessions = all.filter(s => s.per && Object.keys(s.per).length && s.n > 0).sort((a, b) => a.ts - b.ts)
  const empty = (reason: string, b = 0, a = 0): EffectReport => ({ ready: false, reason, beforeSessions: b, afterSessions: a, weak: [], hasControl: false, verdict: 'unclear' })
  if (sessions.length < o.minSessions) return empty(`Cần ít nhất ${o.minSessions} bài đã chấm (hiện có ${sessions.length}).`)
  const cut = Math.floor(sessions.length / 2)
  const before = sessions.slice(0, cut), after = sessions.slice(cut)
  const tb = tally(before), ta = tally(after)
  const base = [...tb.entries()].filter(([, [n]]) => n >= o.minSamples).map(([ch, [n, k]]) => ({ ch, n, acc: k / n }))
  const weakList = base.filter(x => x.acc < o.weakBelow).sort((a, b) => a.acc - b.acc || b.n - a.n).slice(0, o.weakCount)
  if (!weakList.length) return empty('Ở giai đoạn đầu chưa có ký tự nào yếu rõ rệt để theo dõi.', before.length, after.length)
  const weak: CharEffect[] = weakList.map(w => {
    const [an, ak] = ta.get(w.ch) || [0, 0]
    const [bn, bk] = tb.get(w.ch)!
    const b = rate(bn, bk), a = rate(an, ak)
    return { ch: w.ch, before: b, after: a, deltaPp: an ? (a.acc - b.acc) * 100 : NaN }
  })
  const tracked = weak.filter(w => w.after.n >= o.minSamples)
  if (!tracked.length) return { ...empty('Sau giai đoạn đầu chưa luyện lại các ký tự yếu đủ nhiều để so sánh.', before.length, after.length), weak, cutoffTs: after[0]!.ts }
  const sum = (xs: Rate[]) => rate(xs.reduce((t, r) => t + r.n, 0), xs.reduce((t, r) => t + r.k, 0))
  const weakB = sum(tracked.map(w => w.before)), weakA = sum(tracked.map(w => w.after))
  const weakSet = new Set(tracked.map(w => w.ch))
  const ctrlChars = base.filter(x => !weakSet.has(x.ch) && (ta.get(x.ch)?.[0] || 0) >= o.minSamples).map(x => x.ch)
  const hasControl = ctrlChars.length >= 3
  const ctrlB = hasControl ? sum(ctrlChars.map(ch => rate(tb.get(ch)![0], tb.get(ch)![1]))) : undefined
  const ctrlA = hasControl ? sum(ctrlChars.map(ch => rate(ta.get(ch)![0], ta.get(ch)![1]))) : undefined
  const weakDeltaPp = (weakA.acc - weakB.acc) * 100
  const controlDeltaPp = ctrlB && ctrlA ? (ctrlA.acc - ctrlB.acc) * 100 : undefined
  const didPp = weakDeltaPp - (controlDeltaPp ?? 0)
  const pValue = twoProportionP(weakB.k, weakB.n, weakA.k, weakA.n)
  const verdict: EffectVerdict = pValue < 0.1 && didPp >= o.minDeltaPp ? 'improved' : pValue < 0.1 && didPp <= -o.minDeltaPp ? 'declined' : weakB.n + weakA.n < 40 ? 'unclear' : 'no_change'
  return {
    ready: true, cutoffTs: after[0]!.ts, beforeSessions: before.length, afterSessions: after.length, weak,
    weakBefore: weakB, weakAfter: weakA, controlBefore: ctrlB, controlAfter: ctrlA, weakDeltaPp, controlDeltaPp, didPp, hasControl, pValue, verdict,
    cpmBefore: avgCpm(before), cpmAfter: avgCpm(after),
  }
}

/** Tóm tắt tối thiểu, không định danh, đưa vào snapshot của huấn luyện viên AI để kế hoạch tiếp theo dựa trên điều đã có tác dụng. */
export function effectForCoach(r: EffectReport): Record<string, unknown> | null {
  if (!r.ready) return null
  return {
    verdict: r.verdict, weakCharacters: r.weak.map(w => ({ character: w.ch, beforePct: Math.round(w.before.acc * 100), afterPct: w.after.n ? Math.round(w.after.acc * 100) : null })),
    weakDeltaPp: Math.round(r.weakDeltaPp ?? 0), netEffectPp: Math.round(r.didPp ?? 0), hasControl: r.hasControl, speedBefore: r.cpmBefore ?? null, speedAfter: r.cpmAfter ?? null,
  }
}

/** CSV cho thử nghiệm nhóm: mã ẩn danh do người dùng tự đặt, không chứa tên hay email. */
export function sessionsToCsv(sessions: Session[], anonId: string): string {
  const esc = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const head = ['anon_id', 'time_iso', 'mode', 'kind', 'cpm', 'n', 'correct', 'wrong', 'missed', 'accuracy', 'sec', 'score_letters', 'score_digits', 'score_avg']
  const rows = [...sessions].sort((a, b) => a.ts - b.ts).map(s => [anonId, new Date(s.ts).toISOString(), s.mode, s.kind, s.cpm, s.n, s.correct, s.wrong, s.missed, Math.round(s.acc * 1000) / 1000, s.sec, s.sL, s.sD, s.avg].map(esc).join(','))
  return [head.join(','), ...rows].join('\n') + '\n'
}
