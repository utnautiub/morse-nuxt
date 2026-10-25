// Bảng mã Morse và các hằng số học.

export const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.', '=': '-...-', '+': '.-.-.', '(': '-.--.', ')': '-.--.-', '@': '.--.-.',
}
/** Số tắt: mỗi chữ số rút gọn còn tối đa 4 phần tử. */
export const ABBREV: Record<string, string> = { 0: '-', 1: '.-', 2: '..-', 3: '...-', 4: '....-', 5: '.', 6: '-....', 7: '-...', 8: '-..', 9: '-.' }
/** Thứ tự học theo phương pháp Koch của giáo trình (40 ký tự). */
export const KOCH: string[] = 'KMRSUAPTLOWI.NJEF0Y,VG5/Q9ZH38B?427C1D6X'.split('')
/** Chuẩn hóa danh sách ký tự tùy chọn cho bài luyện Koch từ query string. */
export function normalizeKochFocusCharacters(value: unknown): string[] {
  const raw = typeof value === 'string' ? value : Array.isArray(value) && typeof value[0] === 'string' ? value[0] : ''
  const requested = [...new Set(raw.toUpperCase().replace(/[^A-Z0-9.,?/=+()@]/g, '').split(''))]
  return requested.filter(character => KOCH.includes(character))
}
export const LETTERS: string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
export const DIGITS: string[] = '0123456789'.split('')
export const PUNCT: string[] = ['.', ',', '?', '/', '=', '+', '(', ')', '@']
export const ALL_CHARS: string[] = [...LETTERS, ...DIGITS, ...PUNCT]

/** Ở tốc độ 75 chữ/phút, thời lượng dấu chấm xấp xỉ 66 ms. Trả về giây. */
export const unitSec = (cpm: number): number => 4950 / cpm / 1000

export function patternOf(ch: string, abbrev = false): string | undefined {
  if (abbrev && /[0-9]/.test(ch)) return ABBREV[ch]
  return MORSE[ch]
}
