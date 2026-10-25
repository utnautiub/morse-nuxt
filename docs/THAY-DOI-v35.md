# Morse Personal v35 — Hội thoại có ngữ cảnh và bài học tương tác

## Lỗi đã khắc phục

Bộ lọc phạm vi trước đây chỉ nhìn nội dung của tin nhắn mới nhất, nên các lượt tiếp nối ngắn như “rồi”, “bắt đầu đi”, “ok” bị đánh nhầm là ngoài phạm vi. Người học bị mắc kẹt trong lời từ chối dù đang học Morse.

## Cập nhật

- Chào hỏi và câu hỏi “bạn là ai / giới thiệu về bạn” được trả lời bằng phản hồi ngắn tại thiết bị, không dùng lượt demo.
- “Tôi muốn học Morse” bắt đầu lộ trình nhập môn E/T ở thiết bị.
- Xác nhận như “rồi”, “bắt đầu đi”, “tiếp tục” được xét dựa trên ngữ cảnh gần nhất; sau lời mời bắt đầu, ứng dụng mở bài tập tương tác E/T.
- Nếu bài tập đã mở, xác nhận ngắn chỉ nhắc người học trả lời trong thẻ bài tập, không tạo thêm bài trùng.
- Có nút “Câu tiếp theo” sau khi chấm, luân phiên E và T trong bài mở đầu để củng cố khác biệt giữa chấm ngắn và gạch dài.
- Nếu bài bắt đầu từ widget mini ở trang khác, ứng dụng mở trang `/chat` để hiển thị phần bài tập tương tác.
- Cập nhật prompt của AI demo và key cá nhân để tiếp tục cuộc trò chuyện theo ngữ cảnh, không chào lại hoặc từ chối máy móc.

## File chính

- `app/utils/morse/chat-scope.ts`
- `app/composables/useMorseChatEngine.ts`
- `app/composables/useMorseChatHistory.ts`
- `app/pages/chat.vue`
- `app/components/ChatLauncher.vue`
- `server/api/ai/chat.post.ts`
- `tests/unit/chat-scope.test.ts`

## Kiểm tra trong môi trường hiện tại

- 8/8 unit test cho chat-scope đạt; các test đã được biên dịch tạm bằng TypeScript compiler có sẵn rồi chạy bằng Node test runner.
- Kiểm tra SFC: 95 tệp Vue, không phát hiện vấn đề.
- TypeScript strict nội bộ: đạt với 66 tệp `.ts`.
- Chưa chạy Nuxt production build vì dependencies đầy đủ không có trong môi trường đóng gói. Cần chạy `npm ci`, `npm test`, `npm run check:sfc`, `npm run typecheck`, `npm run build` trước khi deploy.
