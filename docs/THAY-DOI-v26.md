# Morse Personal v26 — chatbot tương tác và điều hướng Cài đặt AI

## Thay đổi

- Giai đoạn 2 và 3 không còn hai nút Cài đặt AI riêng. Giữ một nút quản lý quyền chia sẻ AI ở giai đoạn 2.
- Điều hướng đến Cài đặt có `focus=ai-consent` hoặc `focus=ai-chat` giờ cuộn trực tiếp tới phần tương ứng, không bị layout kéo ngược lên đầu trang. Phần đích được focus và tô sáng; vẫn tôn trọng `prefers-reduced-motion`.
- Thêm trang `/chat` — Chatbot luyện Morse. Có thể hỏi đáp bình thường, hoặc luyện trực tiếp trong cùng trang với hai dạng: nhìn tín hiệu đoán ký tự và nhập mã Morse cho ký tự.
- Bài tập chấm trên thiết bị bằng bảng `MORSE` của ứng dụng; không cần API key và vẫn dùng được ngoại tuyến.
- Chatbot gọi Gemini REST `streamGenerateContent` và thêm từng đoạn văn bản vào giao diện khi nhận được, thay vì đợi toàn bộ phản hồi.
- Thêm Cài đặt chatbot: chọn model Gemini, nhập/ẩn/xóa API key và giới hạn đầu ra từ 256 đến 8.192 token.
- Cấu hình chatbot lưu cục bộ trong `localStorage`, không đồng bộ qua kho dữ liệu của ứng dụng. Key được gửi trực tiếp từ trình duyệt tới Google Gemini khi người dùng gửi tin nhắn; không gửi qua API máy chủ của ứng dụng. Vì vậy key không được mã hóa trong trình duyệt: tránh thiết bị công cộng, đặt quota và giới hạn HTTP referrer.
- Thêm mục Chatbot luyện Morse vào menu và liên kết nhanh từ trang Huấn luyện viên.

## Ghi chú vận hành

- Chat cần Internet và Gemini API key. Bài luyện tương tác tại chỗ không cần mạng.
- Model và giới hạn đầu ra trong Cài đặt chỉ áp dụng cho trang Chatbot. Chức năng giải thích/kế hoạch ở giai đoạn 2–3 vẫn dùng endpoint AI máy chủ hiện có.
- Cấu hình model có thể thay đổi theo thời gian; nếu model bị ngừng hoặc key không có quyền, đổi model trong Cài đặt hoặc kiểm tra quyền/quota ở Google AI Studio.

## Xác minh

- `node scripts/check-sfc.mjs`: đạt, 92 tệp Vue.
- `node scripts/typecheck-ts.mjs`: đạt, 61 tệp TypeScript.
- Chưa chạy `npm test`, `nuxt typecheck` hoặc production build vì archive không có `node_modules`/lockfile và Node đang dùng là v22.16.0, thấp hơn yêu cầu trong `package.json` (`^22.22.3`).
