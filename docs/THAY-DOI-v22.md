# Morse Personal v22

## Cài đặt toàn cục
- Chuyển tùy chọn `Phát đầu bản điện` khỏi tham số riêng của từng phương pháp sang `Settings` chung, hiển thị trong Cài đặt nhanh và trang Cài đặt.
- Bổ sung `Ẩn bản điện khi bắt đầu phát`, mặc định bật. Khi phát bắt đầu, cả băng ký hiệu Morse và phần nội dung đáp án đều được ẩn; không chỉ che văn bản đáp án.
- Nút `Hiện` mở hộp thoại xác nhận trước khi lộ đáp án. Trong hộp thoại có thể chọn bỏ ẩn mặc định cho các lần sau; cài đặt này vẫn có thể thay đổi lại trong Cài đặt.
- Các tùy chọn hiển thị toàn cục không bị ghi đè khi lưu/chọn preset âm thanh.

## Bố cục tập trung khi luyện
- Khi nhấn `Bắt đầu phát`, trang luyện chuyển sang chế độ tập trung ngay trong cùng màn hình, không dùng `scrollIntoView` hoặc cuộn xuống bảng nhập.
- Trên desktop, bảng nhập chiếm vùng chính bên trái; thẻ phát được thu gọn và chuyển sang cột phải; tham số luyện ở dưới thẻ phát.
- Trên mobile, tiêu đề và thanh điều hướng tạm ẩn; thẻ phát ở trên, bảng nhập chiếm phần không gian còn lại và ô nhóm đầu tiên tự nhận tiêu điểm.
- Có nút `Thoát tập trung`; phím `Esc` dừng phát và trở lại bố cục bình thường.
- Nếu người dùng chọn ẩn bản điện, cả băng Morse lẫn nội dung phát đều được thay bằng thông báo trung tính; nội dung không bị lộ qua băng Morse.

## Băng Morse trên mobile
- Bổ sung thuộc tính `compact` dùng chung cho `MorseTape`/`MorseGlyph` để giảm khoảng cách và chiều rộng dấu trên màn hình hẹp.
- Băng hiển thị co giãn theo bề rộng khả dụng, hạn chế cắt dấu `=` ở mép trái và tránh tràn ngang.

## Kiểm tra
- `node scripts/check-sfc.mjs`: 90 tệp `.vue`, đạt.
- `node scripts/typecheck-ts.mjs`: 59 tệp `.ts`, đạt.
- PostCSS parse `app/assets/css/main.css`: đạt.
- Chưa chạy `npm test` hoặc `npm run build` do môi trường không có đầy đủ dependency dự án; Node tại môi trường tạo gói là v22.16.0, thấp hơn yêu cầu được khai báo trong `package.json`.
- Cần xác nhận production build và thử thực tế trên desktop/mobile sau khi cài dependencies bằng Node phù hợp.
