# Morse Personal v7 — Trò chơi nghe và nhận diện

## Trải nghiệm trò chơi
- Chuyển màn thu bản điện nhiều bước sang trò chơi nhận diện từng ký tự: phát một tín hiệu, nhận câu trả lời trực tiếp từ bàn phím và tự chuyển lượt.
- Không còn nút chấm bài hoặc nút phát lại trong lúc phản xạ; bàn phím bấm trên màn hình chỉ xuất hiện ở thiết bị di động.
- Có thể chọn chữ cái A–Z, chữ số 0–9, dấu câu hoặc kết hợp nhiều nhóm.
- Thêm công tắc gợi ý mã Morse, hiển thị chấm/gạch khi đang nghe và trả lời.
- Chế độ cố định và thích ứng, tốc độ 15–180 chữ/phút, điều khiển bằng ô số, nút tăng/giảm và bước nhảy 1/5/10/25.
- Khi bắt đầu, giao diện tự chuyển sang chế độ tập trung trong cửa sổ ứng dụng. Không dùng Fullscreen API. Nút đổi trạng thái luôn hiện để mở rộng lại sau khi thu gọn.
- Bố cục tập trung được khóa theo chiều cao cửa sổ; phần thiết lập nằm bên cạnh trên máy tính. Trên điện thoại, bàn phím theo đúng loại ký tự đang luyện và phần thiết lập mở bằng nút riêng.
- Bản điện đã nhận tiếp tục hiển thị theo thứ tự để người học quan sát, không yêu cầu nhập thủ công toàn bộ bản điện.

## Mặc định và điều hướng
- Tốc độ chung mặc định: 15 chữ/phút (3 nhóm/phút trong bộ tính tốc độ nội bộ).
- Tần số âm mặc định: 1000 Hz; danh sách nút chọn tần số có thêm 1000 Hz.
- Gỡ nhãn trạng thái “Trực tuyến” khỏi thanh điều hướng; trang ứng dụng vẫn có thông báo hữu ích khi thật sự ngoại tuyến.
- Gỡ các mục “Bài tập thu bản điện” và “Tự kiểm tra” khỏi menu cá nhân. Các URL cũ `/practice` và `/exam/...` chuyển hướng đến `/reflex` để tránh giữ một luồng thao tác cũ gây nhầm lẫn.
- Xóa các component cũ chỉ phục vụ quy trình nhập bản điện nhiều bước và cập nhật nội dung trợ giúp tương ứng.

## Kiểm tra đã chạy
- `node scripts/check-sfc.mjs`: 81 file `.vue`, không phát hiện vấn đề cú pháp hoặc tham chiếu template theo checker nội bộ.
- `node scripts/typecheck-ts.mjs`: TypeScript strict đạt cho 51 file `.ts`.
- Quét chuỗi giao diện không còn “Trực tuyến”, “Vùng phản xạ”, “Phát lại tín hiệu”, “Tự kiểm tra thu bản điện” hoặc “Bài tập thu bản điện”.

## Giới hạn chưa kiểm chứng
- Chưa chạy `npm test` hoặc `npm run build` trong môi trường đóng gói: chưa cài đủ dependency của dự án và Node đang là 22.16.0, thấp hơn dải `engines` khai báo trong `package.json` (`^22.22.3 || ^24.15.0 || >=26.0.0`).
- Cần chạy thử trên trình duyệt máy tính và điện thoại thật, đặc biệt các ký tự dấu câu trên bàn phím ảo và phản hồi âm thanh, trước khi phát hành.
