# Thay đổi v37 — Quản lý RAG

- Thêm trang quản trị `/admin/rag` để xác thực token, xem trạng thái dịch vụ, nạp tài liệu, quản lý danh sách, kiểm thử truy xuất và xóa tài liệu khỏi vector index.
- Thêm upload PDF/DOCX/TXT/Markdown trực tiếp đến Cloudflare R2 bằng presigned PUT URL. Credentials R2 chỉ ở máy chủ.
- Thêm trích xuất PDF qua `unpdf`, DOCX qua `mammoth`, và hỗ trợ dán văn bản.
- Thêm catalog manifest trong R2 để lưu tên, nguồn, category, object key, dung lượng, số chunks và ngày cập nhật.
- Thêm API quản trị có xác thực Bearer token: status, documents, upload URL, ingest file, ingest text, delete và test search.
- Giữ khả năng liệt kê tài liệu cũ từ Upstash Vector nếu chưa có manifest.
- Thêm cấu hình `NUXT_R2_ACCOUNT_ID`, `NUXT_R2_ACCESS_KEY_ID`, `NUXT_R2_SECRET_ACCESS_KEY`, `NUXT_R2_BUCKET_NAME`.
- Hạn mức nạp đồng bộ: file 15 MB, PDF 120 trang, văn bản trích xuất 22.000 ký tự/24 chunks.

Production build và thử nghiệm tích hợp Cloudflare/Upstash chưa chạy trong môi trường hiện tại do project không có `node_modules` và chưa có secret thực tế. Cần `npm install` cập nhật lockfile trong project đích trước khi build.
