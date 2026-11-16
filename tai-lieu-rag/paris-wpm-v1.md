# Tốc độ Morse: từ chuẩn PARIS, WPM và chữ/phút

> Mã tài liệu khi nạp: paris-wpm-v1
> Nhóm: speed
> Nguồn: Tổng hợp: ITU-R M.1677-1; tài liệu libcw (cw.7); Morse Code World; US Army TM 11-459 (1957) · tóm tắt

Tốc độ Morse thường tính theo WPM (từ mỗi phút) với từ chuẩn "PARIS", dài đúng 50 đơn vị kể cả khoảng nghỉ cuối từ. Vì vậy đơn vị (một chấm) tính theo mili giây là 1200 chia cho WPM. Ví dụ 20 WPM cho đơn vị 60 ms: chấm 60 ms, gạch 180 ms, khoảng nghỉ giữa ký tự 180 ms, giữa từ 420 ms. 30 WPM tương đương 150 ký tự mỗi phút, đơn vị 40 ms. Ngoài PARIS còn có từ chuẩn CODEX với số đơn vị khác nên cùng một con số WPM cho tốc độ chấm khác nhau. Lưu ý về Morse Personal: giá trị "chữ/phút" trong ứng dụng dùng đơn vị 4950 chia cho số chữ/phút (mili giây), hiệu chuẩn theo phần mềm huấn luyện gốc, nên không đổi thẳng sang WPM theo công thức PARIS; muốn so sánh phải quy về độ dài chấm.
