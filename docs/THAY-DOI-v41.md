# Morse Personal v41 — đồng bộ thời lượng, cuộn thiết lập và bong bóng di chuyển

## Thay đổi

- Điều chỉnh timeline cho nội dung thuộc nhóm 5 ký tự (và nhóm 3 chữ số) để khoảng nghỉ giữa các nhóm tương thích quy ước phần mềm luyện bản điện cũ. Âm thanh và thời lượng dùng chung một timeline.
- Thêm dòng thông tin tốc độ đang áp dụng và hệ số giãn cách vào tiêu đề bản điện để dễ đối chiếu cài đặt giữa hai ứng dụng.
- Cho phép cột thiết lập bên phải của trò chơi phản xạ cuộn độc lập trong chế độ mở rộng trên desktop.
- Thêm composable `useDraggableFloating` cho nút chatbot và hướng dẫn. Người dùng có thể kéo bằng chuột hoặc cảm ứng; vị trí mới lưu trong `localStorage`. Nếu chưa kéo thì giao diện vẫn dùng vị trí CSS mặc định.
- Chat mini mở gần vị trí bong bóng sau khi người dùng di chuyển nó.
- Trang `/chat` tiếp tục sử dụng nút hướng dẫn trong header, không hiển thị thêm bong bóng hướng dẫn nổi.

## Kiểm chứng ví dụ

Với chuỗi 30 nhóm 5 chữ cái đã thêm vào kiểm tra hồi quy, tốc độ 15 chữ/phút, hệ số giãn cách ký tự ×1 và khoảng cách nhóm/từ ×1:

- Timeline nhóm tương thích ứng dụng cũ: 670,593 giây, hiển thị 11:11.
- Timeline khoảng nghỉ chuẩn không tính khoảng cách nhóm mở rộng: 623,700 giây.

Nếu tốc độ ứng dụng web đang là 25 chữ/phút trong khi phần mềm cũ là 15, thời lượng sẽ tiếp tục khác nhau vì tốc độ phát khác nhau. Hãy đặt cùng tốc độ và hệ số giãn cách ở cả hai ứng dụng trước khi so sánh.

## Kiểm tra đã chạy

- `npm run check:sfc`: 97 file Vue — đạt.
- `npm run check:ts`: 68 file TypeScript — đạt.
- Kiểm tra hồi quy timeline bằng cách transpile module Morse và assertion trực tiếp: đạt, 11:11.

## Chưa xác minh

- `npm test` không chạy được vì trong môi trường kiểm tra thiếu package `tsx`.
- Production build chưa chạy do không có đầy đủ `node_modules`.
- Chưa kiểm thử kéo-thả/cột cuộn trực tiếp trên trình duyệt thật; cần kiểm tra thủ công sau `npm install`.
