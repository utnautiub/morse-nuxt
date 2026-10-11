import type { CharGroup } from '../../types'
import { LETTERS } from './code'

const R = (label: string, s: string) => ({ label, chars: s.split(' ') })

/** Các cách chia nhóm ký tự để học dễ nhớ. */
export const GROUPS: CharGroup[] = [
  { id: 'len', title: 'Theo độ dài', desc: 'Sắp theo số tín hiệu (chấm/vạch) trong mỗi ký tự, từ ngắn đến dài. Học từ trên xuống: càng ngắn càng dễ nhận.',
    rows: [R('1 tín hiệu', 'E T'), R('2 tín hiệu', 'I A N M'), R('3 tín hiệu', 'S U R W D K G O'), R('4 tín hiệu', 'H V F L P J B X C Y Z Q'), R('5 tín hiệu (chữ số)', '1 2 3 4 5 6 7 8 9 0')] },
  { id: 'pure', title: 'Toàn chấm / toàn vạch', desc: 'Nhóm dễ nhất để bắt đầu: chỉ cần đếm số chấm hoặc số vạch.',
    rows: [R('Toàn chấm (1–5 chấm)', 'E I S H 5'), R('Toàn vạch (1–5 vạch)', 'T M O 0')] },
  { id: 'invert', title: 'Cặp đảo dấu', pair: true, desc: 'Mỗi cặp là mã của nhau khi đổi chấm thành vạch và ngược lại. Học một ký tự là biết luôn ký tự kia.',
    rows: [R('', 'E T'), R('', 'I M'), R('', 'S O'), R('', 'A N'), R('', 'U G'), R('', 'W D'), R('', 'R K'), R('', 'F Q'), R('', 'P X'), R('', 'L Y'), R('', 'B J'), R('Chưa có cặp, học riêng', 'C H V Z')] },
  { id: 'confuse', title: 'Dễ nhầm', desc: 'Những ký tự có mã gần giống nhau, hay bị nghe lẫn. Luyện theo từng hàng để tai phân biệt được.',
    rows: [R('Toàn chấm: 3, 4, 5 chấm', 'S H 5'), R('Hai, ba, bốn chấm rồi một vạch', 'U V 4'), R('Một vạch rồi hai, ba, bốn chấm', 'D B 6'), R('Bắt đầu bằng hai vạch', 'G Z 7 Q'), R('Cùng mở đầu vạch–chấm–vạch', 'K C Y'), R('Đều có đúng một vạch', 'R L F'), R('Cùng mở đầu chấm–vạch–vạch', 'W P J')] },
  { id: 'digits', title: 'Chữ số', desc: 'Chữ số có quy luật: 1 đến 5 mở đầu bằng 1–5 chấm rồi toàn vạch; 6 đến 0 mở đầu bằng 1–5 vạch rồi toàn chấm.',
    rows: [R('1 → 5: số chấm đầu tăng dần', '1 2 3 4 5'), R('6 → 0: số vạch đầu tăng dần', '6 7 8 9 0')] },
  { id: 'abbrev', title: 'Số tắt', abbrev: true, desc: 'Cách rút gọn chữ số để phát nhanh hơn, dùng trong bài thi bản điện số.',
    rows: [R('Số tắt', '1 2 3 4 5 6 7 8 9 0')] },
  { id: 'punct', title: 'Dấu câu', desc: 'Các dấu thường gặp trong bản điện.', rows: [R('Dấu', '. , ? / = + ( ) @')] },
  { id: 'az', title: 'Bảng chữ cái', desc: 'Toàn bộ 26 chữ cái theo thứ tự A–Z.', rows: [R('', LETTERS.join(' '))] },
]
export const groupChars = (g: CharGroup): string[] => [...new Set(g.rows.flatMap(r => r.chars))]
export const groupById = (id: string): CharGroup | undefined => GROUPS.find(g => g.id === id)
