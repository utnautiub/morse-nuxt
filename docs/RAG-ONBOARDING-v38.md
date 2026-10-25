# Morse Personal v38 — Hướng dẫn spotlight cho trang RAG

## Cách hoạt động

Trang `/admin/rag` có tour hướng dẫn 14 bước. Khi quản trị xác thực thành công lần đầu trên trình duyệt đó, tour tự mở một lần để chỉ cách nạp tài liệu. Người dùng có thể đóng/bỏ qua và khởi động lại bất cứ lúc nào bằng nút **Hướng dẫn từng bước**.

Mỗi bước:

- Cuộn tới đúng khu vực và đặt viền nổi bật quanh thành phần cần chú ý.
- Dùng lớp phủ SVG có lỗ spotlight để làm tối phần còn lại của màn hình.
- Hiện tiêu đề, mô tả ngắn, tiến độ, nút Quay lại/Tiếp theo/Bỏ qua/Hoàn tất.
- Tự chuyển tab Tài liệu, Kiểm thử truy xuất hoặc Cấu hình trước khi focus mục ở tab đó.
- Cập nhật vị trí spotlight khi cửa sổ thay đổi kích thước hoặc người dùng cuộn.
- Hỗ trợ đóng bằng Escape khi focus đang ở bảng hướng dẫn.

Trạng thái đã xem tour được lưu bằng `localStorage` với khóa `morse-rag-admin-tour-seen-v1`. Đây chỉ là tùy chọn giao diện, không chứa token quản trị. Để buộc tour tự xuất hiện lại, xóa riêng khóa này trong Application → Local Storage; hoặc luôn mở bằng nút hướng dẫn.

## Các bước trong tour

1. Giới thiệu trang quản trị RAG.
2. Kiểm tra Upstash Vector, R2 và Gemini Embedding.
3. Phân biệt ba tab Tài liệu, Kiểm thử truy xuất, Cấu hình.
4. Xác định khu vực nạp giáo trình.
5. Chọn tải file hoặc dán văn bản.
6. Đặt tên, mã tài liệu, nhóm và nguồn.
7. Chọn file/nội dung; lưu ý PDF scan cần OCR trước.
8. Nạp vào kho RAG để lập chỉ mục.
9. Quản lý danh sách tài liệu và xóa tài liệu.
10. Mở tab kiểm thử truy xuất.
11. Nhập một câu hỏi kiểm thử.
12. Đọc các đoạn nguồn và điểm truy xuất.
13. Mở tab cấu hình.
14. Kiểm tra biến môi trường và CORS cho R2.

## Kiểm tra trước deploy

```bash
npm run check:sfc
npm run check:ts
npm run test
npm run build
```

Trong môi trường sửa mã, `npm run check:sfc` báo 96 tệp Vue không có vấn đề và `npm run check:ts` đạt với 66 tệp TypeScript. Production build và tương tác thực tế trên trình duyệt chưa chạy được vì source được xử lý không có bộ dependencies đầy đủ.
