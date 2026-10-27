# Hướng dẫn áp dụng bản vá v48

## 1. Nhịp đếm ngược trong Trò chơi phản xạ

- Chế độ **Theo tốc độ** không còn dùng công thức cố định `90 / chữ-phút`.
- Thời gian trả lời được tính đúng bằng **khoảng nghỉ 3 đơn vị giữa hai ký tự** của bộ phát Morse.
- Vì khoảng nghỉ là một quy tắc timing cố định, các ký tự ngắn/dài không làm đổi cửa sổ; chỉ tốc độ làm thay đổi độ dài của 3 đơn vị.
- Chế độ **Tùy chỉnh** vẫn giữ nguyên số giây người dùng chọn.

Lưu ý: đây là “nhịp từ đầu ký tự tới đầu ký tự kế tiếp”, không phải chỉ riêng khoảng im lặng giữa hai chữ. Khoảng im lặng chuẩn giữa hai ký tự là 3 đơn vị; dùng riêng 3 đơn vị làm thời gian trả lời sẽ quá ngắn. Cách mới bám sát cadence thực tế của bộ phát Morse.

## 2. Hướng dẫn + Trợ lý Morse

- Hai nút luôn là một cụm ở góc phải dưới.
- Không còn tự nhảy sang góc khác vì phần tử khác trên trang.
- Vuốt ngang sang phải trên một trong hai nút sẽ ẩn cả cụm.
- Khi ẩn, một tab nhỏ ở mép phải phía dưới nhấp nháy màu đỏ để báo rằng cụm đang được thu gọn.
- Bấm tab để hiện lại cả cụm.
- Chat panel vẫn mở theo nút Trợ lý như trước.
