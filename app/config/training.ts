export type TrainVariant = 'speed' | 'farnsworth' | 'koch' | 'adaptive'
export const TRAIN_VARIANTS: TrainVariant[] = ['speed', 'farnsworth', 'koch', 'adaptive']

export const TRAIN_TITLES: Record<TrainVariant, { title: string; desc: string }> = {
  speed: { title: 'Luyện thu theo tốc độ', desc: 'Tăng dần tốc độ phát từ thấp lên cao, từ 15 đến 250 chữ/phút (3–50 nhóm/phút).' },
  farnsworth: { title: 'Luyện thu theo phương pháp Farnsworth', desc: 'Ký tự phát ở tốc độ chuẩn, nhưng thời gian nghỉ giữa các ký tự và nhóm được kéo giãn để bạn kịp nhận biết.' },
  koch: { title: 'Luyện thu theo phương pháp Koch', desc: 'Bắt đầu bằng 2 ký tự K, M. Đạt trên 90% thì thêm một ký tự mới, cho đến khi học hết bảng chữ và số.' },
  adaptive: { title: 'Luyện thông minh', desc: 'Hệ thống phát hiện ký tự bạn hay sai và tạo bản điện tập trung vào chúng; khi đã đạt 90% thì giảm dần.' },
}

/**
 * Hằng số nhịp đã hiệu chuẩn theo phần mềm cũ (đơn vị = 1 tích). Chạy `npx tsx scripts/calibrate-morse.ts <mp3 gốc> --text "= … +"`
 * trên tệp xuất từ bản gốc để kiểm tra lại hai số này; sửa tại đây là đủ, mọi trang luyện/thi dùng chung.
 * groupSpaceUnits 11.9: khớp mốc 11:11 của bản 30 nhóm ở 15 chữ/phút (xem tests/unit/morse.test.ts).
 * frameGapUnits 7: nghỉ ngay sau "=" và ngay trước "+"; chưa có số đo từ bản gốc nên giữ chuẩn 7.
 */
export const TIMING_CALIBRATION = { groupSpaceUnits: 11.9, frameGapUnits: 7 } as const
