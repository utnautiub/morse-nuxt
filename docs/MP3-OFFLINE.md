# Xuất MP3 hoàn toàn trên thiết bị

- Bộ mã hóa: `@breezystack/lamejs` (LGPL-3.0), được import bằng dynamic import để tách riêng chunk.
- Không gọi CDN hoặc API bên ngoài khi mã hóa. PCM được tạo bằng Web Audio rồi chuyển sang MP3 trong trình duyệt.
- `nuxt.config.ts` precache các tệp `.js`; do đó chunk LameJS được lưu cùng các tài nguyên PWA sau khi cài đặt/cập nhật khi online. `maximumFileSizeToCacheInBytes` hiện là 5 MiB; cần kiểm tra manifest precache khi thư viện thay đổi kích thước.
- `encodeMp3` luôn tạo dữ liệu MP3. Nếu module không sẵn sàng, `loadLame()` trả về `null`, UI thông báo lỗi và không được fallback sang WAV.
- Khi kiểm thử: mở website online, chờ Service Worker cài đặt, tải trang/lượt luyện, bật chế độ máy bay, xuất một bản điện có âm thanh ngắn và xác nhận file có phần mở rộng `.mp3`, phát được trong trình phát âm thanh. Lặp lại sau khi nâng phiên bản PWA.
- Giấy phép thư viện là LGPL-3.0; khi phân phối cần giữ thông báo và đáp ứng điều kiện giấy phép tương ứng.
