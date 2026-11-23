/**
 * AI ở mọi trang: mô tả ngắn từng trang (để trợ lý hiểu người học đang ở đâu) và câu hỏi gợi ý hiện trong khung trợ lý.
 * Không chứa dữ liệu cá nhân; dữ liệu đang hiển thị trên trang được thêm riêng qua useAiPageContext (cần đồng ý chia sẻ AI).
 */
export interface AiPageHint {
  title: string
  purpose: string
  suggestions: string[]
}

const PAGES: Record<string, AiPageHint> = {
  '/': {
    title: 'Giới thiệu',
    purpose: 'Trang giới thiệu tổng quan ứng dụng và lối vào các phần học, luyện, thi.',
    suggestions: ['Mình mới bắt đầu, nên học phần nào trước?', 'Ứng dụng này có những cách luyện nào?', 'Lập giúp mình lộ trình 2 tuần học Morse'],
  },
  '/code': {
    title: 'Bảng mã Morse',
    purpose: 'Tra cứu bảng mã chữ cái, chữ số, dấu câu; nhấn ô để nghe tín hiệu.',
    suggestions: ['Mẹo nhớ nhanh bảng chữ cái Morse?', 'Những cặp ký tự nào dễ nhầm nhất?', 'Số tắt là gì, khi nào dùng?'],
  },
  '/learn': {
    title: 'Học ký hiệu',
    purpose: 'Học từng ký tự bằng nghe, trắc nghiệm và ôn ký tự yếu.',
    suggestions: ['Nên học bao nhiêu ký tự mỗi ngày?', 'Làm sao nghe ra nhịp thay vì đếm chấm gạch?', 'Mình hay quên ký tự nào, ôn thế nào?'],
  },
  '/reflex': {
    title: 'Trò chơi phản xạ',
    purpose: 'Nghe một ký tự và bấm phím tương ứng càng nhanh càng tốt; đo độ đúng và thời gian phản xạ.',
    suggestions: ['Phản xạ bao nhiêu ms là tốt?', 'Làm sao để nhận ra ký tự nhanh hơn?', 'Nên bật chế độ thích ứng khi nào?'],
  },
  '/send': {
    title: 'Luyện phát (phím Space)',
    purpose: 'Phát tín hiệu bằng phím Space; ứng dụng chấm nhịp tích/tà, khoảng nghỉ và độ đều.',
    suggestions: ['Tỉ lệ tà/tích chuẩn là bao nhiêu?', 'Mình phát hay bị dính chữ, sửa thế nào?', 'Cách giữ nhịp đều khi phát nhanh?'],
  },
  '/write': {
    title: 'Luyện thu viết chữ (Beta)',
    purpose: 'Nghe bản điện và viết tay từng ký tự vào ô vẽ; chấm bằng AI đọc chữ viết hoặc tự đánh dấu.',
    suggestions: ['Viết tay khi thu có lợi gì so với gõ?', 'Cách viết số và chữ cho rõ khi thu nhanh?', 'Làm sao để AI đọc chữ viết chính xác hơn?'],
  },
  '/audio': {
    title: 'Chấm tệp âm thanh',
    purpose: 'Tải tệp ghi âm tín hiệu Morse để tách tín hiệu, giải mã và chấm nhịp phát.',
    suggestions: ['Nên ghi âm thế nào để chấm chính xác?', 'Vì sao giải mã bị sai ký tự?', 'Độ dung sai nên đặt bao nhiêu?'],
  },
  '/exam': {
    title: 'Thi kiểm tra',
    purpose: 'Chọn hình thức thi: cơ bản, nâng cao hoặc thi chuẩn bản điện.',
    suggestions: ['Nên thi cơ bản hay nâng cao?', 'Chuẩn bị gì trước khi thi?', 'Thi chuẩn được chấm như thế nào?'],
  },
  '/exam/basic': {
    title: 'Thi cơ bản',
    purpose: 'Bài thi hai đợt (chữ cái rồi chữ số), tốc độ 15–45 chữ/phút.',
    suggestions: ['Cách thi được điểm cao?', 'Nên chọn tốc độ thi bao nhiêu?'],
  },
  '/exam/advanced': {
    title: 'Thi nâng cao',
    purpose: 'Bài thi hai đợt tốc độ cao 45–250 chữ/phút.',
    suggestions: ['Luyện gì để thi được tốc độ cao?', 'Khi tốc độ tăng thì nên nghe thế nào?'],
  },
  '/exam/standard': {
    title: 'Thi chuẩn',
    purpose: 'Thi như bản gốc: 50 nhóm, có đầu điện, phiếu nhập 30 phút, chấm theo nhóm.',
    suggestions: ['Đầu điện gồm những gì?', 'Chấm theo nhóm khác chấm theo ký tự thế nào?'],
  },
  '/exam/stats': {
    title: 'Thống kê thi',
    purpose: 'Lịch sử và thống kê các bài thi đã làm.',
    suggestions: ['Nhận xét kết quả thi gần đây của mình', 'Mình nên luyện gì để tăng điểm thi?'],
  },
  '/train/*': {
    title: 'Luyện thu bản điện',
    purpose: 'Nghe bản điện (theo tốc độ, Farnsworth, Koch hoặc luyện thông minh) rồi gõ/viết lại, chấm theo ký tự.',
    suggestions: ['Phương pháp Koch và Farnsworth khác nhau thế nào?', 'Bao giờ thì nên tăng tốc độ?', 'Thu nước chảy là gì, có nên bật không?'],
  },
  '/plans': {
    title: 'Bài luyện của tôi',
    purpose: 'Danh sách bài luyện và kế hoạch luyện tập người học tự tạo.',
    suggestions: ['Gợi ý một kế hoạch luyện 20 phút mỗi ngày', 'Nên chia bài luyện thế nào trong tuần?'],
  },
  '/coach': {
    title: 'Huấn luyện viên AI',
    purpose: 'Phân tích tiến độ và đề xuất bài luyện cá nhân bằng AI.',
    suggestions: ['Phân tích điểm yếu hiện tại của mình', 'Tuần này mình nên tập trung vào gì?'],
  },
  '/progress': {
    title: 'Tiến bộ',
    purpose: 'Biểu đồ độ chính xác, ký tự yếu, cặp hay nhầm, mục tiêu và hiệu quả luyện tập.',
    suggestions: ['Đọc giúp mình biểu đồ tiến bộ', 'Ký tự yếu của mình nên ôn thế nào?', 'Mình đang tiến bộ nhanh hay chậm?'],
  },
  '/settings': {
    title: 'Cài đặt',
    purpose: 'Cài đặt âm thanh, tốc độ, giao diện, AI (API key cá nhân, chia sẻ dữ liệu) và đồng bộ.',
    suggestions: ['Lấy API key Gemini cá nhân ở đâu?', 'Tần số âm bao nhiêu thì dễ nghe?', 'Chia sẻ dữ liệu cho AI gồm những gì?'],
  },
  '/help': {
    title: 'Trợ giúp',
    purpose: 'Hướng dẫn sử dụng và câu hỏi thường gặp.',
    suggestions: ['Ứng dụng có dùng offline được không?', 'Dữ liệu của mình lưu ở đâu?'],
  },
  '/admin/*': {
    title: 'Quản trị',
    purpose: 'Trang quản trị kho tri thức RAG.',
    suggestions: ['Nạp tài liệu RAG thế nào cho hiệu quả?', 'Đánh giá chất lượng truy xuất ra sao?'],
  },
}

const FALLBACK: AiPageHint = {
  title: 'Morse Personal',
  purpose: 'Một trang của ứng dụng luyện Morse.',
  suggestions: ['Trang này dùng để làm gì?', 'Mình nên luyện gì tiếp theo?'],
}

export function aiPageHint(path: string): AiPageHint {
  const clean = path.replace(/\/+$/, '') || '/'
  if (PAGES[clean]) return PAGES[clean]
  if (clean.startsWith('/train/')) return PAGES['/train/*']!
  if (clean.startsWith('/admin')) return PAGES['/admin/*']!
  if (clean.startsWith('/exam/')) return PAGES['/exam']!
  return FALLBACK
}
