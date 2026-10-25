# Morse Personal — RAG + công cụ luyện tập (v36)

## Mục tiêu kiến trúc

Trợ lý không còn chặn mọi câu hỏi chưa khớp danh sách từ khóa. Các câu hỏi thường gặp (bảng mã, nhịp thời gian, thao tác cơ bản) vẫn có thể trả lời ngay trên thiết bị. Câu hỏi cần diễn giải, về chức năng hệ thống hoặc cần cá nhân hóa chuyển qua AI và được bổ sung ngữ cảnh truy xuất.

Luồng chat demo:

1. Chuẩn hóa đầu vào và lịch sử hội thoại.
2. Đọc câu hỏi mới nhất.
3. Tìm đoạn liên quan từ bộ tri thức lõi; nếu có cấu hình Upstash Vector, chạy semantic search qua Gemini Embeddings.
4. Chỉ thêm tóm tắt tiến độ người học nếu người dùng đã bật quyền chia sẻ AI.
5. Gửi prompt + đoạn tham khảo cho Gemini; trả câu trả lời theo streaming.

Luồng API key cá nhân cũng gọi `/api/knowledge/search` để lấy đoạn tài liệu phù hợp, còn nội dung chat và key cá nhân được gửi từ trình duyệt trực tiếp tới Google Gemini. Endpoint tìm kiếm có rate limit vì nó có thể sử dụng embedding key của website.

## Kho tri thức hiện tại

`server/utils/rag/index.ts` chứa bộ tài liệu lõi được phiên bản hóa cùng code: quy tắc thời gian Morse, lộ trình E/T, kỹ thuật manip với cảnh báo phụ thuộc thiết bị, các trang/chức năng của Morse Personal, cách cá nhân hóa và nguyên tắc trả lời có căn cứ.

Kho lõi luôn hoạt động bằng lexical retrieval. Để bật semantic retrieval cho tài liệu người quản trị nạp thêm, cần cấu hình Upstash Vector và Gemini embedding ở môi trường server.

## Cấu hình Vercel

Thêm các biến **server-only** trong Project → Settings → Environment Variables:

- `NUXT_GEMINI_API_KEY`: key của website, dùng cho demo và tạo embedding tài liệu. Không đặt thành `NUXT_PUBLIC_*`.
- `NUXT_GEMINI_MODEL`: model sinh câu trả lời demo.
- `NUXT_UPSTASH_REDIS_REST_URL` và `NUXT_UPSTASH_REDIS_REST_TOKEN`: rate limit và hạn mức demo dùng chung.
- `NUXT_UPSTASH_VECTOR_REST_URL` và `NUXT_UPSTASH_VECTOR_REST_TOKEN`: kho vector.
- `NUXT_RAG_INGEST_TOKEN`: secret dài, ngẫu nhiên, chỉ để quản trị viên nạp tài liệu.
- `NUXT_RAG_EMBEDDING_MODEL`: mặc định `gemini-embedding-001`.

Tạo một Upstash Vector index với **768 dimensions** và distance metric **COSINE**. Embedding dùng `gemini-embedding-001`, giới hạn output 768 và chuẩn hóa vector để giảm dung lượng lưu. Không dùng chung index nếu đổi model embedding hoặc dimension mà chưa re-index toàn bộ dữ liệu.

Nếu chưa có cấu hình Vector, chatbot vẫn hoạt động với kho tri thức lõi. Nếu không có `NUXT_GEMINI_API_KEY`, semantic retrieval và nạp tài liệu không hoạt động; kho lõi chỉ hỗ trợ các câu hỏi cục bộ/tra cứu fallback.

## Nạp giáo trình/tài liệu

Endpoint quản trị:

`POST /api/knowledge/ingest`

Header:

`Authorization: Bearer <NUXT_RAG_INGEST_TOKEN>`

JSON body:

```json
{
  "documentId": "giao-trinh-morse-co-ban",
  "title": "Giáo trình Morse cơ bản",
  "source": "Giáo trình nội bộ, chương 2, mục tư thế thao tác",
  "category": "curriculum",
  "text": "Văn bản đã trích xuất từ tài liệu..."
}
```

Endpoint hiện nhận **văn bản đã trích xuất** (text/Markdown), tự chia đoạn có overlap, tạo embedding rồi upsert vào vector DB. Giới hạn 40.000 ký tự và tối đa 24 chunks cho một request để giảm nguy cơ timeout của serverless function; tài liệu dài nên chia theo chương/mục. Với PDF/DOCX, bản v36 chưa có giao diện tải lên và chưa tự trích xuất binary file; trước mắt hãy trích xuất text rồi gửi qua endpoint. Tuyệt đối không để token nạp tài liệu trong frontend/browser.

Ví dụ PowerShell:

```powershell
$body = @{
  documentId = 'giao-trinh-morse-co-ban'
  title = 'Giáo trình Morse cơ bản'
  source = 'Chương 2, mục tư thế thao tác'
  category = 'curriculum'
  text = Get-Content -Raw '.\chuong-2.txt'
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Method Post `
  -Uri 'https://YOUR-DOMAIN/api/knowledge/ingest' `
  -Headers @{ Authorization = "Bearer $env:NUXT_RAG_INGEST_TOKEN" } `
  -ContentType 'application/json' -Body $body
```

Nạp lại cùng `documentId` sẽ cập nhật các chunk và xóa chunk cũ dư ra nếu tài liệu ngắn hơn. Nội dung tài liệu chỉ được dùng làm dữ liệu tham khảo, không được phép ghi đè system prompt.

## Cá nhân hóa và công cụ bài tập

- Khi quyền chia sẻ AI bật, client chỉ gửi một summary: số phiên gần đây, số lượt, độ chính xác tổng hợp, ký tự yếu và tối đa 5 cặp nhầm. Không gửi tên, ID session, toàn bộ log, hay dữ liệu nhận dạng.
- Khi chưa bật quyền, summary không được gửi đến AI. Việc chọn ký tự yếu để tạo bài luyện cục bộ vẫn diễn ra trên thiết bị.
- Các yêu cầu rõ ràng như “tạo bài tập phù hợp với tiến độ của tôi”, “luyện ký tự yếu” hoặc “cho tôi bài gõ mã” gọi công cụ bài tập trong giao diện; kết quả chấm được lưu vào store session để lần sau cá nhân hóa tốt hơn.
- Đây là bước đầu của tool-use: chưa phải agent có thể tùy ý gọi mọi route. Chỉ thêm công cụ có schema/kiểm tra quyền rõ ràng, không cho model tự thực thi code hay gọi URL tùy ý.

## Kiểm thử sau deploy

1. Chạy `npm run check`, `npm run typecheck`, `npm run build`.
2. Kiểm tra demo với câu hỏi tư thế/manip: phản hồi nên dựa trên nguồn lõi hoặc tài liệu được nạp.
3. Nạp một tài liệu thử với `documentId` riêng, hỏi lại bằng cách diễn đạt khác để xác nhận semantic retrieval.
4. Tắt quyền chia sẻ AI, gửi câu hỏi và kiểm tra request không có `learnerContext`.
5. Bật quyền, yêu cầu “tạo bài tập theo tiến độ”; xác nhận câu trả lời dùng ký tự yếu, kết quả được lưu vào tiến độ.
6. Kiểm tra các log và quota trước khi public endpoint nạp tài liệu rộng hơn.
