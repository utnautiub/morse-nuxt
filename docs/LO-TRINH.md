# Lộ trình sản phẩm — Morse cá nhân

Ứng dụng hướng tới một người học: học ký hiệu, nghe và nhận diện Morse, luyện theo phương pháp phù hợp, chơi phản xạ, tự kiểm tra và quan sát tiến bộ của chính mình. Sản phẩm không có luồng tổ chức lớp, giao bài hoặc bảng điểm tập thể.

## Đã có trong source

- Trang giới thiệu dạng storytelling: mỗi nhịp cuộn làm nổi bật một chức năng; có chỉ báo mục, chuyển cảnh nhẹ và hỗ trợ `prefers-reduced-motion`.
- Học ký hiệu Morse; luyện tốc độ, Farnsworth, Koch và luyện thích ứng theo ký tự yếu.
- Trò chơi phản xạ: nghe một ký tự không hiển thị đáp án trước, sau đó nhấn phím A–Z; có tốc độ cố định hoặc thích ứng theo tốc độ/độ chính xác phản hồi.
- Tự kiểm tra, xem đáp án và nghe lại; lịch sử luyện tập, thống kê và mục tiêu cá nhân.
- Lưu dữ liệu cục bộ bằng IndexedDB, PWA ưu tiên ngoại tuyến; tùy chọn đồng bộ giữa thiết bị thông qua `backend/sync-server`.

## Tiếp theo nên làm

1. Cài dependency với phiên bản Node đáp ứng `package.json`, chạy `npm run check`, `npm run typecheck` và `npm run build`.
2. Kiểm thử trình duyệt thực tế cho trang giới thiệu, kích thước điện thoại, dark mode, điều khiển bàn phím và Web Audio.
3. Bổ sung tuỳ chọn phạm vi ký tự cho trò chơi phản xạ (ví dụ chỉ dùng các chữ đã học theo Koch).
4. Thêm biểu đồ xu hướng thời gian phản hồi và tốc độ tối đa ổn định theo từng buổi.
5. Cân nhắc cài đặt ngưỡng tăng/giảm tốc độ cho chế độ thích ứng, kèm chế độ công bằng cho các lượt làm nóng.

## Đồng bộ dữ liệu cá nhân

`backend/sync-server` là dịch vụ riêng để đồng bộ bản ghi cá nhân giữa các thiết bị, xác thực bằng mã đồng bộ. Dịch vụ này chỉ đồng bộ dữ liệu cá nhân; không có API tổ chức lớp hoặc giao bài. Khi không triển khai máy chủ đồng bộ, ứng dụng vẫn có thể lưu tiến bộ trên thiết bị.
