# Thay đổi Morse Personal v29

## 1. Sửa công tắc quyền chia sẻ AI

- Thêm `SystemDialogHost` ở layout mặc định. Trước đó, `SettingsAiConsentRow` chờ kết quả confirm nhưng host không được gắn vào giao diện, nên người dùng không nhận được hộp xác nhận và quyền không thể bật qua luồng UI.
- Di chuyển công tắc “Cho phép chia sẻ dữ liệu tóm tắt với AI” xuống cuối thẻ “Cấu hình AI”, phía dưới key/model/giới hạn đầu ra.
- Giữ nguyên nguyên tắc người dùng xác nhận trước khi bật quyền; tắt sẽ xóa cờ đồng ý lưu trên thiết bị.

## 2. Chatbot truy cập được ở mọi trang

- Thêm nút nổi “Hỏi Morse” vào layout mặc định; ẩn trên chính trang `/chat` để tránh che khuất giao diện trò chuyện chính.
- Mở nút nổi sẽ hiện ô nhập câu hỏi nhanh. Gửi câu hỏi sẽ điều hướng tới `/chat?prompt=...`, tự đưa câu hỏi vào luồng chat và bắt đầu phản hồi streaming.
- Nút mở rộng điều hướng tới `/chat`; nội dung đã gõ được chuyển sang ô nhập mà không tự gửi.
- Các tham số chuyển tiếp được xóa khỏi URL sau khi đọc để tránh gửi lặp khi tải lại.

## 3. Loại bỏ phần Morse trùng lặp và làm gọn bài luyện

- Bài “Nhìn mã, đoán ký tự” chỉ hiển thị hình chấm/gạch, không hiển thị thêm chuỗi ký hiệu văn bản bên dưới.
- Kết quả chấm cục bộ hiện ở thẻ bài luyện, không đẩy hai tin nhắn hệ thống vào transcript. Nhờ đó không lặp mã Morse ở cả cửa sổ chat lẫn thẻ kết quả.
- Khi người dùng chọn “Giải thích với AI”, prompt gửi đến AI được tạo từ kiểu bài, câu trả lời của người học, đáp án chuẩn và kết quả chấm.

## 4. Trình bày câu trả lời

- Thêm bộ dựng Markdown giới hạn, an toàn khi nhận đầu ra từng phần: HTML thô luôn được escape.
- Hỗ trợ tiêu đề, đoạn văn, danh sách có/không đánh số, chữ đậm/nghiêng, mã nội tuyến, khối mã và trích dẫn.
- Tin nhắn người dùng vẫn giữ văn bản thuần, xuống dòng đúng như lúc nhập.

## Kiểm tra

- `node scripts/check-sfc.mjs`: đạt, 94 tệp Vue.
- `node scripts/typecheck-ts.mjs`: đạt, 63 tệp TypeScript.
- Kiểm tra hàm dựng Markdown bằng một ví dụ có tiêu đề, danh sách, mã nội tuyến và nội dung HTML giả; nội dung HTML được escape.
- Chưa chạy production build hoặc tương tác trình duyệt thực tế vì dependencies chưa được cài trong môi trường này.
