# Thay đổi v33 — Chatbot dạng mini + trang trò chuyện toàn trang

## 1. Nút chatbot ở các trang khác
- Khi đóng, chỉ hiện một nút tròn nhỏ có biểu tượng trợ lý và chấm trạng thái ở góc màn hình.
- Nhấn nút mới mở khung chat mini; có thể gửi câu hỏi ngay tại trang hiện tại mà không cần chuyển trang hoặc phóng to.
- Khung mini hiển thị các tin nhắn gần đây, trạng thái đang tạo, lỗi và ô nhập luôn nằm dưới cùng.
- Nút mở rộng chuyển đến `/chat`; nếu đang có bản nháp chưa gửi, nội dung được truyền sang trang chat.
- Trên `/chat`, widget nổi được ẩn để tránh lặp giao diện.

## 2. Trang `/chat`
- Thay bố cục dạng thẻ nhỏ lồng trong trang bằng giao diện trò chuyện chiếm chiều cao màn hình khả dụng.
- Thanh đầu trang gọn với trạng thái model, lịch sử, cài đặt AI và tạo cuộc trò chuyện mới.
- Danh sách tin nhắn cuộn độc lập; ô nhập được ghim ở cuối vùng chat.
- Các hướng dẫn nhanh xuất hiện ở cuộc trò chuyện mới; chức năng luyện đoán ký tự và nhập mã Morse vẫn giữ nguyên.
- Ẩn thanh điều hướng dưới và footer chung tại trang `/chat` để không tranh diện tích với ô nhập.

## 3. Lịch sử và xử lý tin nhắn
- Tiếp tục dùng `useMorseChatHistory` và `useMorseChatEngine` dùng chung với widget mini; lịch sử vẫn lưu cục bộ theo hành vi hiện có.
- Mini và toàn trang dùng chung lịch sử, model, key, quota demo và luồng phản hồi streaming.

## 4. Kiểm thử
- Cần chạy `npm run check`, `npm run typecheck` và `npm run build` trong môi trường đã cài dependencies trước khi deploy.
- Bản ZIP này chưa được build production trong môi trường tạo file do project không có `node_modules` và không thể xác minh registry npm từ môi trường này.
