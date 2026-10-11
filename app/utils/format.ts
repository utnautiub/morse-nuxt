/** Giây → "mm:ss". */
export const fmtTime = (s: number): string => {
  s = Math.max(0, Math.round(s))
  const m = Math.floor(s / 60), r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}
export const pct = (x: number): number => Math.round(x * 100)
