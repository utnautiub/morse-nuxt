# Thử nghiệm đo hiệu quả (10–20 người học)

Mục tiêu: có bằng chứng rằng luyện thích ứng có AI giúp người học tiến bộ nhiều hơn luyện thông thường. Số liệu "Hiệu quả luyện tập" trong trang Tiến bộ chỉ là quan sát trên từng người; thử nghiệm dưới đây mới cho so sánh giữa hai nhóm.

## Thiết kế

- **Đối tượng:** 10–20 người chưa biết Morse hoặc mới học; chia ngẫu nhiên thành 2 nhóm bằng nhau.
  - Nhóm A (đối chứng): luyện ở `/train/koch` theo thứ tự cố định, không dùng huấn luyện viên AI.
  - Nhóm B: luyện ở `/train/adaptive` theo gợi ý của `/coach` (kế hoạch AI hoặc cơ bản trên thiết bị).
- **Thời lượng:** 2 tuần, mỗi ngày 10 phút (cùng tổng thời lượng ở hai nhóm).
- **Đo trước và sau:** bài **Thi chuẩn như bản gốc** (`/exam/standard`, 40 chữ/phút) ở buổi đầu và buổi cuối. Chỉ số chính: điểm trung bình (thang 10). Chỉ số phụ: độ chính xác ký tự, độ chính xác các ký tự yếu lúc đầu, số phút luyện thực tế.
- **Ẩn danh:** mỗi người tự đặt mã (HV01…); trang Tiến bộ → "Xuất CSV nghiên cứu" cho tệp không có tên hay email. Có phiếu đồng ý tham gia.

## Phân tích

1. Với mỗi người: điểm sau − điểm trước.
2. So sánh trung bình hai nhóm bằng kiểm định t hai mẫu (hoặc Mann–Whitney khi mẫu nhỏ), kèm khoảng tin cậy 95% và cỡ hiệu ứng (Cohen's d).
3. Báo cáo cả người bỏ dở và số phút luyện; không loại dữ liệu sau khi đã xem kết quả.

## Cách nói trung thực khi trình bày

- Với 10–20 người, kết quả mang tính thăm dò; nói rõ cỡ mẫu và khoảng tin cậy.
- Nếu không thấy khác biệt, vẫn báo cáo; đó là thông tin để cải tiến thuật toán.
- Chương trình tính "hiệu quả ròng" dùng phương pháp chênh lệch của chênh lệch trên từng người (ký tự yếu so với ký tự đối chứng); đây là quan sát, không thay thế thử nghiệm hai nhóm.
