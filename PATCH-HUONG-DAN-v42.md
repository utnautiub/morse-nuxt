# Morse Personal — cập nhật hiệu ứng kỷ niệm 75 năm

## Thay đổi

- Bổ sung biểu trưng Trường Sĩ quan Thông tin vào hiệu ứng chuyển sang palette `Sĩ quan Thông tin`; logo xuất hiện bằng hiệu ứng reveal, ánh sáng và chuyển động 3D nhẹ.
- Hiệu ứng được kích hoạt nhất quán khi đổi palette từ thanh trên cùng hoặc trang Cài đặt.
- Giữ nguyên hiệu ứng số 75, năm 1951–2026 và thông tin ngày truyền thống.
- Đưa nút `Tham quan` / `Hướng dẫn` xuống phía trên bong bóng chatbot ở góc dưới phải. Nút tự căn theo vị trí thực tế của chatbot.
- Đổi khóa lưu vị trí nút hướng dẫn sang v2 để loại bỏ tọa độ cũ gây ghim nút trên đầu màn hình; tính năng kéo thả vẫn được giữ.
- Logo được lưu trong `public/images/anniversary/` và được Workbox precache theo cấu hình PWA hiện tại. Không thêm dependency.

## Kiểm tra

Sau khi cài dependencies, chạy:

```bash
npm run check:sfc
npm run check:ts
npm test
npm run build
```
