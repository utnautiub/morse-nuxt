# Thay đổi v36 — RAG và trợ giảng có ngữ cảnh

- Bỏ hard gate chặn câu hỏi chưa nhận diện; những câu đó đi qua AI/RAG thay vì bị trả lời một câu từ chối cứng.
- Thêm RAG utility với bộ tài liệu lõi chạy được không cần vector DB, lexical retrieval, Gemini embeddings (`gemini-embedding-001`) và Upstash Vector semantic retrieval tùy cấu hình.
- Thêm `POST /api/knowledge/search` để tìm tài liệu cho chế độ API key cá nhân, có rate limit.
- Thêm `POST /api/knowledge/ingest`, yêu cầu token quản trị server-side, chia văn bản thành chunk, tạo embedding, upsert và dọn chunk dư khi re-index tài liệu.
- Nâng system prompt để hiểu chức năng các trang trong Morse Personal, duy trì ngữ cảnh và trả lời có căn cứ từ RAG.
- Khi bật quyền chia sẻ AI, gửi summary tiến độ được sanitize (tỷ lệ đúng, ký tự yếu, cặp nhầm); mặc định không gửi dữ liệu đó.
- Chuyển các câu yêu cầu tạo bài tập sang action của ứng dụng. Bài tập chat ghi lượt đúng/sai vào sessions cục bộ để thuật toán thích ứng có dữ liệu.
- Bổ sung test cho intent tạo bài tập theo ký tự yếu và các ca RAG retrieval/chunking.

## Giới hạn cần biết

- Chưa có UI tải PDF/DOCX trực tiếp; endpoint ingest nhận văn bản đã trích xuất. Có thể thêm parser/upload UI ở bước sau.
- Semantic RAG chỉ bật sau khi khai báo API key server, Upstash Vector và tạo index 768 chiều cosine trên Vercel. Nếu chưa cấu hình, hệ thống vẫn dùng kho lõi và tìm kiếm từ khóa.
- Chưa chạy Gemini/Upstash thật hoặc production build trong môi trường chỉnh sửa này. Cần chạy test và smoke test trên deployment với secrets thật trước khi gọi đây là production-ready.
