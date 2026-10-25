# Morse Personal v37 — Quản lý RAG, tài liệu và Cloudflare R2

## Mục tiêu

Trang quản trị nằm tại `/admin/rag` (không thêm vào điều hướng công khai). Trang yêu cầu `NUXT_RAG_INGEST_TOKEN` để gọi API quản trị. Token chỉ được lưu trong `sessionStorage` của tab hiện tại và được gửi trong `Authorization: Bearer …`; tất cả API vẫn tự xác thực ở server.

Các chức năng:

- Xem trạng thái cấu hình R2, Upstash Vector và Gemini embedding.
- Nạp PDF, DOCX, TXT, Markdown; hoặc dán text/Markdown.
- Upload file trực tiếp vào bucket R2 private bằng presigned PUT URL sống 5 phút; credentials S3 không bao giờ gửi xuống trình duyệt.
- Trích xuất văn bản ở Nuxt server, chia đoạn, tạo embedding, upsert vector và lưu manifest để quản lý tài liệu.
- Xem tài liệu/metadata, số chunk, ngày cập nhật; thử truy xuất RAG và xem các đoạn nguồn; xóa tài liệu khỏi index.
- Hỗ trợ hiển thị tài liệu cũ trong Vector chưa có manifest R2.

## Kiến trúc đề xuất

- **Nuxt trên Vercel**: giao diện quản trị và API server-side. Nuxt đủ sức cho phiên bản đầu: tài liệu theo chương, mỗi file tối đa 15 MB và mỗi lần trích xuất tối đa 22.000 ký tự.
- **Cloudflare R2**: lưu file gốc và manifest JSON. Không bật public bucket; không dùng R2 làm cơ sở dữ liệu vector.
- **Upstash Vector**: lưu embedding/chunks để semantic search. Index phải có 768 dimensions, cosine distance, tương thích `gemini-embedding-001`.
- **Gemini Embedding**: tạo vector khi nạp và khi truy vấn ngữ nghĩa.
- **Kho tri thức lõi trong code**: fallback khi Vector không khả dụng.

R2 dùng S3-compatible API, và presigned PUT cho phép trình duyệt tải file thẳng lên R2 mà không gửi file qua request body của Vercel Function. Xem tài liệu chính thức:

- Cloudflare R2 S3 API: https://developers.cloudflare.com/r2/get-started/s3/
- Cloudflare R2 presigned URLs: https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- Upstash Vector range: https://upstash.com/docs/vector/api/endpoints/range
- Vercel Nuxt: https://vercel.com/docs/frameworks/full-stack/nuxt

## Environment Variables trên Vercel

Thêm tại Project → Settings → Environment Variables (Production, Preview nếu cần):

```dotenv
NUXT_GEMINI_API_KEY=...
NUXT_GEMINI_MODEL=gemini-3.5-flash-lite
NUXT_UPSTASH_VECTOR_REST_URL=https://...
NUXT_UPSTASH_VECTOR_REST_TOKEN=...
NUXT_RAG_INGEST_TOKEN=<secret ngẫu nhiên dài>
NUXT_RAG_EMBEDDING_MODEL=gemini-embedding-001
NUXT_R2_ACCOUNT_ID=<Cloudflare Account ID>
NUXT_R2_ACCESS_KEY_ID=<R2 Access Key ID>
NUXT_R2_SECRET_ACCESS_KEY=<R2 Secret Access Key>
NUXT_R2_BUCKET_NAME=<bucket-private>
NUXT_UPSTASH_REDIS_REST_URL=https://...
NUXT_UPSTASH_REDIS_REST_TOKEN=...
```

`NUXT_UPSTASH_REDIS_REST_*` được dùng bởi hạn mức AI và không phải kho vector. Không đặt bất kỳ secret nào dưới `runtimeConfig.public` hoặc `NUXT_PUBLIC_*`.

Tạo R2 API credentials có quyền Object Read & Write trên **một bucket được chọn**, không cấp quyền tài khoản rộng nếu không cần. Sau đó tạo bucket riêng, ví dụ `morse-rag-documents`, và giữ bucket private.

## CORS của R2

Vì trình duyệt upload thẳng lên R2 bằng presigned URL, vào Cloudflare → R2 → bucket → Settings → CORS Policy và áp dụng policy tương đương sau (thay domain bằng domain thật của Vercel):

```json
[
  {
    "AllowedOrigins": [
      "https://YOUR-DOMAIN.vercel.app",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Nếu dùng custom domain, thêm origin chính xác (scheme + hostname, không thêm path). Không dùng wildcard origin cho môi trường quản trị nếu không cần.

## Sử dụng trang quản lý

1. Deploy code và cấu hình đầy đủ env trên Vercel.
2. Mở `https://YOUR-DOMAIN/admin/rag`.
3. Nhập `NUXT_RAG_INGEST_TOKEN`.
4. Nạp một file thử nhỏ; nếu trình duyệt báo CORS, kiểm tra policy của bucket trước.
5. Chuyển sang tab “Kiểm thử truy xuất”, hỏi lại bằng cách diễn đạt khác để xác nhận semantic retrieval.
6. Nếu cần cập nhật cùng tài liệu, giữ nguyên mã tài liệu (document ID) để các chunk cũ được thay thế.

## Giới hạn hiện tại

- File hỗ trợ: PDF có lớp text, DOCX, TXT, Markdown; PDF scan cần OCR trước.
- File gốc tối đa 15 MB; PDF tối đa 120 trang; nội dung trích xuất tối đa 22.000 ký tự và tối đa 24 chunks mỗi lần. Tài liệu dài phải chia theo chương/mục.
- Xử lý embedding xảy ra đồng bộ trong Vercel Function. Với giáo trình lớn hoặc nhiều tài liệu, nên chuyển ingest sang job nền/queue (ví dụ Cloudflare Queues/Workflows hoặc dịch vụ worker riêng) để tránh timeout và hỗ trợ retry.
- Trang `/admin/rag` không được liên kết trên menu nhưng vẫn là route có thể truy cập; token bảo vệ API, không phải thay thế lớp bảo vệ đăng nhập. Khi có thể hãy bảo vệ route bằng Cloudflare Access hoặc Vercel Deployment Protection.
- Tìm kiếm thử trong trang admin có gọi embedding API khi Vector/Gemini đã cấu hình, nên tính vào quota/chi phí API cá nhân/server.
- R2 lưu file gốc/manifest, còn Upstash Vector lưu chunks/embedding. Xóa tài liệu sẽ xóa prefix vector `curriculum:<id>:chunk:` và xóa file/manifest tương ứng nếu có.

## Kiểm tra trước deploy

```bash
npm install
npm run check
npm run typecheck
npm run build
```

Bản đầu vào không kèm `package-lock.json`; vì v37 thêm SDK R2 và parser PDF/DOCX, cần chạy `npm install` ở project đích để cập nhật lockfile rồi commit cả `package.json` và `package-lock.json`. Không chạy `npm audit fix --force` chỉ để xử lý install mới.
