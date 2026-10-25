# Huấn luyện viên AI cá nhân — trạng thái triển khai

Ứng dụng hiện đã có trang `/coach` với đủ ba giai đoạn. AI là phần bổ sung cho việc học, không thay bộ giải mã Morse hay logic tính điểm.

## Chatbot tương tác — luyện trong lúc trò chuyện

- Trang `/chat` tách riêng khỏi ba giai đoạn phân tích/kế hoạch để phần chat không làm loãng bảng thống kê.
- Hai bài luyện tại chỗ: nhìn mã Morse đoán ký tự và tự gõ mã cho ký tự. Ứng dụng tự chấm dựa trên bảng `MORSE` đã có; không nhờ mô hình quyết định kết quả.
- Có thể hỏi AI để hiểu lỗi hoặc yêu cầu câu luyện tiếp theo. Phản hồi Gemini được hiển thị theo từng phần qua `streamGenerateContent`.
- Cài đặt AI dùng chung cho chatbot, giải thích lỗi và kế hoạch: demo dùng key server với một lượt cho mỗi chức năng trong phiên; khi có key cá nhân thì mở khóa model và giới hạn đầu ra. Key cá nhân lưu cục bộ và gọi trực tiếp Google.

## Giai đoạn 1 — Phân tích trên thiết bị

- Tổng hợp số buổi, lượt trả lời, độ chính xác, thời gian phản hồi, ký tự yếu và cặp dễ nhầm trong khoảng thời gian gần đây.
- Tạo kế hoạch luyện nền bằng quy tắc, có thể dùng ngoại tuyến và không phát sinh chi phí mô hình.
- Mọi thống kê cơ bản đều được tính từ dữ liệu cục bộ.

## Giai đoạn 2 — Giải thích lỗi

- Người học đặt câu hỏi bằng tiếng Việt; khi chưa đồng ý gửi dữ liệu, ứng dụng cung cấp giải thích ngoại tuyến.
- Khi người dùng bật đồng ý, trình duyệt chỉ gửi câu hỏi và bản tóm tắt thống kê đến endpoint `/api/ai/coach`.
- Ở chế độ demo, endpoint gọi Gemini Developer API từ máy chủ bằng model mặc định `gemini-3.5-flash-lite`. Khóa chỉ lưu ở `NUXT_GEMINI_API_KEY`, không đưa vào biến `NUXT_PUBLIC_*`. Mỗi phiên có một lượt thành công cho chức năng giải thích và một lượt cho chức năng kế hoạch; chatbot có quota độc lập.
- Đầu ra bị giới hạn 256 token cho giải thích và 480 token cho kế hoạch; mức suy luận đặt `MINIMAL`. Dữ liệu được lọc và giới hạn trước khi gửi.

## Giai đoạn 3 — Kế hoạch luyện thích ứng

- Ứng dụng luôn tạo được kế hoạch mặc định ngay trên thiết bị.
- Nếu người dùng đồng ý, AI có thể đề xuất tối đa ba bài dựa trên thống kê.
- Kết quả AI được kiểm tra loại bài, thời lượng và danh sách ký tự hợp lệ trước khi hiển thị. Các đường dẫn bài học do ứng dụng quản lý.

## Để bật mô hình AI

Làm theo [`TRIEN-KHAI-AI.md`](TRIEN-KHAI-AI.md). Khi triển khai Vercel, dùng `npm run build` để giữ các route Nuxt server API; nếu chỉ xuất bản tệp tĩnh bằng `npm run generate`, endpoint `/api/ai/coach` không được triển khai cùng website. Trong trường hợp đó, giai đoạn 1 và kế hoạch cục bộ vẫn dùng được, còn gọi mô hình AI cần một backend riêng.

## Bảo vệ vận hành

- Không gửi toàn bộ lịch sử hoặc thông tin nhận dạng người dùng.
- Không để AI tự chấm câu trả lời hay sửa bảng mã Morse.
- Demo giới hạn một lượt thành công cho mỗi chức năng trong phiên, cùng giới hạn 12 yêu cầu mỗi IP/phút; khi cấu hình Upstash REST, bộ đếm dùng chung giữa các Vercel Function. Trước khi public, cần cấu hình Upstash và quota/budget ở Google AI Studio.
- Trước production, xác nhận `npm run typecheck`, `npm test`, `npm run build`, xem audit dependency và thử endpoint không có khóa/khóa sai.
