# Bản vá v46 — cải tiến trang giới thiệu, ôn ký tự yếu và vị trí nút nổi

## Cách áp dụng

Giải nén bản vá vào thư mục gốc của dự án Morse Trainer v45 và cho phép ghi đè các tệp trùng tên. Sau đó kiểm tra thay đổi bằng Git, rồi chạy:

```bash
npm install
npm run check
npm run build
```

Dự án khai báo Node.js `^22.22.3 || ^24.15.0 || >=26.0.0`; hãy dùng phiên bản phù hợp với yêu cầu này trước khi build.

## Các thay đổi

- `app/pages/index.vue`: làm trang giới thiệu tương tác hơn; bấm A/B/C/D để nghe mã Morse, dấu chấm/gạch sáng theo từng nhịp âm thanh; thêm trò chơi nghe tín hiệu rồi chọn đáp án không ghi vào hồ sơ; phần tiến độ dùng dữ liệu buổi luyện đã lưu nếu có, nếu không thì hiển thị rõ dữ liệu mẫu.
- `app/assets/css/main.css`: giới hạn tràn ngang và tinh chỉnh bố cục mẫu Morse, trò chơi thử và biểu đồ tiến độ trên màn hình nhỏ.
- `app/components/morse/MorsePattern.vue`: bổ sung trạng thái đánh dấu dấu chấm/gạch đang phát.
- `app/components/learn/LearnWeakTab.vue`: giải thích vì sao một ký tự thuộc nhóm ưu tiên (độ chính xác dưới 90% và đủ ít nhất 2 lượt) và hiển thị riêng ký tự dưới 90% nhưng mẫu còn ít để kiểm tra thêm.
- `app/utils/stats/aggregate.ts` và `app/components/learn/LearnQuizTab.vue`: dùng cùng một bộ chọn ký tự yếu khi hiển thị và khi bắt đầu bài ôn; ký tự sai ít lượt không bị bỏ qua, còn ký tự đạt từ 90% không thành trọng tâm.
- `app/components/PageGuide.vue`, `app/components/ChatLauncher.vue`, `app/utils/floating-dock.ts`: bỏ việc kéo-thả nút nổi; neo Hướng dẫn và chatbot vào một trong bốn góc, ưu tiên góc phải dưới và tự chuyển góc khi che các điều khiển khác. Bố cục được tính lại khi cuộn, đổi kích thước, hoặc thay đổi nội dung; các tọa độ kéo cũ được xóa.
- `tests/unit/stats.test.ts`, `tests/unit/floating-dock.test.ts`: thêm kiểm thử cho gợi ý ký tự yếu và bộ chọn góc nút nổi.

## Lưu ý

Trò chơi thử trên trang giới thiệu chỉ dùng trạng thái tạm thời, không thêm kết quả vào lịch sử luyện tập. Dữ liệu mẫu ở phần tiến độ được gắn nhãn và không ghi vào hồ sơ cá nhân.
