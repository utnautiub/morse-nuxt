# Hướng dẫn áp dụng bản vá v47

Bản vá dành cho dự án v46. Hãy commit hoặc sao lưu trước khi ghi đè.

1. Giải nén `morse-personal-trainer-v47-rag-evaluation-patch.zip` vào thư mục gốc dự án v46, giữ nguyên các thư mục `app/`, `server/`, `tests/` và `docs/`.
2. Cho phép ghi đè các tệp trùng tên. Bản vá không gồm `node_modules` và không thay đổi secret triển khai.
3. Trong môi trường Node được dự án hỗ trợ, chạy:

   ```bash
   npm install
   npm run check
   npm run build
   ```

4. Triển khai preview trước. Vào `/admin/rag`, kiểm tra cấu hình dịch vụ và mở tab **Đánh giá & báo cáo**.
5. Kiểm tra 10 nhãn mẫu, chỉnh cụm từ kỳ vọng theo tài liệu đang nạp, chọn K (3/5/8), chạy đánh giá và kiểm tra lỗi từng câu.
6. Xuất Markdown để đọc báo cáo, CSV để phân tích bảng, JSON để lưu lại kết quả chi tiết. Chạy lại các câu bị lỗi trước khi sử dụng số liệu chính thức.
7. Với báo cáo độ tin cậy hoàn chỉnh, đánh giá thủ công thêm các câu trả lời do chatbot sinh theo hướng dẫn `docs/BAO-CAO-DO-TIN-CAY-RAG.md`.

## Cách hiểu kết quả

- Hit@K, Precision@K, MRR@K đo chất lượng truy xuất theo nhãn kiểm thử, không đo trực tiếp độ đúng cuối cùng của câu trả lời AI.
- Điểm RRF là điểm xếp hạng, không phải xác suất hay phần trăm tin cậy.
- Bộ nhãn mặc định là ví dụ khởi đầu; nếu cụm từ kỳ vọng không phản ánh đúng nội dung giáo trình, sửa nhãn trước khi chạy lại.
- Không đưa dữ liệu mẫu vào báo cáo như số đo thật; mọi số liệu phải xuất từ lần chạy thực tế.
