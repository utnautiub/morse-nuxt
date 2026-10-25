# Patch v36 — RAG và công cụ bài tập

## Cách áp dụng

Giải nén ZIP patch vào thư mục gốc project Nuxt hiện tại, giữ nguyên `package.json` và `package-lock.json` hiện có (đặc biệt nếu dependency đã được cập nhật bằng `npm audit fix --force`). Cho phép ghi đè các file ứng dụng có cùng đường dẫn.

## Biến môi trường bổ sung trên Vercel

- `NUXT_UPSTASH_VECTOR_REST_URL`
- `NUXT_UPSTASH_VECTOR_REST_TOKEN`
- `NUXT_RAG_INGEST_TOKEN`
- `NUXT_RAG_EMBEDDING_MODEL=gemini-embedding-001`

Semantic RAG cần thêm API key Gemini server-side (`NUXT_GEMINI_API_KEY`) và Upstash Vector index 768 chiều, metric COSINE. Không đưa bất kỳ secret nào vào biến `NUXT_PUBLIC_*`.

## Build và kiểm tra

```bash
npm install
npm run check
npm run typecheck
npm run build
```

Chỉ chạy các script thật sự tồn tại trong `package.json`. Sau deploy, xem `docs/RAG-ARCHITECTURE-v36.md` để cấu hình index, nạp tài liệu và thực hiện smoke test.
