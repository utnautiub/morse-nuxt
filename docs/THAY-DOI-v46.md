# Thay đổi v46

- **Ký tự yếu:** giải thích nhóm có đủ mẫu và nhóm cần kiểm tra thêm; cùng một bộ chọn được dùng cho bài luyện, tránh hiện K/W/Y là 0% nhưng lại không đưa vào lượt ôn.
- **Nút nổi:** Hướng dẫn và chatbot dùng vị trí neo theo viewport thay vì kéo-thả; tự chọn góc ít che nội dung nhất, và tính lại khi cuộn/resize/thay đổi bố cục.
- **Trang giới thiệu:** các thẻ A/B/C/D bấm được để phát mã Morse; dấu chấm/gạch hoạt họa theo thời điểm phát; bổ sung trò chơi nghe rồi chọn đáp án.
- **Tiến độ:** dùng dữ liệu buổi luyện hiện tại nếu có; nếu chưa có, hiển thị dữ liệu minh họa có nhãn “DỮ LIỆU MẪU”, không lưu vào hồ sơ.
- **Kiểm tra:** 97 tệp Vue qua kiểm tra tĩnh; TypeScript strict đạt; 3 kiểm thử tập trung cho bộ chọn góc và logic ký tự yếu đạt. Chưa chạy Nuxt production build vì môi trường chưa cài dependencies và `npm install` bị timeout.
