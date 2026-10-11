import type { Settings } from '../types'
import { profileLabel } from './audio/profiles'

/** Mô tả ngắn một bộ cài đặt, ví dụ "15 nhóm/phút (75 ký tự/phút) · 600 Hz · …". */
export function summarize(x: Settings): string {
  const gap = x.charSpace > 1 || x.wordSpace > 1 ? ` · giãn cách ×${x.charSpace}/×${x.wordSpace}` : ''
  return `${x.gpm} nhóm/phút (${x.gpm * 5} ký tự/phút) · ${x.tone} Hz · âm lượng ${x.vol}% · ${profileLabel(x.profile)}${gap}`
}
