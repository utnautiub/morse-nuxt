export const MODE_LABEL: Record<string, string> = {
  speed: 'Theo tốc độ', farnsworth: 'Farnsworth', koch: 'Koch', adaptive: 'Luyện thông minh', practice: 'Bài tập', quiz: 'Luyện nghe ký tự',
  'exam-self': 'Tự kiểm tra', 'exam-basic': 'Thi cơ bản', 'exam-advanced': 'Thi nâng cao', 'exam-assigned': 'Bài thi được giao',
}
export const modeLabel = (m: string): string => MODE_LABEL[m] || m
