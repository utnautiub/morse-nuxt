# Triển khai Morse Personal trên Vercel: offline + Gemini

## Kiến trúc đã chốt

- Nuxt chạy dạng SPA (`ssr: false`) để giao diện học tập không phụ thuộc SSR.
- Dùng **`npm run build`** để Vercel đóng gói ứng dụng cùng các API trong `server/api` thành Vercel Function. Không dùng `npm run generate` cho bản production có AI vì xuất bản tĩnh sẽ không kèm endpoint Gemini.
- `@vite-pwa/nuxt` + Workbox lưu shell ứng dụng, JS/CSS, biểu tượng và các tài nguyên học cần thiết. Điều hướng client dùng hash; bài học không cần gọi API máy chủ.
- Tiến bộ được lưu bằng IndexedDB trên thiết bị. Khi offline, bài học, trò chơi, bảng mã, phân tích cục bộ và kế hoạch nền vẫn khả dụng.
- Khi chưa có key cá nhân, `/api/ai/coach`, `/api/ai/chat` và `/api/ai/keying` dùng key website ở phía máy chủ. Có thể gọi nhiều lần; không còn quota một lượt theo phiên.
- Khi người dùng nhập key cá nhân ở Cài đặt, model và trần đầu ra mới được mở khóa. Chatbot và tác vụ Huấn luyện viên gọi Gemini trực tiếp từ trình duyệt, không gửi key cá nhân qua backend Morse Personal và không tiêu thụ quota demo của website.
- Các API AI không được lưu cache Service Worker.

## 1. Đưa dự án lên Vercel

1. Đẩy repository lên GitHub, vào Vercel → **Add New → Project** và nhập repository.
2. Để Vercel nhận diện Nuxt tự động. Build Command dùng `npm run build`; không đổi thành `npm run generate`. Vercel hỗ trợ Nuxt và đóng gói các route `server/api` thành Function.
3. Chọn phiên bản Node đáp ứng `engines` trong `package.json` ở **Project Settings → General → Node.js Version**.
4. Thêm biến môi trường ở **Project Settings → Environment Variables**, chọn môi trường Production (và Preview nếu cần), rồi redeploy.

## 2. Biến môi trường

Bắt buộc cho AI ở giai đoạn 2–3 của trang Huấn luyện viên:

- `NUXT_GEMINI_API_KEY`: khóa Gemini API lấy từ Google AI Studio; chỉ lưu phía máy chủ.
- `NUXT_GEMINI_MODEL`: mặc định `gemini-3.5-flash-lite`, model demo tiết kiệm cho câu hỏi ngắn. Người dùng không thể đổi model demo từ giao diện.

Khi chạy demo, giải thích bị giới hạn 256 token, kế hoạch 480 token, nhận xét nhịp phát 320 token và chat 768 token. Mỗi địa chỉ mạng được tối đa 20 lượt AI demo trong một cửa sổ trượt 24 giờ, dùng chung giữa chatbot, giải thích, kế hoạch và nhận xét luyện phát; bộ đếm Upstash được chia sẻ giữa các Vercel Function. Google vẫn có thể áp dụng quota riêng hoặc trả 429. API key cá nhân được lưu trong localStorage và gửi trực tiếp từ trình duyệt đến Google, nên chỉ dùng key riêng, đặt quota/giới hạn HTTP referrer và không lưu trên máy công cộng. Mở [Google AI Studio để tạo key](https://aistudio.google.com/apikey) hoặc xem [hướng dẫn API key chính thức](https://ai.google.dev/gemini-api/docs/api-key).

Cần cấu hình bộ đếm dùng chung để bật AI trên Vercel và kiểm soát lượt gọi giữa nhiều Vercel Function:

- `NUXT_UPSTASH_REDIS_REST_URL`: URL REST của Redis trên Upstash.
- `NUXT_UPSTASH_REDIS_REST_TOKEN`: token REST của cơ sở dữ liệu đó.

Khi chạy local, nếu chưa cấu hình Upstash thì API dùng bộ đếm trong bộ nhớ. Trên Vercel, endpoint AI **sẽ không bật nếu thiếu cả URL lẫn token Upstash** để tránh mở API có chi phí mà không có giới hạn dùng chung. Trước khi bật AI production, cấu hình Upstash và đặt hạn mức tại Google AI Studio. Nếu chỉ đặt một trong hai biến Upstash, API sẽ trả lỗi cấu hình và không gọi mô hình.

Có thể sao chép `.env.example` thành `.env` để chạy local. Không commit `.env`, không dùng tiền tố `NUXT_PUBLIC_` cho khóa/token bí mật.

## 3. Cách gọi AI tiết kiệm

- Model demo: `gemini-3.5-flash-lite`, được Google mô tả là model chi phí thấp/độ trễ thấp cho tác vụ tốc độ cao. Xem [danh sách model](https://ai.google.dev/gemini-api/docs/models) và [bảng giá hiện hành](https://ai.google.dev/gemini-api/docs/pricing), vì giá và hạn mức có thể thay đổi.
- Mức suy luận: `MINIMAL`.
- Giới hạn đầu ra demo: 256 token cho giải thích; 480 token cho kế hoạch JSON tối đa 3 bài; 768 token cho chatbot; 320 token cho nhận xét luyện phát.
- Câu hỏi giải thích giới hạn 600 ký tự; thống kê được lọc và chỉ gửi khi người dùng đồng ý.
- Giới hạn demo: tối đa 20 yêu cầu mỗi IP trong 24 giờ, dùng chung giữa các chức năng AI. API không cache kết quả và không đưa key website về trình duyệt.

Các giới hạn trên không thay thế quota/budget ở Google AI Studio. Sau khi mở công khai, theo dõi mức dùng, đặt quota phù hợp và kiểm tra định kỳ.

## 4. Kiểm tra offline đúng cách

PWA không thể cài cache hoàn chỉnh ở lần đầu mở nếu chưa có mạng. Thử theo trình tự:

1. Deploy bản HTTPS và mở website một lần khi có mạng.
2. Chờ Service Worker cài đặt và hoàn tất precache; kiểm tra Application → Service Workers/Cache Storage trong DevTools.
3. Cài vào Màn hình chính nếu dùng điện thoại. Mở ứng dụng, vào bảng mã, học ký hiệu, trò chơi phản xạ và trang tiến bộ.
4. Bật chế độ máy bay rồi khởi động lại ứng dụng. Các phần học cục bộ phải tiếp tục dùng được.
5. Mở Huấn luyện viên AI khi offline: yêu cầu mạng phải thất bại nhẹ nhàng và gợi ý ngoại tuyến vẫn dùng được. API AI không được trả dữ liệu giả hoặc cache cũ.
6. Bật mạng trở lại, thử AI và xác nhận tiến bộ đã lưu không mất.

Nếu người dùng xóa dữ liệu trình duyệt, dùng trình duyệt khác hoặc chưa từng mở ứng dụng online, cache và dữ liệu IndexedDB có thể chưa tồn tại. PWA không thay thế bản sao lưu của dữ liệu quan trọng.

## 5. Bảo mật và quyền riêng tư

- Khóa Gemini demo và token Redis chỉ nằm trong biến môi trường máy chủ; key cá nhân được giữ trong localStorage và gửi trực tiếp tới Google.
- API yêu cầu `consent: true`, giới hạn body/câu hỏi, lọc thống kê và chỉ gửi dữ liệu tóm tắt.
- Redis key dùng mã băm của địa chỉ IP thay vì lưu địa chỉ IP thô.
- Không gửi toàn bộ lịch sử, tên hoặc email. Không để Gemini tự chấm bài; bảng mã Morse trong ứng dụng là nguồn xác định kết quả.
- Nếu dùng Gemini API Free Tier, hãy đọc chính sách dữ liệu hiện tại của Google. Với người dùng thật, cân nhắc Paid Tier và quyền riêng tư trước khi triển khai.
