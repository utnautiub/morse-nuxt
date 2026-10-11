import type { Component } from 'vue'
import { AudioLines, Award, ChartLine, ClipboardCheck, FileCheck, GraduationCap, Gauge, PencilLine, Sparkles, Timer } from 'lucide-vue-next'

export interface Feature { to: string; icon: Component; title: string; desc: string }

/** Các thẻ chức năng ở trang chủ. */
export const FEATURES: Feature[] = [
  { to: '/learn', icon: AudioLines, title: 'Học ký hiệu Morse', desc: 'Nghe và xem từng ký tự, bảng mã chia nhóm dễ nhớ, luyện nghe và theo dõi ký tự hay sai.' },
  { to: '/train/speed', icon: Gauge, title: 'Luyện theo tốc độ', desc: 'Tăng dần từ 5 đến 50 nhóm/phút, hoặc để tốc độ tự tăng trong một bản điện.' },
  { to: '/train/farnsworth', icon: Timer, title: 'Phương pháp Farnsworth', desc: 'Ký tự phát ở tốc độ chuẩn, khoảng nghỉ giãn tới 30 lần rồi thu hẹp dần.' },
  { to: '/train/koch', icon: GraduationCap, title: 'Phương pháp Koch', desc: 'Học từng ký tự một theo thứ tự K M R S U A…, đạt trên 90% thì thêm ký tự mới.' },
  { to: '/train/adaptive', icon: Sparkles, title: 'Luyện thông minh', desc: 'Tự phát hiện ký tự bạn hay sai và tạo bản điện tập trung vào chúng.' },
  { to: '/practice', icon: PencilLine, title: 'Bài tập thu bản điện', desc: 'Thu bản điện ngẫu nhiên, gõ lại và nhận điểm từng nhóm.' },
  { to: '/exam/self', icon: ClipboardCheck, title: 'Tự kiểm tra', desc: 'Quy trình 5 bước như thi thật, có xem đáp án và nghe đọc lại để soát lỗi.' },
  { to: '/exam/basic', icon: FileCheck, title: 'Thi cơ bản', desc: 'Chọn tốc độ phù hợp, không hiện đáp án.' },
  { to: '/exam/advanced', icon: Award, title: 'Thi nâng cao', desc: 'Từ 60 ký tự/phút trở lên, nhiễu thực chiến ngẫu nhiên.' },
  { to: '/progress', icon: ChartLine, title: 'Tiến bộ', desc: 'Lịch sử, biểu đồ 7/30 ngày, ký tự yếu, mục tiêu và chuỗi ngày luyện.' },
]
