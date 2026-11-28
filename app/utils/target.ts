// Chỉ tiêu luyện tập của đơn vị (cán bộ trung đội / đại đội đặt): số phút mỗi ngày, độ chính xác tối thiểu.
import type { Session } from '../types'
import type { UnitTarget } from '../types/account'

const DAY = 864e5
export const startOfDay = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime() }

export interface DayResult { day: number; min: number; acc: number | null; met: boolean }

/** Kết quả một ngày so với chỉ tiêu (`dayStart` là 0 giờ của ngày đó). */
export function evalDay(sessions: Session[], dayStart: number, t: UnitTarget): DayResult {
  const list = sessions.filter(s => s.ts >= dayStart && s.ts < dayStart + DAY)
  const min = Math.round(list.reduce((a, s) => a + (s.sec || 0), 0) / 60)
  const n = list.reduce((a, s) => a + (s.n || 0), 0)
  const acc = n ? list.reduce((a, s) => a + (s.correct || 0), 0) / n : null
  const met = min >= t.min && (!t.acc || (acc != null && acc >= t.acc))
  return { day: dayStart, min, acc, met }
}

/** 7 ngày gần nhất (cũ → mới, ngày cuối là hôm nay). */
export function evalWeek(sessions: Session[], t: UnitTarget, now = Date.now()): DayResult[] {
  const today = startOfDay(now)
  return Array.from({ length: 7 }, (_, i) => evalDay(sessions, today - (6 - i) * DAY, t))
}

export const hasTarget = (t: UnitTarget | null | undefined): t is UnitTarget => !!t && Number(t.min) > 0

export function targetLabel(t: UnitTarget | null | undefined): string {
  if (!hasTarget(t)) return 'Chưa đặt chỉ tiêu'
  return `${t.min} phút/ngày${t.acc ? ` · chính xác ≥ ${Math.round(t.acc * 100)}%` : ''}`
}
