// Luyện thông minh: chọn tần suất xuất hiện của từng ký tự theo độ chính xác gần đây.
import type { AdaptiveWeight, CharTable } from '../../types'
import type { ReflexMemoryState } from './reflex-memory'

/**
 * Xác suất xuất hiện của từng ký tự.
 * - Nhóm ký tự yếu (< 90%) chiếm phần lớn bản điện (tối đa 80%), chia theo mức độ yếu.
 * - Khi các ký tự đó tiến gần 90%, phần của nhóm yếu co lại dần; đạt 90% thì về mức bình thường.
 * - Ký tự chưa đủ dữ liệu được phát nhỉnh hơn một chút để thăm dò.
 */
export function adaptiveWeights(pool: string[], table: CharTable, reflexMemory: Record<string, ReflexMemoryState> = {}): AdaptiveWeight[] {
  type Info = { c: string; state: AdaptiveWeight['state']; r: number; gap: number }
  const info: Info[] = pool.map(c => {
    const e = table[c]
    const state = reflexMemory[c]
    const accuracyGap = e && e.raw >= 3 && e.acc < 0.9 ? (0.9 - e.acc) / 0.9 : 0
    const decayGap = state && state.retrievability < 0.85 ? (0.85 - state.retrievability) / 0.85 : 0
    const gap = Math.max(accuracyGap, decayGap)
    if (!e && !decayGap) return { c, state: 'new', r: 1.6, gap: 0 }
    if (e && e.raw < 3 && !decayGap) return { c, state: 'new', r: 1.6, gap: 0 }
    if (gap <= 0) return { c, state: 'ok', r: 1, gap: 0 }
    return { c, state: 'weak', gap, r: 1 + 18 * gap * gap + 6 * gap }
  })
  const weak = info.filter(x => x.state === 'weak'), rest = info.filter(x => x.state !== 'weak')
  const avgGap = weak.length ? weak.reduce((t, x) => t + x.gap, 0) / weak.length : 0
  const share = weak.length && rest.length ? Math.min(0.8, 0.45 + 0.1 * weak.length) * Math.min(1, Math.max(0.3, avgGap / 0.15)) : weak.length ? 1 : 0
  const wt = weak.reduce((t, x) => t + x.r, 0), rt = rest.reduce((t, x) => t + x.r, 0)
  return info.map(x => ({ c: x.c, state: x.state, w: x.state === 'weak' ? share * x.r / wt : (1 - share) * x.r / rt }))
}

/** Sinh các nhóm ký tự theo trọng số (xác suất). */
export function weightedGroups(count: number, weights: AdaptiveWeight[], len = 5, rnd: () => number = Math.random): string[] {
  const tot = weights.reduce((t, x) => t + x.w, 0)
  const draw = (): string => { let r = rnd() * tot; for (const x of weights) { r -= x.w; if (r <= 0) return x.c } return weights[weights.length - 1]!.c }
  const out: string[] = []
  for (let i = 0; i < count; i++) { let g = ''; for (let k = 0; k < len; k++) g += draw(); out.push(g) }
  return out
}
