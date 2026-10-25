# Morse Personal v21

## Xuất MP3 offline
- Thay tải script `lame.min.js` từ cdnjs bằng dependency `@breezystack/lamejs` (dynamic import, `^1.2.7`).
- Bộ mã hóa nằm trong chunk JavaScript cùng origin; cấu hình Workbox precache các chunk `.js`, bỏ runtime cache CDN không còn cần thiết.
- Nếu chunk chưa có trong cache, ứng dụng báo lỗi có hướng dẫn cập nhật tài nguyên khi online; không fallback sang WAV.
- Bổ sung hướng dẫn offline và ghi chú giấy phép LGPL-3.0 trong `docs/MP3-OFFLINE.md` và `THIRD-PARTY-LICENSES.md`.

## Kéo để đóng bottom sheet
- Thêm composable `useBottomSheetDrag` dùng chung: bám theo ngón tay, nền tối mờ dần, đóng khi kéo đủ xa hoặc thả nhanh; nếu kéo chưa đủ thì nảy về vị trí ban đầu.
- Áp dụng cho menu “Đi đến đâu?”, hộp thoại chung (Cài đặt và biểu mẫu), modal xác nhận/nhập liệu và bảng thiết lập khi chơi phản xạ trên điện thoại.
- Chỉ bắt đầu kéo từ tay nắm, tránh xung đột với thao tác cuộn trong nội dung. Nút đóng, chạm nền và Escape vẫn được giữ; có xử lý `prefers-reduced-motion`.
