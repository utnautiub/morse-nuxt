# Morse Personal v14 — Hoàn thiện phản xạ, đếm ngược và bài luyện thích ứng

## Thay đổi giao diện

- `LayoutBottomNav.vue` chỉ render thanh điều hướng nổi khi viewport không rộng quá 760px; desktop không còn thấy thanh kiểu điện thoại.
- Bố cục trò chơi mobile giữ dock bàn phím ở 40dvh và băng bản điện ở 15dvh phía trên. Các bàn phím có không quá ba hàng được phân bổ theo chiều cao khả dụng thay vì giãn cách không kiểm soát; bàn phím một hàng được căn giữa.
- Rút gọn tín hiệu, câu hướng dẫn và thanh tiến độ trên chiều cao hẹp để giảm khoảng trống trong vùng chơi.

## Trò chơi phản xạ

- Đếm ngược bật mặc định. Chế độ `Theo tốc độ` tự tính thời gian trong khoảng 2–15 giây dựa trên tốc độ tín hiệu hiện hành; chế độ `Tùy chỉnh` cho phép chọn 3, 5, 8, 10, 15 hoặc 20 giây. Có thể tắt hoàn toàn.
- Khi trả lời sai, phần giải thích không tự bật đè lên màn chơi. Người dùng có thể di chuột, tab/focus hoặc chạm vào ký tự sai trong băng bản điện để xem đáp án, mã Morse hai bên và vị trí khác nhau.
- Bản ghi hết giờ được lưu như lượt bỏ lỡ; không tính vào thời gian phản xạ trung bình.

## Lộ trình AI

- Liên kết tới trò chơi và bài luyện vẫn truyền danh sách ký tự được đề xuất qua tham số `chars`; các bài luyện dùng đúng tập ký tự đó.
- Kết thúc trò chơi luyện tập trung sẽ đưa thống kê sang Huấn luyện viên để có thể đánh giá tỷ lệ đúng, thời gian phản hồi và số lần hết giờ. Kết luận đạt chỉ là sơ bộ nếu chưa đủ số lượt hoặc độ chính xác chưa đạt ngưỡng.

## Kiểm tra trong môi trường đóng gói

- `node scripts/check-sfc.mjs`: đạt, 85 tệp Vue.
- `node scripts/typecheck-ts.mjs`: đạt, 53 tệp TypeScript strict.
- Phân tích cú pháp CSS bằng `tinycss2`: 0 lỗi.
- Kiểm tra cú pháp TypeScript trong `reflex.vue`, `coach.vue`, `LayoutBottomNav.vue`, và route AI: đạt bằng `typescript.transpileModule`.
- `npm install --ignore-scripts --no-audit --no-fund`: hết thời gian trong môi trường làm việc. Do chưa cài đủ dependency, production build, `npm test` toàn bộ và kiểm thử trình duyệt/điện thoại thật chưa được xác nhận.
