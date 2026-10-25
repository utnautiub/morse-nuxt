import type { Settings } from '../types'
import { profileLabel } from './audio/profiles'

/** Mô tả ngắn một bộ cài đặt, theo đơn vị chữ/phút. */
export function summarize(x: Settings): string {
  const gap = x.charSpace > 1 || x.wordSpace > 1 ? ` · giãn cách ×${x.charSpace}/×${x.wordSpace}` : ''
  return `${Math.round(x.gpm * 5)} chữ/phút · ${x.tone} Hz · âm lượng ${x.vol}% · ${profileLabel(x.profile)}${gap}`
}
