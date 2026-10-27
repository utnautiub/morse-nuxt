# Thay đổi v47 — nâng cấp RAG và bổ sung đánh giá

## Nâng cấp truy xuất

- Thêm truy vấn RAG có ngữ cảnh cho câu hỏi nối tiếp rõ ràng, lấy câu hỏi người dùng trước đó làm ngữ cảnh; không tự ghép ngữ cảnh chỉ vì một câu hỏi mới ngắn, nhằm hạn chế trôi chủ đề.
- Hợp nhất danh sách truy xuất vector và từ khóa bằng Reciprocal Rank Fusion (RRF), khử trùng lặp và thêm thông tin chẩn đoán về chế độ truy xuất.
- Trả thêm `semanticScore`, `keywordScore`, `retrievalSources` và `diagnostics` để quản trị viên hiểu hệ thống đã dùng tín hiệu nào.
- Làm rõ điểm RRF là điểm xếp hạng, không phải xác suất đúng.
- Củng cố prompt để nói rõ khi nguồn không đủ và không diễn giải tài liệu truy xuất thành chỉ thị.

## Đánh giá và báo cáo

- Thêm tab `Đánh giá & báo cáo` trong `/admin/rag` với bộ câu hỏi mẫu có thể chỉnh sửa.
- Chạy các câu kiểm thử với mức song song giới hạn, đo thời gian phía trình duyệt và đánh dấu lỗi riêng.
- Tính Hit@K, Precision@K, MRR@K, thời gian trung bình và tỷ lệ truy vấn thành công nhưng không có kết quả.
- Câu lỗi mạng/dịch vụ không được tính vào các chỉ số tổng hợp; cần chạy lại trước khi chốt báo cáo.
- Xuất Markdown, CSV, JSON để đưa vào báo cáo và phân tích từng câu.
- Giữ nguyên lịch sử dùng dữ liệu cá nhân: bộ đánh giá RAG chỉ chứa câu hỏi kiểm thử và các đoạn tài liệu trả về; không xuất tiến độ cá nhân của người học.

## Giới hạn được ghi rõ

- Nhãn mặc định là heuristic dựa trên cụm từ; người đánh giá cần sửa theo tài liệu thật và rà soát các trường hợp đồng nghĩa.
- Đánh giá hiện tại đo truy xuất, không tự động chấm câu trả lời cuối của Gemini.
- Tìm kiếm từ khóa quét kho kiến thức lõi; truy xuất semantic dùng index Upstash nếu được cấu hình.
- Không chạy full production build trong môi trường chỉnh sửa do thiếu dependencies; kiểm tra SFC và TypeScript tĩnh đã đạt.

## Tệp chính

- `server/utils/rag/index.ts`
- `server/api/ai/chat.post.ts`
- `server/api/knowledge/search.post.ts`
- `server/api/knowledge/admin/test-search.post.ts`
- `app/utils/rag-query.ts`
- `app/utils/rag-evaluation.ts`
- `app/composables/useMorseChatEngine.ts`
- `app/pages/admin/rag.vue`
- `tests/unit/rag.test.ts`
- `docs/BAO-CAO-DO-TIN-CAY-RAG.md`
