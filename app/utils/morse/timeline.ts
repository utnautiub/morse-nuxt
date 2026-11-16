import type { Timeline, TimelineChar, TimelineEvent, TimingOpts } from '../../types'
import { patternOf, unitSec } from './code'

/** Token khung bản điện: "=" mở đầu, "+" kết thúc. */
export const FRAME_MARKS: ReadonlySet<string> = new Set(['=', '+'])

/**
 * Dựng dòng thời gian phát. cpm: chữ/phút.
 * charSpace / wordSpace: hệ số giãn cách giữa ký tự / giữa nhóm (1 = chuẩn; > 1 = Farnsworth).
 * ramp: tốc độ tăng dần theo tiến độ bản điện.
 */
export function buildTimeline(text: string, opts: TimingOpts = {}): Timeline {
  const { cpm = 75, farn, abbrev = false, ramp = null } = opts
  const cs = opts.charSpace ?? farn ?? 1, ws = opts.wordSpace ?? farn ?? 1
  const groupSize = Number.isFinite(opts.groupSize) && (opts.groupSize ?? 0) > 0 ? Math.round(opts.groupSize!) : 0
  const frameGapUnits = Number.isFinite(opts.frameGapUnits) && (opts.frameGapUnits ?? 0) > 0 ? opts.frameGapUnits! : 7
  const groupSpaceUnits = Number.isFinite(opts.groupSpaceUnits) && (opts.groupSpaceUnits ?? 0) > 0 ? opts.groupSpaceUnits! : 7
  const src = text.toUpperCase().replace(/\s+/g, ' ').trim()
  const events: TimelineEvent[] = [], chars: TimelineChar[] = []
  const n = src.replace(/ /g, '').length || 1
  let t = 0, done = 0, lastWasSpace = false, lastU = unitSec(75)
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!
    if (ch === ' ') {
      if (!lastWasSpace) {
        // Bản điện nhóm 3/5 ký tự dùng khoảng cách nhóm dài hơn văn bản thường.
        // Chỉ áp dụng giữa hai token có đúng kích thước nhóm; khoảng trống quanh
        // dấu đầu/cuối bản điện vẫn giữ chuẩn từ thông thường.
        const leftToken = src.slice(0, i).trimEnd().split(' ').at(-1) || ''
        const rightToken = src.slice(i + 1).trimStart().split(' ')[0] || ''
        const isGroupBoundary = groupSize > 0
          && leftToken.length === groupSize
          && rightToken.length === groupSize
          && /^[A-Z0-9]+$/.test(leftToken)
          && /^[A-Z0-9]+$/.test(rightToken)
        // Dấu khung "=" / "+" có khoảng nghỉ riêng để hiệu chuẩn độc lập với khoảng nghỉ giữa các nhóm.
        const touchesFrame = FRAME_MARKS.has(leftToken) || FRAME_MARKS.has(rightToken)
        const gapUnits = touchesFrame ? frameGapUnits : isGroupBoundary ? groupSpaceUnits : 7
        t += Math.max(0, gapUnits * lastU * ws - 3 * lastU * cs)
      }
      lastWasSpace = true
      continue
    }
    const pat = patternOf(ch, abbrev)
    if (!pat) continue
    lastWasSpace = false
    const speed = ramp ? ramp.from + (ramp.to - ramp.from) * (done / Math.max(1, n - 1)) : cpm
    const u = unitSec(speed); lastU = u
    const s = t
    for (let k = 0; k < pat.length; k++) {
      const d = (pat[k] === '.' ? 1 : 3) * u
      events.push({ s: t, d })
      t += d + (k < pat.length - 1 ? u : 0)
    }
    chars.push({ idx: i, ch, s, e: t })
    t += 3 * u * cs
    done++
  }
  return { src, events, chars, total: t }
}

/** Chỉ số ký tự đang phát tại thời điểm t (giây), -1 nếu chưa bắt đầu. */
export function findChar(tl: Timeline, t: number): number {
  const c = tl.chars
  if (!c.length || t < 0) return -1
  let lo = 0, hi = c.length - 1, r = -1
  while (lo <= hi) { const m = (lo + hi) >> 1; if (c[m]!.s <= t) { r = m; lo = m + 1 } else hi = m - 1 }
  return r
}
/** Đang có tín hiệu (đèn sáng) tại thời điểm t? */
export function inTone(tl: Timeline, t: number): boolean {
  const e = tl.events
  let lo = 0, hi = e.length - 1, r = -1
  while (lo <= hi) { const m = (lo + hi) >> 1; if (e[m]!.s <= t) { r = m; lo = m + 1 } else hi = m - 1 }
  return r >= 0 && t < e[r]!.s + e[r]!.d
}
