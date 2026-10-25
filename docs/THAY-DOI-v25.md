# Morse Personal v25 — Bố cục thu tín hiệu và quyền AI

## Thay đổi

- Trên màn hình điện thoại khi chơi phản xạ ở chế độ tập trung, nội dung tín hiệu, câu hỏi và tiến trình được căn giữa trong vùng chơi, giảm cảm giác dồn lên đầu và để lại một khoảng trắng lớn phía dưới.
- Trong chế độ luyện thu bản điện trên mobile, lưới ô nhập được ưu tiên ngay sau hàng điều khiển phát lại. Điều khiển thu nước chảy, mô tả và phần phụ trợ nằm sau lưới để người học nhập ngay mà không phải cuộn qua nhiều thiết lập.
- Giai đoạn 3 của Huấn luyện viên hiển thị nút bật/quản lý quyền chia sẻ AI.
- Liên kết đi tới `/settings?focus=ai-consent`; trang Cài đặt cuộn tới công tắc, focus công tắc và tô sáng vùng thiết lập trong vài giây. Hỗ trợ cài đặt giảm chuyển động.

## Xác minh

- Đã rà soát các phần tử Vue, import icon và CSS bổ sung.
- `git diff --check` được dùng để kiểm tra khoảng trắng của patch.
- Chưa chạy kiểm thử Vue/TypeScript hoặc production build trong môi trường này vì source không có `node_modules`; Node có sẵn là v22.16.0, thấp hơn dải `engines` hiện khai báo. Cần cài dependency bằng Node phù hợp rồi chạy các lệnh kiểm tra của dự án.
