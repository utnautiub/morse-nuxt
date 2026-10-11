import type { ProfileId } from '~/types'

export type ExamMode = 'self' | 'basic' | 'advanced'
export const EXAM_MODES: ExamMode[] = ['self', 'basic', 'advanced']

export interface ExamModeConfig {
  title: string; sheet: string; desc: string
  official: boolean            // thi chính thức: có đăng nhập, không phát lại, không xem đáp án
  minGpm: number               // tốc độ tối thiểu (nhóm/phút)
  chips: number[]              // các mức tốc độ gợi ý
  profile?: ProfileId          // hoàn cảnh nhiễu cố định cho bài thi chính thức
}
export const EXAM_CONFIG: Record<ExamMode, ExamModeConfig> = {
  self: { title: 'Tự kiểm tra thu bản điện', sheet: 'TỰ KIỂM TRA MORSE', desc: 'Làm bài theo đúng quy trình thi, chọn tốc độ tùy ý, sau đó xem đáp án và nghe đọc lại để tự soát.', official: false, minGpm: 5, chips: [8, 15, 20] },
  basic: { title: 'Thi, kiểm tra Morse cơ bản', sheet: 'THI MORSE CƠ BẢN', desc: 'Tốc độ chỉnh được từ 25 ký tự/phút trở lên, không hiển thị đáp án sau khi nộp.', official: true, minGpm: 5, chips: [5, 8, 15], profile: 'clean' },
  advanced: { title: 'Thi, kiểm tra Morse nâng cao', sheet: 'THI MORSE NÂNG CAO', desc: 'Tốc độ từ 60 ký tự/phút trở lên, nhiễu thực chiến ngẫu nhiên, không hiển thị đáp án sau khi nộp.', official: true, minGpm: 12, chips: [12, 15, 20], profile: 'mixed' },
}
export const EXAM_COUNTS = [10, 20, 30, 50]
/** Thời gian nhập số liệu (giây): 36 giây mỗi nhóm, tối thiểu 5 phút (50 nhóm = 30 phút như phần mềm gốc). */
export const limitFor = (groups: number): number => Math.max(300, groups * 36)

export interface ExamStep { key: 'sampL' | 'letters' | 'sampD' | 'digits' | 'enter'; short: string; title: string; text: string }
export const EXAM_STEPS: ExamStep[] = [
  { key: 'sampL', short: 'Chữ mẫu', title: 'Bước 1 · Thu bản điện chữ mẫu', text: 'Thu 02 bản điện chữ mẫu để làm quen với tốc độ và giọng phát. Phần này không tính điểm.' },
  { key: 'letters', short: 'Chữ', title: 'Bước 2 · Thu bản điện chữ chính thức', text: 'Thu bản điện chữ có đầu điện (mở đầu “=”, kết thúc “+”), gồm các nhóm 5 chữ cái. Ghi ra giấy trong khi nghe. Bản điện chỉ phát một lần.' },
  { key: 'sampD', short: 'Số mẫu', title: 'Bước 3 · Thu bản điện số mẫu', text: 'Thu 02 bản điện số mẫu, số được phát ở dạng số tắt. Phần này không tính điểm.' },
  { key: 'digits', short: 'Số', title: 'Bước 4 · Thu bản điện số chính thức', text: 'Thu bản điện số có đầu điện, gồm các nhóm 5 chữ số (số tắt). Ghi ra giấy trong khi nghe. Bản điện chỉ phát một lần.' },
  { key: 'enter', short: 'Nhập', title: 'Bước 5 · Nhập số liệu', text: 'Nhập lại các nhóm đã thu vào bảng, rồi nộp bài trong thời gian quy định.' },
]
