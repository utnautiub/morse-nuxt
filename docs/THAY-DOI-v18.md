# Morse Personal v18

## Bảng thu theo nhóm
- Thay textarea nhập bản điện trong `TrainingTypedCard` bằng bảng ô nhập, 5 nhóm mỗi hàng; số ô được tạo theo nội dung bản điện hiện tại.
- Tự viết hoa và giới hạn ký tự hợp lệ; phím Space/Enter sang ô tiếp theo, mũi tên chuyển ô, Backspace ở ô trống quay lại ô trước.
- Khi chấm, nhóm chính xác được tô xanh, nhóm khác mục tiêu được tô đỏ.
- Chế độ thu nước chảy vẫn giữ băng thu trễ một ký tự; nội dung đang gõ trong ô được che cho đến khi chốt trên băng thu.

## Nút AI không còn bị vô hiệu hóa chỉ vì chưa đồng ý
- Trước đây hai nút Hỏi AI và Tối ưu kế hoạch AI bị disabled khi `consent` chưa được bật, nên người dùng không thể bấm để biết lý do.
- Nay chỉ khóa trong lúc yêu cầu đang chạy. Khi chưa đồng ý, bấm nút sẽ hiển thị giải thích, đưa tiêu điểm đến checkbox đồng ý và không gửi dữ liệu.
- Nếu chưa nhập câu hỏi (ngoài luồng đánh giá bài luyện), nút Hỏi AI sẽ báo lý do và đưa tiêu điểm về ô câu hỏi.
- Khi đồng ý nhưng API chưa cấu hình hoặc không có mạng, lỗi sẽ được hiển thị và phần giải thích/kế hoạch ngoại tuyến vẫn tiếp tục dùng được.

## Kiểm tra
- `node scripts/check-sfc.mjs` và `node scripts/typecheck-ts.mjs` đã chạy thành công trong môi trường kiểm tra.
- Chưa xác nhận production build do môi trường không có đầy đủ dependency Nuxt.
