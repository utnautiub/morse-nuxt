# Bản vá v45 — sửa gợi ý ký tự yếu và kế hoạch AI

## Cách áp dụng

Giải nén bản vá vào thư mục gốc dự án Morse Trainer v44 và cho phép ghi đè các tệp trùng tên. Sau đó chạy:

```bash
npm run check
npm run build
```

Nếu dự án đang dùng Git, xem lại `git diff` trước khi commit/push.

## Các tệp được cập nhật

- `app/utils/coach/analysis.ts`: chỉ xếp ký tự có độ chính xác dưới 90% vào nhóm cần ôn; nhận diện cả ký tự có một lượt sai, sắp ưu tiên theo độ chính xác, và không tự gán E/T/A/N làm điểm yếu khi đã có dữ liệu.
- `app/pages/coach.vue`: hiển thị kèm số lượt mẫu, gửi danh sách trọng tâm được tính toán sang AI, và chỉ chấp nhận ký tự nằm trong danh sách ưu tiên này.
- `server/api/ai/coach.post.ts`: lọc dữ liệu yếu không hợp lệ trước khi gửi sang model demo, giới hạn danh sách ký tự trọng tâm.
- `app/utils/gemini-personal.ts`: yêu cầu model dùng đúng dữ liệu thống kê thay vì tự chọn ký tự mạnh.
- `tests/unit/coach.test.ts`: thêm kiểm thử hồi quy cho ký tự 0% mới có một lượt và việc loại ký tự mạnh khỏi kế hoạch AI.

## Lưu ý

Ký tự có một lượt đúng/sai vẫn được đưa vào ôn nếu độ chính xác dưới 90%, nhưng giao diện ghi rõ số lượt để người học hiểu đây mới là dấu hiệu sơ bộ. Nên luyện thêm để xác nhận trước khi kết luận chắc chắn.
