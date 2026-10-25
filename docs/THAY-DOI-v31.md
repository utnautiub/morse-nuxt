# Morse Personal v31 — Chat mini, lịch sử và hình minh họa

## 1. Chat mini dùng được ở các trang khác

- Widget ở góc phải vẫn hiển thị ô nhập và nút gửi khi ở trạng thái thu nhỏ.
- Gửi câu hỏi trong widget không điều hướng sang `/chat`.
- Phản hồi gần nhất hiển thị ngay trong widget; nút mũi tên mở rộng transcript và nút toàn trang mở `/chat` khi người dùng chủ động chọn.
- Widget và trang `/chat` dùng chung `useMorseChatEngine`, nên có chung phạm vi xử lý Morse, API demo/key cá nhân và luồng SSE.

## 2. Lưu lịch sử trò chuyện

- Lịch sử được lưu trong `localStorage` trên thiết bị hiện tại, không tải lên máy chủ Morse Personal.
- Trang `/chat` có danh sách lịch sử: mở lại cuộc trò chuyện, bắt đầu cuộc trò chuyện mới hoặc xóa từng cuộc trò chuyện.
- Hỗ trợ tối đa 20 cuộc trò chuyện và 100 tin nhắn/cuộc trò chuyện; có giới hạn kích thước snapshot để hạn chế lỗi vượt quota trình duyệt.
- Lịch sử trình duyệt không tự đồng bộ sang thiết bị khác. Xóa dữ liệu trình duyệt có thể xóa lịch sử này.

## 3. Hình minh họa dễ thay thế

Các hình phức tạp được tách thành file asset để thay ảnh sau này mà không cần sửa component:

- `public/images/morse/sitting-posture.svg` — placeholder tư thế ngồi, kích thước 620 × 250.
- `public/images/morse/manip-technique.svg` — placeholder cách cầm manip, kích thước 620 × 250.

Khi có ảnh mới, thay nội dung hai file trên hoặc thay ảnh và giữ nguyên đường dẫn. Nếu dùng PNG/WebP, cập nhật `src` trong `app/components/chat/ChatQuickGuide.vue` và nên giữ tỷ lệ khung hình 620:250. Sơ đồ nhịp chấm–gạch vẫn được vẽ bằng SVG trong component và không bị thay đổi.

## 4. Nút Trợ giúp

- Bỏ kiểu `nav-link-active` nền màu chủ đạo trên nút tiện ích Trợ giúp, tránh trường hợp màu icon quá nhạt khi trang `/help` đang active.
- Trạng thái đang ở trang Trợ giúp nay dùng nền trung tính và màu icon theo foreground.

## 5. Tệp chính

- `app/components/ChatLauncher.vue`
- `app/pages/chat.vue`
- `app/composables/useMorseChatEngine.ts`
- `app/composables/useMorseChatHistory.ts`
- `app/components/chat/ChatQuickGuide.vue`
- `app/components/layout/LayoutTopbar.vue`
- `app/assets/css/main.css`

## 6. Kiểm tra

- `node scripts/typecheck-ts.mjs`: đạt.
- `node scripts/check-sfc.mjs`: 95 tệp Vue, không phát hiện vấn đề.
- Chưa chạy production build hoặc kiểm thử trực tiếp trên trình duyệt vì dependencies dự án chưa được cài trong môi trường đóng gói.
