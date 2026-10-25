# Cách áp dụng patch v39

Patch v39 bổ sung tour hướng dẫn toàn trang và sửa spotlight ở `/admin/rag`.

1. Sao lưu repository hiện tại hoặc commit các thay đổi trước khi chép patch.
2. Giải nén `morse-personal-trainer-v39-patch.zip` vào thư mục gốc project, giữ nguyên đường dẫn thư mục.
3. Không ghi đè `package.json` hoặc `package-lock.json`; patch không yêu cầu thêm dependency mới.
4. Chạy:

   ```bash
   npm run check:sfc
   npm run check:ts
   npm run build
   ```

5. Mở trang chủ và bấm **Tham quan**. Đi qua các bước tổng quan; ở một bước có liên kết **Chi tiết: …**, bấm để mở trang tương ứng và bắt đầu kịch bản chuyên sâu.
6. Ở một trang học/luyện cụ thể, bấm **Hướng dẫn** phía trên nút chatbot để chạy riêng kịch bản của trang đó.
7. Ở `/admin/rag`, chạy lại hướng dẫn và xác nhận các bước cuối (cấu hình biến môi trường/CORS) đặt thẻ hướng dẫn ở bên đối diện mục tiêu, không phủ lên phần được làm nổi bật.
8. Nếu ổn, commit và push lên GitHub để Vercel triển khai.

Nếu `npm run build` lỗi, sửa các lỗi build trước khi triển khai; kiểm tra tĩnh SFC/TypeScript không thay thế cho production build.
