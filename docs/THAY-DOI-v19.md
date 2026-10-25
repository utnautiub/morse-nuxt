# Thay đổi v19

## Giải thích offline và AI

- Kết quả ngoại tuyến và kết quả AI dùng vùng hiển thị riêng; thao tác này không ghi đè thao tác kia. Khi câu hỏi thay đổi, kết quả cũ được xóa để tránh hiển thị nhầm ngữ cảnh.
- Bộ nhận diện chỉ lấy ký tự đơn được nêu rõ, không lấy chữ cái nằm bên trong từ tiếng Việt.
- Với hơn hai ký tự, giải thích cục bộ nói rõ giới hạn và so sánh sơ bộ một cặp. Nút “Phân tích đủ bằng AI” điều hướng tới luồng AI; dữ liệu chỉ được gửi khi người dùng đã đồng ý.
- Mã Morse trong mục “Các cặp thường nhầm” dùng thành phần `MorsePattern` chung của ứng dụng.

## Mục tiêu phản hồi

Trang Huấn luyện viên hiển thị thời gian phản hồi trung bình và một ngưỡng tham chiếu dựa trên tốc độ mục tiêu. Giá trị ban đầu lấy từ tốc độ chung hiện tại (`gpm × 5` chữ/phút), người dùng có thể chọn mốc khác trong phần này.

Công thức tham chiếu: `max(1500 ms, 60000 / tốc độ chữ/phút)`. Đây là mục tiêu luyện tập có thể điều chỉnh, không phải tiêu chuẩn y khoa hay bảo đảm năng lực tuyệt đối.

## Kiểm tra đã chạy

- `scripts/check-sfc.mjs`: 90 tệp Vue, không phát hiện vấn đề.
- `scripts/typecheck-ts.mjs`: TypeScript strict đạt (57 tệp).
- Bộ unit test `coach.test.ts`: 6/6 test đã biên dịch và chạy qua trong môi trường kiểm thử riêng.
- Chưa xác nhận production build; môi trường không có bộ dependency Nuxt/tsx đầy đủ.
