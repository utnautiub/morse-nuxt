# Morse Personal v11 — tinh chỉnh UX

Ngày: 2026-10-25

## Thay đổi

- Chuẩn hóa cách hiển thị chấm và gạch bằng component `MorsePattern`, sử dụng hình dạng CSS nhất quán, tăng khoảng hở để các gạch không dính thành một đường liền.
- Trang Bảng mã hiển thị một hàng mã Morse trực quan, bỏ chuỗi dấu chấm/gạch dạng văn bản bị lặp bên dưới.
- Trang chủ và phần luyện Koch dùng chung cách hiển thị mã; ví dụ số rút gọn được diễn đạt lại, tránh trộn ký hiệu thô với biểu tượng.
- Chế độ “Xem mã rồi gõ” hiển thị mã chấm-gạch, không lộ ký tự đích trước khi trả lời; chỉ hiện đáp án qua thao tác xem đáp án hoặc phản hồi sau câu trả lời. Phím R chỉ phát lại ở chế độ “Nghe rồi gõ”.
- Bàn phím ảo trên điện thoại được căn hàng bằng bố cục gần bàn phím điện thoại, chiều cao vùng bàn phím 40% viewport và băng bản điện 15% nằm phía trên. Có điều chỉnh thêm cho màn hình hẹp.
- Gợi ý Morse trong trò chơi tiếp tục xuất hiện từng dấu theo dòng thời gian phát; có quy tắc giảm chuyển động cho người bật `prefers-reduced-motion`.
- Ô câu hỏi trên trang Huấn luyện viên AI chỉ dùng ví dụ làm placeholder, không điền câu hỏi mẫu vào giá trị ban đầu.
- Trang luyện tập có bộ chuyển phương pháp hiển thị ngay trong trang.
- Menu mobile được chuyển sang dạng bottom sheet, nhóm liên kết theo thẻ và dùng chung bảng màu, đường viền, trạng thái chọn của ứng dụng.

## Kiểm tra

- `node scripts/check-sfc.mjs`: 85 tệp Vue, không phát hiện vấn đề theo checker.
- `node scripts/typecheck-ts.mjs`: TypeScript strict thành công với 53 tệp `.ts`.
- CSS parse bằng PostCSS: thành công.
- Chưa xác nhận production build và toàn bộ unit test do thiếu dependency đầy đủ trong môi trường làm việc; cần chạy lại với phiên bản Node đáp ứng `engines` trong `package.json`.
