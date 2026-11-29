# Morse — Trình diễn (công cụ cho người thuyết trình)

`MorseTrinhDien.exe` chạy ngay, không cần cài. Mở 4 cửa sổ Chrome cho **Tiểu đoàn · Đại đội · Trung đội · Học viên** (mỗi vai trò một hồ sơ riêng, đăng nhập 1 lần là nhớ) và điều khiển cả buổi trình diễn theo **kịch bản từng cảnh**.

## Chuẩn bị (một lần, trước buổi báo cáo)
1. Mở `MorseTrinhDien.exe` → mở 4 cửa sổ. Đăng nhập ở mỗi cửa sổ: `quantri` · `daidoi4` · `anhnmq` · một học viên **đã đổi mật khẩu**.
2. Bấm **Cảnh tiếp** đi thử hết kịch bản một lượt. Muốn đổi thứ tự / trang / lời nhắc: **Sửa kịch bản** → lưu → **Tải lại kịch bản**.
3. Có máy chiếu: cắm và chọn **Mở rộng màn hình** (Win+P → *Extend*). Trong mục *Trình chiếu* chọn màn hình máy chiếu → các cửa sổ lên máy chiếu, **bảng ghi chú ở lại laptop** (khán giả không thấy).
4. Có bút trình chiếu: tích **Dùng bút trình chiếu** → nút Next / Back trên bút chuyển cảnh.

## Khi thuyết trình: chỉ cần một phím
**Ctrl+Alt+→** (hoặc Next trên bút) → sang cảnh tiếp: tự xếp đúng vai trò, **tự mở đúng trang** trong từng cửa sổ, tự đặt cỡ chữ, hiện tên cảnh giữa màn hình ~2 giây cho khán giả.

Kịch bản mặc định (10 cảnh, ~12–15 phút):

| # | Cảnh | Màn hình |
|---|---|---|
| 1 | Mở đầu: một hệ thống, bốn cấp | 4 vai trò |
| 2 | Tiểu đoàn: nhìn toàn cục các đại đội | Tiểu đoàn |
| 3 | Đại đội: quản lý các trung đội | Đại đội |
| 4 | Tạo tài khoản hàng loạt từ Excel | Đại đội |
| 5 | Theo dõi học viên trực tiếp | Trung đội + Học viên |
| 6 | Giao bài kiểm tra tức thì | Trung đội + Học viên |
| 7 | Thu bài, chấm điểm, xem lại bài làm | Trung đội + Học viên |
| 8 | Học viên: tiến bộ cá nhân và chỉ tiêu | Học viên |
| 9 | Trung đội: tổng quan, chỉ tiêu, báo cáo | Trung đội |
| 10 | Tổng kết | 4 vai trò |

## Phím tắt
| Phím | Việc |
|---|---|
| **Ctrl+Alt+→ / ←** | Cảnh tiếp / cảnh trước (bút trình chiếu: Next / Back) |
| Ctrl+Alt+Home | Về cảnh 1, đặt lại đồng hồ |
| Ctrl+Alt+1..4 | Phóng to Tiểu đoàn / Đại đội / Trung đội / Học viên — bấm lại để thu về |
| Ctrl+Alt+5 / 6 / 7 / 8 | Bố cục: 4 vai trò / 3 cấp cán bộ / ĐĐ+TrĐ+HV / TĐ+ĐĐ |
| Ctrl+Alt+9 · 0 | Cặp tự chọn · theo dấu tích |
| Ctrl+Alt+B | **Màn hình đen** (tạm dừng, như phím B trong PowerPoint) |
| Ctrl+Alt+N | Bảng ghi chú người trình bày (cảnh, lời nhắc, cảnh kế, đồng hồ) |
| Ctrl+Alt+R | Tải lại trang đang xem |
| Ctrl+Alt+P | Bật / tắt bút trình chiếu |
| Ctrl+Alt+S | Lưu bố cục |
| Ctrl+Alt+M | Bảng điều khiển |
| Ctrl+Alt+H | Bảng phím tắt |
| Ctrl+Alt+Q | Đóng tất cả và thoát |

## Ghi chú
- Cỡ chữ tự đổi theo bố cục (mặc định: phóng to 100%, 2 cửa sổ 80%, 3 cửa sổ 75%, 4 cửa sổ 67%) — chỉnh trên bảng.
- Nhãn màu trên mỗi cửa sổ cho biết vai trò; khi chỉ còn một cửa sổ: **● ĐANG XEM: …**
- Ứng dụng điều khiển trang qua cổng gỡ lỗi nội bộ của Chrome (chỉ trên máy này, 127.0.0.1). Lần đầu chạy bản này, các cửa sổ mở từ bản cũ tự khởi động lại một lần (vẫn giữ đăng nhập).
- Hồ sơ Chrome, bố cục, cài đặt, kịch bản: `%LOCALAPPDATA%\MorseTrinhDien`.
- Sửa `MorseTrinhDien.cs` rồi chạy `build.cmd` để biên dịch lại.
