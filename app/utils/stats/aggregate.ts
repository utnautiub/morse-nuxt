// Thống kê thuần (không phụ thuộc giao diện) tính từ danh sách session đã sắp xếp MỚI → CŨ.
import type { CharTable, DayStat, Session, StreakInfo } from '../../types'

export const DAY = 864e5
export const dayKey = (ts: number): string => {
  const d = new Date(ts)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

/** Độ chính xác từng ký tự, ưu tiên các bài gần đây (mỗi bài cũ hơn nhẹ đi 12%). */
export function charTable(sessions: Session[], { days = 45, decay = 0.88 } = {}): CharTable {
  const since = Date.now() - days * DAY
  const t: CharTable = {}
  let w = 1
  for (const s of sessions) {
    if (s.ts < since) break
    for (const [c, [n, ok]] of Object.entries(s.per || {})) {
      const e = (t[c] ||= { n: 0, ok: 0, raw: 0, rawOk: 0, acc: 0 })
      e.n += n * w; e.ok += ok * w; e.raw += n; e.rawOk += ok
    }
    w *= decay
  }
  for (const e of Object.values(t)) e.acc = e.n ? e.ok / e.n : 0
  return t
}

export const weakChars = (table: CharTable, { minN = 3, below = 0.9, limit = 8 } = {}): string[] =>
  Object.entries(table).filter(([, e]) => e.raw >= minN && e.acc < below).sort((a, b) => a[1].acc - b[1].acc).slice(0, limit).map(([c]) => c)

/** Ký tự đã sai hoặc có dữ liệu đáng chú ý, gồm cả mẫu nhỏ để người học kiểm tra lại.
 * Các ký tự đủ mẫu được ưu tiên trước; ký tự mới thử ít lần vẫn được đưa vào bài ôn nhưng phải được ghi rõ là chưa đủ mẫu. */
export function weakFocusChars(table: CharTable, { below = 0.9, limit = 8 }: { below?: number; limit?: number } = {}): string[] {
  return Object.entries(table)
    .filter(([, entry]) => entry.raw > 0 && entry.acc < below)
    .sort((a, b) => Number(b[1].raw >= 2) - Number(a[1].raw >= 2) || a[1].acc - b[1].acc || b[1].raw - a[1].raw)
    .slice(0, limit)
    .map(([character]) => character)
}

/** Các cặp hay nhầm nhất, dạng ["H→S", số lần]. */
export function confusions(sessions: Session[], days = 45): [string, number][] {
  const since = Date.now() - days * DAY
  const m: Record<string, number> = {}
  for (const s of sessions) {
    if (s.ts < since) break
    for (const [c, o] of Object.entries(s.conf || {})) for (const [g, k] of Object.entries(o)) { const key = c + '→' + g; m[key] = (m[key] || 0) + k }
  }
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6)
}

/** Tổng hợp theo ngày cho biểu đồ (days ngày gần nhất, ngày không luyện có acc = null). */
export function dailySeries(sessions: Session[], days: number): DayStat[] {
  const end = new Date(); end.setHours(0, 0, 0, 0)
  const by: Record<string, Session[]> = {}
  sessions.forEach(s => { (by[dayKey(s.ts)] ||= []).push(s) })
  const out: DayStat[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end.getTime() - i * DAY), key = dayKey(d.getTime()), list = by[key] || []
    const n = list.reduce((t, s) => t + s.n, 0), cor = list.reduce((t, s) => t + (s.acc || 0) * s.n, 0)
    const cp = list.filter(s => s.cpm)
    out.push({
      key, d, n, count: list.length, acc: n ? cor / n : null,
      cpm: cp.length ? cp.reduce((t, s) => t + (s.cpm as number), 0) / cp.length : null,
      cpmMax: cp.length ? Math.max(...cp.map(s => s.cpm as number)) : null,
      min: list.reduce((t, s) => t + (s.sec || 0), 0) / 60,
    })
  }
  return out
}

/** Chuỗi ngày luyện liên tiếp (hôm nay chưa luyện vẫn giữ chuỗi của hôm qua) và chuỗi dài nhất. */
export function streakInfo(sessions: Session[]): StreakInfo {
  const days = new Set(sessions.map(s => dayKey(s.ts)))
  let cur = 0
  const t = new Date(); t.setHours(0, 0, 0, 0)
  let d = new Date(t)
  if (!days.has(dayKey(d.getTime()))) d = new Date(d.getTime() - DAY)
  while (days.has(dayKey(d.getTime()))) { cur++; d = new Date(d.getTime() - DAY) }
  const sorted = [...days].sort()
  let best = 0, run = 0, prev: number | null = null
  for (const k of sorted) {
    const ts = new Date(k + 'T00:00:00').getTime()
    run = prev !== null && Math.round((ts - prev) / DAY) === 1 ? run + 1 : 1
    best = Math.max(best, run); prev = ts
  }
  return {
    current: cur, best, today: days.has(dayKey(Date.now())),
    totalMin: sessions.reduce((t2, s) => t2 + (s.sec || 0), 0) / 60,
    week: dailySeries(sessions, 7).map(x => x.count > 0),
  }
}
