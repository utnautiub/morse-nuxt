export const MODE_LABEL: Record<string, string> = {
  speed: 'Theo tốc độ', farnsworth: 'Farnsworth', koch: 'Koch', adaptive: 'Luyện thông minh', practice: 'Bài tập', quiz: 'Luyện nghe ký tự',
  'exam-self': 'Thi chuẩn như bản gốc', write: 'Luyện thu viết chữ (Beta)', 'exam-basic': 'Thi cơ bản', 'exam-advanced': 'Thi nâng cao', 'reflex-fixed': 'Phản xạ · tốc độ cố định', 'reflex-adaptive': 'Phản xạ · tốc độ thích ứng',
}
export const modeLabel = (m: string): string => MODE_LABEL[m] || m
