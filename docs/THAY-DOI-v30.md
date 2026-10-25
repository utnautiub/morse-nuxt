# Morse Personal v30 — Trợ lý giới hạn phạm vi và hướng dẫn trực quan

## Thay đổi

- Chatbot chỉ hỗ trợ mã Morse và các kỹ năng liên quan: bảng mã, nghe/phát tín hiệu, manip/keyer, tư thế ngồi, nhịp chấm–gạch, thiết bị học và kế hoạch luyện.
- Câu hỏi ngoài phạm vi được xử lý tại thiết bị và bị chặn trước khi gọi Gemini. API demo cũng kiểm tra phạm vi ở máy chủ.
- Câu hỏi phổ biến về tư thế ngồi, thao tác manip, nhịp tín hiệu và tra mã của một ký tự được trả lời cục bộ; người dùng nhận minh họa SVG mà không tiêu lượt AI.
- Bổ sung các nút hướng dẫn nhanh, nhãn báo rõ câu trả lời nào xử lý tại thiết bị và không dùng lượt AI.
- Giảm context AI còn tối đa 6 tin nhắn gần nhất và cắt mỗi tin còn 1.100 ký tự.
- Giảm đầu ra chatbot demo từ 384 xuống 256 token; rút ngắn system prompt và bỏ việc gửi toàn bộ bảng mã Morse trong mỗi request.
- Phản hồi AI vẫn streaming; hoạt động bài luyện và hướng dẫn nhanh không yêu cầu API key.

## Kiểm thử

- Thêm `tests/unit/chat-scope.test.ts` để kiểm tra hướng dẫn nhanh, minh họa, tra mã tại thiết bị và chặn câu hỏi ngoài phạm vi.
- Production build và kiểm thử tương tác trình duyệt chưa được xác minh trong môi trường không có `node_modules`.
