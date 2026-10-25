# Cập nhật v28 — Demo AI và API key cá nhân

## Mục tiêu

Tách rõ phần demo do website chi trả và phần nâng cao do người học tự cấu hình API key Gemini. Key website chỉ nằm phía máy chủ; key cá nhân được giữ trong trình duyệt và gọi trực tiếp Google.

## Hoạt động trong chế độ demo

- Mặc định dùng `gemini-3.5-flash-lite`, giới hạn đầu ra cho giải thích là 256 token, kế hoạch là 480 token và chatbot là 384 token.
- Mỗi phiên trình duyệt được một lượt thành công cho từng chức năng độc lập: `explain`, `plan` và `chat`.
- Backend đặt cookie phiên `HttpOnly`; production sử dụng Upstash Redis để kiểm soát quota giữa nhiều Vercel Function. Khi gọi Google thất bại trước khi có phản hồi hợp lệ, reservation được gỡ để người học có thể thử lại.
- Giới hạn demo được kiểm tra phía máy chủ, không dựa riêng vào `sessionStorage`/`localStorage` của client. Có thêm rate limit cơ bản theo IP.
- Bài tập Morse cục bộ vẫn không cần mạng và không tiêu thụ lượt AI.

## Chế độ API key cá nhân

- Nhập key tại Cài đặt để mở khóa lựa chọn model và giới hạn đầu ra.
- Chatbot tiếp tục hiển thị nội dung theo streaming; các chức năng giải thích và kế hoạch gọi Gemini trực tiếp từ trình duyệt.
- Key cá nhân không được gửi qua máy chủ Morse Personal và không bị áp dụng quota demo của website. Quota/phí do Google áp dụng cho key đó.
- Cấu hình cá nhân được lưu trong localStorage trên trình duyệt hiện tại. Không dùng key trên máy dùng chung; nên đặt quota và giới hạn HTTP referrer.
- Liên kết tạo key: https://aistudio.google.com/apikey. Tài liệu chính thức: https://ai.google.dev/gemini-api/docs/api-key.

## Cấu hình production

1. Đặt `NUXT_GEMINI_API_KEY` trong biến môi trường server của hosting.
2. Giữ `NUXT_GEMINI_MODEL=gemini-3.5-flash-lite` để demo dùng model tiết kiệm mặc định.
3. Cấu hình cả `NUXT_UPSTASH_REDIS_REST_URL` và `NUXT_UPSTASH_REDIS_REST_TOKEN`; hai biến này cần cho quota chia sẻ giữa các serverless instances.
4. Deploy bằng `npm run build`, không dùng static generation nếu muốn bật API AI server-side.
5. Đặt quota/budget thực tế ở phía Google AI Studio. Giới hạn một lượt demo theo phiên không thể thay thế quota ở provider hoặc ngăn hoàn toàn việc tạo phiên mới.

## Kiểm thử

Các lần gọi demo được reserve phía máy chủ theo từng chức năng, commit khi provider trả nội dung hợp lệ và release nếu provider lỗi. Không thể xác nhận gọi Gemini thật hoặc production build nếu chưa cấu hình key, Redis và môi trường Node/dependencies đạt phiên bản dự án.
