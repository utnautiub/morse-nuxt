import { patternOf } from './code'

/**
 * Khoảng im lặng giữa hai ký tự Morse, dùng cùng quy ước timing với bộ phát.
 * Khoảng này là 3 đơn vị; tốc độ của Morse Trainer quyết định độ dài một đơn vị.
 */
export function characterCadenceSeconds(_character: string, cpm: number, _abbrev = false): number {
  const speed = Math.max(1, Number(cpm) || 1)
  return 3 * (4.95 / speed)
}
