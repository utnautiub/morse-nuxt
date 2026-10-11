export type TrainVariant = 'speed' | 'farnsworth' | 'koch' | 'adaptive'
export const TRAIN_VARIANTS: TrainVariant[] = ['speed', 'farnsworth', 'koch', 'adaptive']

export const TRAIN_TITLES: Record<TrainVariant, { title: string; desc: string }> = {
  speed: { title: 'Luyện thu theo tốc độ', desc: 'Tăng dần tốc độ phát từ thấp lên cao, từ 5 đến 50 nhóm/phút (25–250 ký tự/phút).' },
  farnsworth: { title: 'Luyện thu theo phương pháp Farnsworth', desc: 'Ký tự phát ở tốc độ chuẩn, nhưng thời gian nghỉ giữa các ký tự và nhóm được kéo giãn để bạn kịp nhận biết.' },
  koch: { title: 'Luyện thu theo phương pháp Koch', desc: 'Bắt đầu bằng 2 ký tự K, M. Đạt trên 90% thì thêm một ký tự mới, cho đến khi học hết bảng chữ và số.' },
  adaptive: { title: 'Luyện thông minh', desc: 'Hệ thống phát hiện ký tự bạn hay sai và tạo bản điện tập trung vào chúng; khi đã đạt 90% thì giảm dần.' },
}
