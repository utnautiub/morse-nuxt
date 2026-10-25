# Morse Personal v40.1 — Markdown và ký hiệu Morse trong chat

Bản đầy đủ được xây dựng từ Morse Personal v40, áp dụng các cập nhật v40.1 cho renderer chat, prompt AI ở chế độ demo và API key cá nhân, cùng các kiểm thử định dạng.

## Các điểm cập nhật

- Chuẩn hóa các ký hiệu Morse LaTeX phổ biến về Unicode, ví dụ `\\cdot` thành `·` và `$-$` thành `—`.
- Giữ Markdown cho chữ đậm, chữ nghiêng, tiêu đề, danh sách và khối mã.
- Yêu cầu AI ưu tiên ký hiệu Unicode nhưng vẫn dùng Markdown để trình bày câu trả lời.
- Giữ tương thích khi render lịch sử chat cũ đã chứa LaTeX.
- Bổ sung test cho kết hợp giữa Markdown và ký hiệu Morse.

## Kiểm tra trước khi deploy

Trong môi trường đã cài đủ dependency, chạy:

```bash
npm run check:sfc
npm run check:ts
npm run test
npm run build
```

Chỉ deploy khi các lệnh phù hợp với cấu hình project đều thành công. Bản này chưa được xác minh bằng production build trong môi trường đóng gói.
