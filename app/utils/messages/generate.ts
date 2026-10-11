import { DIGITS, LETTERS } from '../morse/code'
import { randomGroups } from '../morse/random'

const PHRASES = ['THU BAO CHI NHANH', 'DE NGHI XAC NHAN', 'DA NHAN DUOC TIN', 'TIEP TUC LIEN LAC', 'CHUYEN DEN DON VI BAN', 'BAO CAO TINH HINH',
  'CHO LENH TIEP THEO', 'DUNG LIEN LAC TAM THOI', 'MOI VIEC DA SAN SANG', 'XIN CHI THI', 'DOI HINH HANH QUAN DUNG GIO', 'KIEM TRA LAI TAN SO',
  'TAT CA AN TOAN', 'CHUYEN SANG PHUONG AN HAI', 'YEU CAU TANG CUONG LUC LUONG', 'TRUC BAN BAO CAO MOI GIO', 'THOI TIET XAU HOAN LAI', 'GUI LAI BAN DIEN SO BA']
const PLACES = ['HA NOI THANG LONG', 'DA NANG HAI CHAU', 'HUE PHU XUAN', 'HAI PHONG NGO QUYEN', 'CAN THO NINH KIEU', 'NHA TRANG KHANH HOA', 'VUNG TAU BA RIA',
  'LANG SON TAM THANH', 'VINH NGHE AN', 'PLEIKU GIA LAI', 'QUY NHON BINH DINH', 'THAI NGUYEN SONG CONG', 'BIEN HOA DONG NAI', 'CAO BANG HOA AN']
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]!
const pad = (n: number, l = 2) => String(n).padStart(l, '0')
const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))

function stamp(): string {
  const d = new Date(Date.now() + ri(-20, 20) * 864e5)
  const lines = [
    () => `TR${ri(1, 99)} ${pad(ri(0, 23))}${pad(ri(0, 59))} ${pad(d.getDate())} ${MON[d.getMonth()]} ${d.getFullYear()}`,
    () => `NR ${pad(ri(1, 999), 3)} ${pad(ri(0, 23))}${pad(ri(0, 59))}Z ${pad(d.getDate())}${MON[d.getMonth()]}`,
    () => `QTH ${pick(['HN', 'DN', 'HP', 'CT', 'NT'])}${ri(1, 99)} QRK ${ri(1, 5)} QSA ${ri(1, 5)}`,
  ]
  return pick(lines)()
}

/** Tạo nội dung bản điện (các token cách nhau dấu cách). */
export function generate(kind: string, count: number, opts: { alphabet?: string[] } = {}): string {
  switch (kind) {
    case 'digits': return randomGroups(count, DIGITS).join(' ')
    case 'mixed5': case 'military': return randomGroups(count, [...LETTERS, ...DIGITS]).join(' ')
    case 'num3': return randomGroups(count, DIGITS, 3).join(' ')
    case 'plain': return Array.from({ length: count }, () => pick(PHRASES)).join(' ')
    case 'address': return Array.from({ length: count }, () => pick(PLACES)).join(' ')
    case 'stamp': return Array.from({ length: count }, stamp).join(' ')
    default: return randomGroups(count, opts.alphabet || LETTERS).join(' ')
  }
}

/** Khung bản điện theo quy ước: mở đầu "=", kết thúc "+". */
export function frame(body: string, o: { header?: boolean; nr?: string; kind?: string }): string {
  if (!o.header) return body
  const t = ['letters', 'mixed5', 'military'].includes(o.kind || '') ? 'ENG' : ['digits', 'num3'].includes(o.kind || '') ? 'FIG' : 'TXT'
  return `= MSG ${t} NR ${o.nr} = ${body} +`
}
/** Số token của phần đầu điện "= MSG ENG NR n =". */
export const FRAME_TOKENS = 6
export const newNr = (): string => String(ri(10000, 99999))
