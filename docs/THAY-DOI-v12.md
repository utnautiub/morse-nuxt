# Morse Personal v12 — Thanh điều hướng mobile kiểu Liquid Glass

## Thay đổi

- Chuyển thanh điều hướng dưới thành thanh nổi dạng viên thuốc, lấy cảm hứng từ tab bar Liquid Glass trên iOS 26.
- Nền bán trong suốt, `backdrop-filter`/`-webkit-backdrop-filter`, bóng mềm và đường sáng mảnh ở cạnh trên.
- Biểu tượng đặt trên nhãn; mục đang chọn có bề mặt rõ, màu nhấn và bóng nhẹ để phân biệt.
- Thu nhỏ khoảng cách và cỡ chữ ở màn hình hẹp; tôn trọng safe-area dưới của iPhone.
- Giữ nguyên các route, trạng thái active, nút “Thêm” và menu đầy đủ.
- Thanh điều hướng vẫn ẩn trong chế độ tập trung của trò chơi Morse để không che bàn phím hoặc băng bản điện.
- Có trạng thái focus bàn phím và phản hồi nhấn; dùng nền đặc dự phòng nếu trình duyệt không hỗ trợ backdrop-filter.

## Kiểm tra

- CSS của khối điều hướng mới đã được phân tích riêng bằng `tinycss2`, không có lỗi parse.
- Build Nuxt chưa xác nhận trong môi trường này vì source không có `node_modules` và chưa thể chạy cài dependency.

## Tham chiếu thiết kế

Dựa trên hướng dẫn Tab Bars của Apple: thanh tab iPhone nổi trên nội dung với nền Liquid Glass để nội dung phía dưới vẫn phần nào nhìn xuyên qua; mục đang chọn cần nổi bật. Đây là phiên bản web lấy cảm hứng, không sao chép API hoặc tài sản giao diện độc quyền của iOS.
