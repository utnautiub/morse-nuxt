export interface GuideLink {
  label: string
  path: string
}

export interface PageGuideStep {
  target: string
  title: string
  description: string
  links?: GuideLink[]
}

export interface PageGuideScript {
  title: string
  steps: PageGuideStep[]
}

/** Tour tổng quan ở trang Giới thiệu. Mỗi bước có thể chuyển sang tour chi tiết của trang tương ứng. */
export const OVERVIEW_GUIDE: PageGuideScript = {
  title: 'Tham quan Morse Personal',
  steps: [
    {
      target: 'home-hero',
      title: 'Chào mừng đến Morse Personal',
      description: 'Đây là trang giới thiệu nhanh. Ứng dụng giúp bạn tra cứu bảng mã, luyện nghe/phát tín hiệu, rèn phản xạ và theo dõi tiến bộ. Mở hướng dẫn chi tiết tại bất kỳ trang nào bằng nút Hướng dẫn ở góc màn hình.',
    },
    {
      target: 'home-learn',
      title: 'Bảng mã và học ký hiệu',
      description: 'Bảng mã dùng để tra cứu, lọc ký tự và nghe mẫu. Học ký hiệu giúp bạn luyện nghe, nhận diện và ôn lại những ký tự còn yếu.',
      links: [{ label: 'Bảng mã Morse', path: '/code' }, { label: 'Học ký hiệu', path: '/learn' }],
    },
    {
      target: 'home-reflex',
      title: 'Rèn phản xạ và thi kiểm tra',
      description: 'Trò chơi phản xạ phát tín hiệu để bạn nhận diện nhanh. Khu vực thi kiểm tra có cấp độ cơ bản và nâng cao, kết quả được lưu trên thiết bị.',
      links: [{ label: 'Trò chơi phản xạ', path: '/reflex' }, { label: 'Thi kiểm tra', path: '/exam' }],
    },
    {
      target: 'home-training',
      title: 'Chọn phương pháp luyện',
      description: 'Các phương pháp theo tốc độ, Farnsworth, Koch và luyện thích ứng phục vụ các giai đoạn khác nhau. Bạn cũng có thể tự tạo lộ trình nhiều bước.',
      links: [{ label: 'Luyện theo tốc độ', path: '/train/speed' }, { label: 'Học theo Koch', path: '/train/koch' }, { label: 'Bài luyện của tôi', path: '/plans' }],
    },
    {
      target: 'home-progress',
      title: 'Theo dõi tiến bộ',
      description: 'Xem lịch sử, độ chính xác, tốc độ, ký tự yếu và mục tiêu. Huấn luyện viên giúp phân tích lỗi và gợi ý kế hoạch; bạn có thể dùng các phần cơ bản ngay trên thiết bị.',
      links: [{ label: 'Tiến bộ', path: '/progress' }, { label: 'Huấn luyện viên', path: '/coach' }, { label: 'Thống kê thi', path: '/exam/stats' }],
    },
    {
      target: 'site-navigation',
      title: 'Chatbot, cài đặt và trợ giúp',
      description: 'Thanh điều hướng giúp chuyển nhanh giữa các khu vực. Chatbot hỗ trợ hỏi đáp và luyện tương tác; Cài đặt quản lý âm thanh, giao diện, AI và ngoại tuyến; Trợ giúp giải thích các chức năng.',
      links: [{ label: 'Chatbot', path: '/chat' }, { label: 'Cài đặt', path: '/settings' }, { label: 'Trợ giúp', path: '/help' }],
    },
    {
      target: 'home-hero',
      title: 'Bắt đầu theo nhu cầu của bạn',
      description: 'Bạn đã xem tổng quan. Chọn một đường dẫn bên dưới để học ngay, hoặc mở trang bất kỳ rồi bấm Hướng dẫn để xem kịch bản chi tiết riêng cho trang đó.',
      links: [{ label: 'Bắt đầu học', path: '/learn' }, { label: 'Thử phản xạ', path: '/reflex' }],
    },
  ],
}

const detailGuides: Record<string, PageGuideScript> = {
  '/code': {
    title: 'Hướng dẫn bảng mã Morse',
    steps: [
      { target: 'code-intro', title: 'Tra cứu mã Morse', description: 'Trang này là bảng tham chiếu. Bạn có thể tìm mã bằng chữ cái, chữ số hoặc chuỗi chấm–gạch.' },
      { target: 'code-filters', title: 'Lọc nhóm ký tự', description: 'Chọn Tất cả, Chữ cái, Chữ số hoặc Dấu câu để thu hẹp bảng tra cứu.' },
      { target: 'code-search', title: 'Tìm ký tự hoặc mã', description: 'Nhập ký tự, chữ số hoặc dạng mã như .- để lọc kết quả nhanh.' },
      { target: 'code-grid', title: 'Bấm vào ô để nghe', description: 'Mỗi ô hiển thị ký tự cùng mã tương ứng. Nhấn vào ô để nghe tín hiệu; có thể dùng phần điều khiển để phát cả danh sách.' },
      { target: 'code-audio', title: 'Tinh chỉnh âm thanh', description: 'Cài đặt tốc độ và âm thanh ở đây dùng chung với các bài luyện khác.', links: [{ label: 'Học ký hiệu', path: '/learn' }, { label: 'Luyện phản xạ', path: '/reflex' }] },
    ],
  },
  '/learn': {
    title: 'Hướng dẫn học ký hiệu',
    steps: [
      { target: 'learn-intro', title: 'Làm quen khu vực học', description: 'Bắt đầu chậm, nghe cả nhịp của ký tự thay vì chỉ đếm chấm và gạch.' },
      { target: 'learn-tabs', title: 'Chọn cách học', description: 'Nghe và xem để làm quen, Luyện nghe để tự nhận diện, Ký tự yếu để ôn lại nội dung dễ nhầm.' },
      { target: 'learn-audio', title: 'Điều chỉnh tốc độ', description: 'Chọn tốc độ và âm lượng phù hợp. Tăng tốc dần sau khi nhận diện chính xác ở nhịp hiện tại.' },
      { target: 'learn-tabs', title: 'Luyện một nhóm nhỏ', description: 'Chọn một nhóm ký tự, luyện vài lượt rồi kiểm tra lại bằng trò chơi phản xạ.', links: [{ label: 'Bảng mã', path: '/code' }, { label: 'Trò chơi phản xạ', path: '/reflex' }] },
    ],
  },
  '/reflex': {
    title: 'Hướng dẫn trò chơi phản xạ',
    steps: [
      { target: 'reflex-intro', title: 'Nghe rồi trả lời', description: 'Mỗi lượt phát tín hiệu Morse; hãy nghe hết tín hiệu và nhận diện ký tự bằng bàn phím.' },
      { target: 'reflex-arena', title: 'Khu vực nhận tín hiệu', description: 'Tập trung vào âm thanh, trả lời ngay khi chắc chắn. Theo dõi độ chính xác và chuỗi đúng sau từng lượt.' },
      { target: 'reflex-start', title: 'Bắt đầu một ván', description: 'Khi sẵn sàng, bấm Bắt đầu phát. Hướng dẫn chỉ làm nổi bật nút; bạn vẫn chủ động bắt đầu bài luyện.' },
      { target: 'reflex-settings', title: 'Chỉnh mức khó', description: 'Chọn tốc độ cố định hoặc thích ứng, nhóm ký tự, thời gian trả lời và tùy chọn gợi ý trước khi bắt đầu ván tiếp theo.' },
      { target: 'reflex-receiver', title: 'Xem bản điện đã thu', description: 'Sau mỗi lượt, ký tự trả lời xuất hiện trong bản điện. Bấm lượt sai để xem mã đúng và lý do dễ nhầm.', links: [{ label: 'Theo dõi tiến bộ', path: '/progress' }] },
    ],
  },
  '/send': {
    title: 'Hướng dẫn luyện phát Morse',
    steps: [
      { target: 'send-intro', title: 'Phát Morse bằng phím Space', description: 'Nhấn ngắn là tích, nhấn dài là tà. Hệ thống đo thời gian nhấn và nhả để đánh giá nhịp phát của bạn.' },
      { target: 'send-setup', title: 'Thiết lập bài phát', description: 'Chọn tốc độ mục tiêu và độ nghiêm ngặt. Nhập văn bản mẫu nếu muốn biết chính xác lỗi dính, rời hay nhầm tích/tà.' },
      { target: 'send-controls', title: 'Bắt đầu và dừng', description: 'Bấm Bắt đầu ghi rồi dùng phím Space. Khi xong, bấm Dừng và chấm điểm.' },
      { target: 'send-key', title: 'Phím phát', description: 'Nhấn giữ Space (hoặc chạm giữ trên điện thoại). Bạn nghe âm báo ngay khi nhấn.' },
      { target: 'send-timeline', title: 'Dạng sóng tín hiệu', description: 'Sóng lên khi nhấn, xuống khi nhả. Sau khi chấm điểm, phần tử bị lỗi được tô đỏ để bạn thấy đúng vị trí.' },
      { target: 'keying-history', title: 'Lịch sử luyện phát', description: 'Bấm Lưu vào lịch sử ở phần kết quả để theo dõi điểm qua các bài. Bạn cũng có thể nhờ AI nhận xét dựa trên bản tóm tắt số liệu.' },
      { target: 'send-result', title: 'Điểm và lỗi', description: 'Xem điểm nhịp, tốc độ ước lượng, tỷ lệ tà/tích và danh sách lỗi. Đổi văn bản mẫu hoặc độ nghiêm ngặt để chấm lại ngay.', links: [{ label: 'Trò chơi phản xạ', path: '/reflex' }, { label: 'Tiến bộ', path: '/progress' }] },
    ],
  },
  '/audio': {
    title: 'Hướng dẫn chấm tệp âm thanh',
    steps: [
      { target: 'audio-intro', title: 'Chấm tín hiệu từ tệp âm thanh', description: 'Tải tệp mp3 hoặc wav chứa tín hiệu Morse. Âm thanh được xử lý ngay trên thiết bị, không tải lên máy chủ.' },
      { target: 'audio-drop', title: 'Chọn tệp', description: 'Bấm hoặc kéo thả tệp vào khung. Hệ thống tự dò tần số âm và tách từng tín hiệu.' },
      { target: 'audio-setup', title: 'Thiết lập', description: 'Nhập tần số âm nếu tự dò sai, nhập văn bản mẫu để phân biệt chắc chắn lỗi dính/rời, và chọn độ nghiêm ngặt.' },
      { target: 'audio-player', title: 'Nghe và tua', description: 'Phát, lùi/tiến 5 giây, chậm lại để nghe kỹ. Vạch đỏ trên thanh tiến trình là vị trí có lỗi; bấm vào đó để nghe ngay.' },
      { target: 'audio-detect', title: 'Chất lượng tín hiệu', description: 'Xem tần số dò được, mức tín hiệu so với nền và các cảnh báo. Tệp nhiễu nặng sẽ cho kết quả kém tin cậy.' },
      { target: 'audio-timeline', title: 'Dạng sóng và nghe lại', description: 'Bấm vào dạng sóng để nghe từ vị trí đó. Nhãn như Dính, Rời, Méo tà nằm đúng chỗ lỗi; chữ đã giải mã nằm ngay dưới sóng; thanh vàng chạy theo âm thanh.' },
      { target: 'audio-decoded', title: 'Nội dung đọc được', description: 'Mỗi chữ là một ô: ô đỏ có lỗi nhịp, ô vàng “?” không có trong bảng mã. Bấm vào một ô để nghe đúng chữ đó.' },
      { target: 'audio-result', title: 'Điểm và lỗi', description: 'Bấm nút ▶ cạnh từng lỗi để nghe lại đúng đoạn bị lỗi. Có thể lưu kết quả vào lịch sử luyện phát.', links: [{ label: 'Luyện phát bằng phím Space', path: '/send' }] },
    ],
  },
  '/exam': {
    title: 'Hướng dẫn khu vực thi',
    steps: [
      { target: 'exam-intro', title: 'Chọn cấp độ thi', description: 'Trang này chọn bài thi, không bắt đầu ngay. Thi cơ bản dành cho người mới; thi nâng cao dùng dải tốc độ nhanh hơn.' },
      { target: 'exam-levels', title: 'Chọn bài cơ bản hoặc nâng cao', description: 'Mỗi bài gồm một đợt chữ cái và một đợt chữ số. Đọc dải tốc độ và mô tả trước khi chọn.' },
      { target: 'exam-history', title: 'Xem kết quả thi', description: 'Sau khi hoàn thành bài thi, số liệu và các cặp ký tự thường nhầm sẽ xuất hiện ở thống kê.', links: [{ label: 'Thống kê thi', path: '/exam/stats' }, { label: 'Tiến bộ', path: '/progress' }] },
    ],
  },
  '/exam/basic': {
    title: 'Hướng dẫn thi cơ bản',
    steps: [
      { target: 'exam-mode-intro', title: 'Chuẩn bị trước khi thi', description: 'Đọc quy tắc: 30 chữ cái rồi 30 chữ số. Đáp án được giữ kín trong khi làm bài.' },
      { target: 'exam-mode-setup', title: 'Chỉnh tốc độ', description: 'Chọn tốc độ trong dải được cho phép. Người mới nên ưu tiên sự chính xác và chỉ tăng tốc khi đã ổn định.' },
      { target: 'exam-mode-start', title: 'Bắt đầu khi đã sẵn sàng', description: 'Bấm Bắt đầu thi để bắt đầu đợt chữ cái. Bạn có thể tạm dừng trong quá trình thi.' },
    ],
  },
  '/exam/advanced': {
    title: 'Hướng dẫn thi nâng cao',
    steps: [
      { target: 'exam-mode-intro', title: 'Thi nâng cao', description: 'Bài thi dùng tốc độ cao hơn, phù hợp khi bạn đã nhận diện ổn định ở tốc độ thấp hơn.' },
      { target: 'exam-mode-setup', title: 'Chỉnh tốc độ và hiệu ứng', description: 'Chọn tốc độ trong dải nâng cao. Có thể tắt hiệu ứng điền ký tự để tập trung vào tín hiệu.' },
      { target: 'exam-mode-start', title: 'Bắt đầu thi', description: 'Bài thi gồm 30 chữ cái rồi 30 chữ số. Kết quả chỉ lưu sau khi hoàn thành cả hai đợt.' },
    ],
  },
  '/exam/stats': {
    title: 'Hướng dẫn thống kê thi',
    steps: [
      { target: 'exam-stats-intro', title: 'Tóm tắt kết quả thi', description: 'Xem số bài, độ chính xác trung bình và kết quả tốt nhất từ các bài thi đã hoàn tất.' },
      { target: 'exam-stats-summary', title: 'Đọc các chỉ số', description: 'So sánh tiến bộ qua nhiều lần thi thay vì dựa vào một kết quả duy nhất.' },
      { target: 'exam-stats-history', title: 'Xem từng bài thi', description: 'Mở một dòng lịch sử để xem kết quả chi tiết và các ký tự cần ôn lại.', links: [{ label: 'Mở tiến bộ tổng hợp', path: '/progress' }] },
    ],
  },
  '/train/*': {
    title: 'Hướng dẫn phương pháp luyện',
    steps: [
      { target: 'training-intro', title: 'Mục tiêu phương pháp', description: 'Mỗi trang luyện có cách tiếp cận riêng. Hãy đọc mô tả để hiểu phương pháp hiện tại phù hợp với mục tiêu nào.' },
      { target: 'training-methods', title: 'Chuyển phương pháp', description: 'Dùng thanh này để chuyển giữa Theo tốc độ, Farnsworth, Koch và Luyện thông minh.' },
      { target: 'training-main', title: 'Thực hành với bản điện', description: 'Thực hiện theo tín hiệu được phát và nhập câu trả lời. Ưu tiên chính xác trước khi tăng tốc.' },
      { target: 'training-params', title: 'Chọn nhóm ký tự và mục tiêu', description: 'Điều chỉnh tham số của phương pháp hiện tại. Khi hệ thống đề xuất nhóm ký tự yếu, hãy luyện riêng rồi kiểm tra lại.' },
      { target: 'training-audio', title: 'Tinh chỉnh âm thanh', description: 'Thiết lập tốc độ, âm lượng và nhiễu mô phỏng phù hợp. Một số tuỳ chọn tùy theo phương pháp đang chọn.', links: [{ label: 'Xem tiến bộ', path: '/progress' }, { label: 'Tạo lộ trình', path: '/plans' }] },
    ],
  },
  '/plans': {
    title: 'Hướng dẫn bài luyện của tôi',
    steps: [
      { target: 'plans-intro', title: 'Lộ trình luyện tập', description: 'Trang này gom các lộ trình tự tạo và kế hoạch bạn đã lưu từ Huấn luyện viên AI.' },
      { target: 'plans-user', title: 'Tạo lộ trình riêng', description: 'Đặt tên, thêm bước, chọn phương pháp, thời lượng, nhóm ký tự và mục tiêu cho từng bước.' },
      { target: 'plans-ai', title: 'Dùng kế hoạch AI', description: 'Kế hoạch AI được lưu dạng chỉ đọc. Bạn có thể bắt đầu từng bước hoặc xóa kế hoạch khỏi thiết bị.', links: [{ label: 'Huấn luyện viên AI', path: '/coach' }] },
    ],
  },
  '/coach': {
    title: 'Hướng dẫn huấn luyện viên',
    steps: [
      { target: 'coach-intro', title: 'Phân tích tiến bộ', description: 'Huấn luyện viên tổng hợp các phiên luyện và nhận diện ký tự yếu trên thiết bị trước khi dùng AI.' },
      { target: 'coach-progress', title: 'Xem dữ liệu phân tích', description: 'Dùng các chỉ số, ký tự yếu và cặp thường nhầm để hiểu phần nào cần luyện thêm.' },
      { target: 'coach-explain', title: 'Yêu cầu giải thích lỗi', description: 'Đặt câu hỏi cụ thể về một cặp ký tự hoặc một kết quả. Nếu không dùng AI trực tuyến, bạn vẫn có giải thích cơ bản tại thiết bị.' },
      { target: 'coach-plan', title: 'Tạo kế hoạch cá nhân', description: 'Yêu cầu gợi ý lộ trình phù hợp, xem trước kết quả rồi lưu nếu thấy hợp lý.', links: [{ label: 'Quản lý lộ trình', path: '/plans' }, { label: 'Cài đặt AI', path: '/settings' }] },
    ],
  },
  '/chat': {
    title: 'Hướng dẫn chatbot Morse',
    steps: [
      { target: 'chat-intro', title: 'Trợ lý và lịch sử chat', description: 'Các cuộc trò chuyện được lưu trên thiết bị này. Bạn có thể tạo cuộc trò chuyện mới hoặc mở lại lịch sử.' },
      { target: 'chat-shortcuts', title: 'Bài luyện nhanh', description: 'Nút Đoán ký tự và Gõ mã Morse mở bài tập tự chấm, không cần gọi AI.' },
      { target: 'chat-messages', title: 'Vùng hội thoại', description: 'Hãy đặt câu hỏi về Morse. Khi có câu trả lời, bạn có thể yêu cầu giải thích thêm hoặc tiếp tục luyện.' },
      { target: 'chat-composer', title: 'Nhập câu hỏi', description: 'Enter để gửi, Shift+Enter để xuống dòng. Câu hỏi có thể dùng AI khi bạn chủ động gửi; một số hướng dẫn phổ biến được xử lý trực tiếp trên thiết bị.' },
    ],
  },
  '/progress': {
    title: 'Hướng dẫn tiến bộ cá nhân',
    steps: [
      { target: 'progress-intro', title: 'Tổng quan kết quả', description: 'Dữ liệu luyện tập lưu trên thiết bị. Các chỉ số giúp bạn theo dõi thói quen và độ chính xác.' },
      { target: 'progress-exam', title: 'Kết quả thi', description: 'Xem tổng kết các bài thi và mở trang thống kê thi khi muốn phân tích từng lần.' },
      { target: 'progress-summary', title: 'Các chỉ số chính', description: 'Chuỗi ngày luyện, thời gian, độ chính xác và tốc độ tốt nhất giúp bạn nhìn xu hướng thay vì một lượt đơn lẻ.' },
      { target: 'progress-details', title: 'Biểu đồ, lịch sử và ký tự yếu', description: 'Chọn khoảng thời gian để xem biểu đồ; đọc lịch sử và ký tự yếu để quyết định bài luyện tiếp theo.', links: [{ label: 'Huấn luyện viên', path: '/coach' }, { label: 'Bài luyện của tôi', path: '/plans' }] },
    ],
  },
  '/settings': {
    title: 'Hướng dẫn cài đặt',
    steps: [
      { target: 'settings-intro', title: 'Cài đặt chung', description: 'Các lựa chọn âm thanh và tốc độ được dùng xuyên suốt các trang học và luyện.' },
      { target: 'settings-audio', title: 'Tốc độ và âm thanh', description: 'Chọn tốc độ, âm lượng, âm sắc và các tuỳ chọn phát phù hợp với môi trường luyện.' },
      { target: 'settings-ai', title: 'Cấu hình chatbot AI', description: 'Dùng demo của website hoặc thêm API key cá nhân để chọn model và giới hạn đầu ra.' },
      { target: 'settings-consent', title: 'Quyền chia sẻ dữ liệu', description: 'Chỉ bật khi bạn muốn gửi bản tóm tắt tiến độ cho AI. Quyền được lưu trên thiết bị.', links: [{ label: 'Mở chatbot', path: '/chat' }] },
    ],
  },
  '/help': {
    title: 'Hướng dẫn sử dụng trợ giúp',
    steps: [
      { target: 'help-intro', title: 'Trung tâm trợ giúp', description: 'Trang này có các câu trả lời cho những câu hỏi thường gặp về sử dụng Morse Personal.' },
      { target: 'help-content', title: 'Mở từng chủ đề', description: 'Chọn câu hỏi để mở phần giải thích. Nếu muốn xem hướng dẫn có spotlight cho một khu vực cụ thể, hãy mở trang đó và bấm Hướng dẫn.', links: [{ label: 'Bảng mã Morse', path: '/code' }, { label: 'Cài đặt', path: '/settings' }] },
    ],
  },
}

export function resolvePageGuide(path: string): PageGuideScript {
  if (path.startsWith('/train/')) return detailGuides['/train/*']!
  if (path === '/exam/basic') return detailGuides['/exam/basic']!
  if (path === '/exam/advanced') return detailGuides['/exam/advanced']!
  if (path.startsWith('/exam/stats')) return detailGuides['/exam/stats']!
  if (path.startsWith('/exam/')) return detailGuides['/exam']!
  return detailGuides[path] ?? {
    title: 'Hướng dẫn trang này',
    steps: [{ target: 'page-intro', title: 'Làm quen trang này', description: 'Khám phá các khu vực chính. Nút Hướng dẫn có kịch bản riêng cho những trang học và luyện thường dùng.', links: [{ label: 'Tham quan tổng quan', path: '/' }, { label: 'Trợ giúp', path: '/help' }] }],
  }
}
