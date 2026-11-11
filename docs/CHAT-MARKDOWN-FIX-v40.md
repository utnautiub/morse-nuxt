# v40 — sửa hiển thị công thức trong chat

## Triệu chứng đã sửa

Các câu trả lời cũ/mới đôi khi hiển thị nguyên mã LaTeX như `($\\cdot$)`, `($-$)`, `\\cdot`, hoặc bọc từ thường trong `$...$`. Nguyên nhân là renderer chat hỗ trợ Markdown cơ bản nhưng không chạy bộ dựng TeX.

## Cách xử lý

- Chuẩn hóa các biểu thức Morse phổ biến thành Unicode: `\\cdot` thành `·`, dấu gạch Morse thành `—`.
- Bỏ dấu `$...$`, `\\(...\\)`, `\\[...\\]` dư thừa; phục hồi một số token sai thường gặp như `taps`.
- Chuẩn hóa cả nội dung có sẵn trong lịch sử vì mọi tin assistant đều được render qua `ChatMessageContent`.
- Cập nhật system prompt của cả Gemini demo (server) và API key cá nhân để yêu cầu model không dùng LaTeX, ưu tiên ký hiệu Unicode.
- Giữ an toàn HTML: đầu vào vẫn escape; code inline được bảo vệ khỏi normalization.

## File thay đổi

- `app/utils/chat-markdown.ts`
- `app/composables/useMorseChatEngine.ts`
- `server/api/ai/chat.post.ts`
- `tests/unit/chat-markdown.test.ts`
- `PATCH-HUONG-DAN-TONG-HOP.md` (lịch sử patch v40 và v40.1)

## Kết quả kiểm tra

- 5/5 bài test định dạng chat đạt khi transpile TypeScript sang CommonJS để chạy trong môi trường hiện tại.
- `npm run check:sfc`: 97 component Vue đạt.
- `npm run check:ts`: 67 tệp TypeScript đạt strict check.
- Chưa chạy production build; môi trường hiện không có các dependency ứng dụng trong `node_modules`.


## Kiểm tra Markdown song song với ký hiệu Morse

Prompt yêu cầu AI mới ưu tiên Unicode (·, —), nhưng không có nghĩa câu trả lời là plain text. Markdown như `**in đậm**`, danh sách, tiêu đề và mã nội tuyến vẫn đi qua renderer hiện tại. Hai test bổ sung bao phủ cả đầu ra Unicode mới và tin nhắn cũ còn LaTeX, để bảo đảm ký hiệu được chuẩn hóa mà định dạng Markdown vẫn giữ nguyên.


## v40.1 — Markdown vẫn được dùng trong câu trả lời mới

Prompt của cả chế độ demo phía server và chế độ API key cá nhân nêu rõ: AI phải ưu tiên ký hiệu Morse Unicode (·, —), nhưng vẫn dùng Markdown khi hữu ích như tiêu đề, danh sách, **in đậm** và *in nghiêng*. Do đó, không cần yêu cầu model tiếp tục phát LaTeX chỉ để giữ định dạng. Renderer chuẩn hóa LaTeX trong các tin nhắn cũ/ngoại lệ rồi mới xử lý Markdown; các test mới xác nhận cả đầu ra Unicode hiện tại và nội dung LaTeX cũ vẫn giữ được `<strong>`.
