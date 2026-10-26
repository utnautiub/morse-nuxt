# Morse Personal — hiệu ứng chào mừng kỷ niệm 75 năm (v43)

## Thay đổi trong v43

- Khi ứng dụng vừa mở, nếu palette đang được lưu là `signal` (Sĩ quan Thông tin), hiệu ứng logo và kỷ niệm 75 năm sẽ tự chạy một lần cho phiên mở ứng dụng đó.
- Nếu palette đang là Trắng, Kem hoặc Tối, không tự hiện hiệu ứng lúc khởi động.
- Khi người dùng chuyển từ palette khác sang `signal`, hiệu ứng vẫn chạy như trước.
- Không đổi hành vi khi chuyển trang nội bộ; hiệu ứng không tự phát lại trong cùng phiên điều hướng.
- Thời lượng khoảng 2,2 giây; người dùng có thể bấm để bỏ qua.

## Cập nhật

Bản vá chỉ cần ghi đè `app/components/layout/LayoutTopbar.vue` vào thư mục gốc dự án. Bản đầy đủ đã bao gồm tài nguyên logo từ v42.

## Kiểm tra

Chưa chạy được check SFC/typecheck/build trong môi trường đóng gói này do các dependencies của dự án chưa được cài (`typescript` không khả dụng). Cần chạy lại trong môi trường phát triển đã cài dependencies:

```bash
npm run check:sfc
npm run check:ts
npm test
npm run build
```
