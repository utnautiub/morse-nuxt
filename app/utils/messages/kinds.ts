import type { MessageKind } from '../../types'

export const KINDS: MessageKind[] = [
  { id: 'letters', label: 'Bản điện chữ (nhóm 5 chữ cái)', unit: 'nhóm', max: 200, def: 20 },
  { id: 'digits', label: 'Bản điện số (nhóm 5 chữ số)', unit: 'nhóm', max: 200, def: 20 },
  { id: 'mixed5', label: 'Chữ và số trộn (nhóm 5 ký tự)', unit: 'nhóm', max: 200, def: 20 },
  { id: 'military', label: 'Bản điện quân sự (nhóm 5 ký tự, có đầu điện)', unit: 'nhóm', max: 20, def: 10, header: true },
  { id: 'plain', label: 'Văn bản thường (câu ngắn)', unit: 'câu', max: 12, def: 3 },
  { id: 'num3', label: 'Dãy số (nhóm 3 chữ số)', unit: 'nhóm', max: 60, def: 12 },
  { id: 'address', label: 'Địa chỉ', unit: 'địa chỉ', max: 12, def: 3 },
  { id: 'stamp', label: 'Hỗn hợp thực tế (số hiệu, giờ, ngày)', unit: 'dòng', max: 12, def: 3 },
]
export const kindOf = (id: string): MessageKind => KINDS.find(k => k.id === id) || KINDS[0]!
/** Loại bản điện chia theo nhóm 5 ký tự (có đếm nhóm ở lề). */
export const GROUP_KINDS = ['letters', 'digits', 'mixed5', 'military']
/** Loại bản điện chỉ gồm chữ số (hỗ trợ "số tắt"). */
export const DIGIT_KINDS = ['digits', 'num3']
