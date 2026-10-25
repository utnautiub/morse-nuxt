# Bản vá v40 — sửa công thức trong chat

## Áp dụng

1. Sao lưu hoặc commit project hiện tại.
2. Giải nén patch v40 vào thư mục gốc của project, cho phép ghi đè các file cùng đường dẫn.
3. Không ghi đè `package.json` hay `package-lock.json`; patch không thay đổi dependency.
4. Chạy:

   ```bash
   npm run check:sfc
   npm run check:ts
   npm run test
   npm run build
   ```

5. Nếu tất cả kiểm tra đạt, commit và push lên GitHub để Vercel deploy.

## File được cập nhật

- `app/utils/chat-markdown.ts`: chuyển LaTeX Morse phổ biến thành ký hiệu Unicode và loại bỏ delimiter thừa.
- `app/composables/useMorseChatEngine.ts`: yêu cầu model dùng ký hiệu Unicode thay vì LaTeX.
- `server/api/ai/chat.post.ts`: cùng quy tắc cho AI demo trên server.
- `tests/unit/chat-markdown.test.ts`: test renderer.
- `docs/CHAT-MARKDOWN-FIX-v40.md`: mô tả thay đổi.

Cả khung chat mini và trang `/chat` dùng chung `ChatMessageContent`, vì vậy nội dung cũ trong lịch sử cũng được hiển thị lại qua formatter mới, không cần xóa lịch sử hoặc gửi câu hỏi lần nữa.


Bản cập nhật v40.1: prompt ở cả chatbot demo và chatbot dùng API key cá nhân giữ Markdown cho tiêu đề/danh sách/in đậm, trong khi yêu cầu ký hiệu Morse Unicode thay cho LaTeX. Test bổ sung bao phủ cả câu trả lời Unicode mới và tin nhắn LaTeX cũ.
