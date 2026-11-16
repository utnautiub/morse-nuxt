# Thi kiểm tra Morse

## Cấp độ

- **Thi cơ bản:** 15–45 chữ/phút, mặc định 15 chữ/phút.
- **Thi nâng cao:** 45–250 chữ/phút, mặc định 65 chữ/phút.
- Người dùng có thể nhập trực tiếp tốc độ, dùng nút tăng/giảm và chọn bước nhảy 1, 5, 10 hoặc 25.

## Cấu trúc bài thi

1. Đợt 1 phát 30 chữ cái A–Z.
2. Sau khi hoàn thành đợt 1, người dùng chủ động chuyển sang đợt 2.
3. Đợt 2 phát 30 chữ số 0–9.
4. Người thi nhập một ký tự sau khi tín hiệu kết thúc. Ký tự được điền vào ô kế tiếp trên bảng điện.
5. Có thể tắt hiệu ứng chuyển ký tự vào ô để giảm chuyển động khi thi.
6. Đáp án không hiển thị trong khi thi. Kết quả được lưu sau khi hoàn thành cả hai đợt.

## Kết quả và thống kê

Mỗi bài hoàn thành lưu loại thi, tốc độ, tổng thời gian, độ chính xác, số đúng/sai/bỏ sót và cặp ký tự bị nhầm. `/exam/stats` tổng hợp bài đã hoàn thành; trang Tiến bộ cũng hiển thị tóm tắt thống kê thi.

Bài thi chưa hoàn thành không được ghi thành kết quả chính thức để tránh làm sai lệch thống kê. Dữ liệu lưu trong kho phiên làm việc hiện có của ứng dụng.

## Điều khiển nhất quán

`MorseTransportControls` là thành phần dùng chung cho phát/dừng nội dung, bắt đầu/tạm dừng/tiếp tục bài luyện và thi. Những thao tác riêng như chuyển giai đoạn chữ cái sang chữ số vẫn dùng nút hành động riêng vì đó không phải điều khiển phát.

## Kiểm thử đề xuất trước khi triển khai

- Thi cơ bản tại 15 và 45 chữ/phút.
- Thi nâng cao tại 45, 65 và 250 chữ/phút.
- Nhập ký tự bằng bàn phím vật lý và bàn phím ảo.
- Tắt hiệu ứng điền ký tự, tạm dừng/tiếp tục và kết thúc bài chưa hoàn thành.
- Hoàn thành cả hai đợt, kiểm tra kết quả trong `/exam/stats`, Tiến bộ và bộ lọc lịch sử Thi.
- Kiểm tra trên desktop và thiết bị di động với chiều cao màn hình thấp.

## Thi chuẩn như bản gốc (`/exam/standard`)

Theo quy trình "Tự kiểm tra thu bản điện" trong tài liệu của phần mềm gốc:

1. 2 bản điện chữ mẫu (5 nhóm, có thể bỏ qua) → bản điện chữ chính thức 50 nhóm.
2. 2 bản điện số mẫu → bản điện số chính thức 50 nhóm, phát bằng số tắt.
3. Phát có đầu điện ("=" … "+") ở 75 hoặc 40 chữ/phút, tín hiệu sạch, mỗi bản chỉ phát một lần.
4. Nhập lại vào phiếu (dòng đầu điện `MSG ENG NR … 50 =`) trong tối đa 30 phút; hết giờ tự nộp.
5. Chấm theo nhóm: điểm = số nhóm đúng hoàn toàn ÷ tổng nhóm × 10; điểm trung bình của phần chữ và phần số. Kết quả lưu với chế độ `exam-self` (nhãn "Thi chuẩn như bản gốc"), có điểm chữ/số/trung bình.

Chưa chắc chắn (suy luận từ tài liệu và chuỗi trong tệp gốc, cần đối chiếu khi chạy bản gốc): số nhóm của bản điện mẫu (mặc định 5), mẫu dòng đầu điện, và khoảng nghỉ quanh "=" và "+" (`TIMING_CALIBRATION` trong `app/config/training.ts`; đo bằng `scripts/calibrate-morse.ts`).
