# Cập nhật v20

## Giao diện mặc định

- Cài mới dùng bảng màu **Sĩ quan Thông tin** và cỡ chữ 100%. Người dùng đã chọn màu/cỡ chữ trước đó vẫn giữ tùy chọn đã lưu.
- Nút dropdown và các hàng trong menu dùng `--type-scale` như các trường nhập liệu khác.
- Cụm tần số tone chỉ có 5 nút nhanh: 600, 700, 800, 900 và 1000 Hz; giá trị tone mặc định vẫn là 1000 Hz.

## Bản điện và phát âm thanh

- Mặc định bật “Phát đầu bản điện” cho mỗi phương pháp luyện. Có migration một lần cho tùy chọn cũ; sau migration người học vẫn có thể tắt riêng.
- Tọa độ tô ký tự đang phát sử dụng `TimelineChar.idx` zero-based, đồng bộ với vị trí ký tự trong `MorseMessageView`.
- Chỉ còn bộ mã hóa MP3 ở luồng xuất tệp. Nếu LameJS không tải được, thao tác báo lỗi; không tạo tệp WAV thay thế. Tệp tải thành công vẫn được nén ZIP, chứa các MP3 và tệp đáp án tùy chọn.

## Số tắt ở các luồng phát số

- `useTraining`: áp dụng khi loại bản điện có số hoặc nội dung người dùng soạn có chữ số; nút lựa chọn hiện khi nội dung/phương pháp có thể chứa số.
- Bảng mã Morse: nội dung hiện, tìm kiếm mã và âm thanh phát cùng dùng `patternOf` theo tùy chọn số tắt.
- Học: nhóm số, nhóm hỗn hợp và ô gõ-nghe hiển thị lựa chọn phù hợp. Bản đồ độ chính xác cũng có công tắc số tắt vì có thể nghe cả 0–9.
- Koch: hiển thị mã theo đúng tùy chọn khi mức hiện tại đã bao gồm số hoặc đang luyện cặp ký tự tùy chỉnh có số.
- Phản xạ: âm thanh, gợi ý từng dấu và giải thích lỗi cùng dùng mã số tắt nếu ký tự đích là chữ số; cặp chữ không đổi.
- Thi: chỉ đợt 2 (chữ số) dùng số tắt khi bật tùy chọn; đợt chữ cái không bị ảnh hưởng.

## Lịch sử

- Mặc định 5 bản ghi mỗi trang; vẫn có lựa chọn 10, 15, 25 và 50.

## Kiểm tra

- Bổ sung unit test khẳng định số tắt chỉ thay đổi chữ số và không thay đổi mã chữ cái.
- Production build cần được chạy trên môi trường cài đủ dependencies và Node.js đáp ứng trường `engines` trong `package.json`.
