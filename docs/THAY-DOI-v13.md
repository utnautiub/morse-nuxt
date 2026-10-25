# Morse Personal v13 — Sửa trò chơi mobile và bài luyện Koch tùy chỉnh

## Các thay đổi

- Sửa bố cục trò chơi phản xạ khi mở chế độ tập trung trên mobile: bỏ việc dành chỗ cho dock hai lần, rút gọn hàng thao tác đầu trang và đưa phần tín hiệu/tiến trình về vùng trên băng bản điện.
- Ẩn phần tử đích rỗng trong câu hỏi khi chơi để tránh dòng trạng thái và lời nhắc chồng lên nhau.
- Giữ băng bản điện ở vùng 15% ngay trên bàn phím ảo 40%; bàn phím căn các hàng lên đầu vùng, tăng độ cao phím và giảm khoảng trống không cần thiết.
- Làm mới chú giải trang Bảng mã bằng biểu tượng chấm tròn và gạch ngang rõ ràng thay cho dòng chữ chấm/gạch bị dồn trên mobile.
- Đổi biểu tượng Trò chơi phản xạ từ Sparkles sang Activity để phân biệt trực quan với Huấn luyện viên AI và Luyện thông minh.
- Thêm nút **Luyện tập Koch S và H** (hoặc cặp ký tự được xác định từ giải thích) trong phần giải thích của Huấn luyện viên.
- Thêm bài Koch tùy chỉnh qua query `?chars=SH`; bản điện được tạo chỉ từ các ký tự đã chọn, có nút nghe mẫu và lối quay về lộ trình Koch chuẩn.
- Chuẩn hóa danh sách ký tự Koch được phép và bổ sung unit test cho đầu vào hợp lệ/không hợp lệ.

## Kiểm tra đã chạy

- `node scripts/check-sfc.mjs`: 85 file Vue, không phát hiện vấn đề theo checker nội bộ.
- `node scripts/typecheck-ts.mjs`: strict TypeScript đạt với 53 file `.ts` và khai báo tối thiểu cho các dependency.
- Phân tích `app/assets/css/main.css` bằng PostCSS: thành công.
- Chưa chạy production build hoặc kiểm thử trực tiếp trên trình duyệt/điện thoại do môi trường hiện tại không có đầy đủ dependency của dự án.
