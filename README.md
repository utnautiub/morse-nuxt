# Morse Personal

Morse Personal là ứng dụng web/PWA tiếng Việt dành cho việc tra cứu, học, nghe, phát và luyện nhận diện mã Morse. Ứng dụng ưu tiên chạy tại thiết bị: các bài học, bài luyện, thống kê và dữ liệu cá nhân có thể dùng ngoại tuyến sau khi tài nguyên PWA đã được tải về. Chatbot AI và những chức năng gọi API cần kết nối mạng.

## Chức năng theo trang

| Đường dẫn | Chức năng |
|---|---|
| `/` | Trang giới thiệu dạng cuộn, có thể nghe mẫu A–D, thử một lượt nhận diện tín hiệu và xem tổng quan tiến độ. Bài thử trên trang này không ghi vào lịch sử cá nhân. |
| `/code` | Tra cứu bảng mã chữ cái, chữ số và dấu câu; lọc theo loại, tìm bằng ký tự hoặc chuỗi chấm-gạch, nghe từng ký tự hoặc phát cả danh sách đang lọc. |
| `/learn` | Học theo ba tab: nghe và xem mã, luyện nghe/nhận diện, ôn ký tự yếu. Có thể chọn nhóm ký tự và dùng cài đặt âm thanh chung. |
| `/reflex` | Trò chơi nghe một tín hiệu rồi trả lời bằng bàn phím hoặc bàn phím chạm trên điện thoại. Hỗ trợ tốc độ cố định/thích ứng, chữ cái/chữ số/dấu câu, đếm ngược tự động hoặc tùy chỉnh, gợi ý Morse, giải thích lượt sai và lưu kết quả. |
| `/send` | Luyện phát bằng phím Space hoặc chạm giữ. Hiển thị dạng sóng trực tiếp, chấm nhịp tích/tà và khoảng nghỉ; có thể cung cấp văn bản mẫu, chỉnh tốc độ mục tiêu/độ nghiêm ngặt, lưu lịch sử và xem nhận xét ngoại tuyến hoặc yêu cầu AI. |
| `/audio` | Tải âm thanh Morse để phân tích ngay trong trình duyệt, xem nội dung giải mã, dạng sóng, chất lượng/tần số tín hiệu và vị trí lỗi; phát/tua đến đoạn cần nghe lại. Giới hạn và định dạng chấp nhận được hiển thị tại giao diện. Âm thanh không được tải lên máy chủ ứng dụng. |
| `/train/speed` | Luyện thu theo tốc độ, tùy chọn tăng tốc từ mức đầu đến mức đích. |
| `/train/farnsworth` | Luyện theo Farnsworth: giữ tốc độ phát phần tử, kéo giãn khoảng cách giữa ký tự/nhóm để người học có thời gian nhận diện. |
| `/train/koch` | Học Koch theo nhóm ký tự tăng dần; tăng mức khi đạt ngưỡng chính xác. Có thể mở bài với nhóm ký tự được yêu cầu từ lộ trình hoặc Huấn luyện viên. |
| `/train/adaptive` | Tạo bản điện thiên về ký tự yếu dựa trên kết quả đã lưu; giảm dần mức ưu tiên khi độ chính xác tăng. |
| `/exam` | Chọn bài thi cơ bản hoặc nâng cao. |
| `/exam/basic` | Bài thi 30 chữ cái rồi 30 chữ số, tốc độ trong dải cơ bản, có tạm dừng/tiếp tục và bảng điện kết quả. |
| `/exam/advanced` | Bài thi cùng cấu trúc ở dải tốc độ nâng cao. Chỉ lưu bài khi hoàn thành cả hai đợt. |
| `/exam/standard` | Thi chuẩn như bản gốc: 2 bản điện mẫu + bản chính thức 50 nhóm chữ, rồi số (số tắt), có đầu điện, nhập phiếu trong 30 phút, chấm theo nhóm. |
| (trang luyện thu) | Tùy chọn **Viết chữ bằng tay (Beta)**: nghe xong ký tự nào viết ký tự đó, nét chữ bay xuống bảng điện. |
| `/write` | **Beta.** Luyện thu viết chữ: nghe Morse và viết tay từng ký tự vào ô; tự chấm hoặc nhờ AI đọc chữ viết. |
| `/exam/stats` | Tổng hợp số bài thi, độ chính xác trung bình/tốt nhất, lịch sử từng bài và các ký tự/cặp thường nhầm. |
| `/progress` | Biểu đồ theo khoảng thời gian, lịch sử phiên luyện, chuỗi ngày, thời gian, độ chính xác, tốc độ tốt nhất, ký tự yếu, mục tiêu và tóm tắt thống kê thi. |
| `/plans` | Tạo/sửa/xóa lộ trình cá nhân tối đa 8 bước; từng bước chọn phương pháp, thời lượng, ký tự tập trung và mục tiêu. Kế hoạch AI đã lưu là chỉ đọc. |
| `/coach` | Huấn luyện viên ba phần: phân tích tiến bộ trên thiết bị, giải thích ký tự/cặp nhầm, tạo kế hoạch luyện nền hoặc nhờ AI cá nhân hóa. Kết quả có thể chuyển trực tiếp thành bài luyện. |
| `/chat` | Chatbot hỏi đáp về Morse và ứng dụng, có lịch sử hội thoại trên thiết bị, Markdown an toàn, phản hồi AI streaming, nút trợ giúp nhanh và bài tập tự chấm “Đoán ký tự”/“Gõ mã Morse”. Bài tập tự chấm không cần AI và được tính vào tiến độ. |
| `/settings` | Quản lý tốc độ, âm lượng, âm sắc, cách phát, hồ sơ/nhiễu, preset, mục tiêu, giao diện, cài đặt AI và quyền chia sẻ dữ liệu. Các tham số dùng chung giữa những trang luyện. |
| `/help` | Câu hỏi thường gặp và hướng dẫn sử dụng các khu vực trong ứng dụng. |
| `/admin/rag` | Khu vực quản trị riêng, không có trong menu công khai. Dùng token server để quản lý tài liệu RAG, kiểm thử truy xuất và xuất báo cáo đánh giá. |

Các trang học/luyện có hướng dẫn theo từng khu vực; trang chủ có tour tổng quan. Trên màn hình nhỏ, thanh điều hướng dưới cung cấp lối tắt tới bảng mã, phản xạ, học, luyện và tiến bộ. Nút trợ lý nổi có thể mở chat mini ngoài trang `/chat`.

## Âm thanh và bài luyện

- Bộ phát dùng Web Audio, xây timeline Morse theo tốc độ, khoảng nghỉ và loại bản điện. Các thiết lập chung có thể dùng profile âm thanh, nhiễu và ngẫu nhiên hóa để mô phỏng điều kiện nghe khác nhau.
- Trang luyện thu tạo bản điện ngẫu nhiên, hỗ trợ nhiều nhóm ký tự, hiển/ẩn đáp án, phát lại, chuyển bài, đọc nội dung bằng giọng thiết bị và chấm câu trả lời với căn chỉnh thống kê.
- Có thể xuất gói ZIP gồm MP3 và đáp án. Mã hóa MP3 được đóng gói cùng ứng dụng; tài nguyên PWA cần được tải/cập nhật trước để xuất khi ngoại tuyến.
- Phím tắt trong trang luyện: `Space` phát/dừng, `R` phát lại, `Enter` tạo và phát bản điện mới, `Esc` dừng, mũi tên trái/phải chuyển bản điện, `Ctrl+Enter` chấm bài. Một số phím điều chỉnh tốc độ.
- Bài thi và trò chơi phản xạ lưu phiên sau khi hoàn tất; các lần luyện thu được ghi sau khi chấm. Thống kê được tổng hợp từ các phiên này.

## Dữ liệu, quyền riêng tư và ngoại tuyến

- Cài đặt, lộ trình và phiên luyện được lưu cục bộ; kho IndexedDB là nơi lưu bản ghi đồng bộ. Lịch sử chat được giữ trong `localStorage` của trình duyệt.
- Đồng bộ giữa thiết bị là tùy chọn, qua máy chủ đồng bộ trong `backend/sync-server`; cần cấu hình và mã đồng bộ tương ứng. Dữ liệu cá nhân không tự rời thiết bị chỉ vì ứng dụng có chatbot.
- Phân tích tiến bộ và kế hoạch cơ bản của Huấn luyện viên chạy trên thiết bị. Chỉ khi người dùng bật quyền AI và gửi yêu cầu, ứng dụng mới gửi câu hỏi cùng bản tóm tắt thống kê tối thiểu; không gửi toàn bộ lịch sử luyện hay thông tin định danh.
- Bài tập tự chấm, bộ phát Morse, luyện thu, thi và xử lý tệp âm thanh không cần Gemini. AI, truy xuất tri thức từ xa và đồng bộ qua mạng cần kết nối tương ứng.
- PWA cache shell, mã JavaScript/CSS, icon và audio để sử dụng ngoại tuyến. Service worker báo có phiên bản mới thay vì tự tải lại giữa lúc đang luyện. API `/api/` luôn yêu cầu mạng và không được trả shell offline thay thế.

## Công nghệ và cấu trúc

- Nuxt 4, Vue 3, TypeScript, Pinia, Tailwind CSS 4, `@lucide/vue` và `@vite-pwa/nuxt`/Workbox.
- Ứng dụng chạy client-side (`ssr: false`) và bật hash routing để phù hợp với cả hosting tĩnh. Bản có API AI cần triển khai dạng Nuxt server, ví dụ Vercel.
- `app/pages/`: route và ghép giao diện.
- `app/components/`: UI dùng chung và giao diện theo chức năng (Morse, học, luyện, thi, tiến bộ, chat, cài đặt).
- `app/composables/`: trạng thái và hành vi Vue như phát Morse, luyện tập, bàn phím, PWA, dữ liệu đồng bộ.
- `app/stores/`: cài đặt, phiên luyện và trạng thái ứng dụng dùng chung.
- `app/utils/`: logic TypeScript cho Morse, âm thanh, thống kê, AI, lưu trữ, tệp và RAG; các module logic thuần có unit test.
- `app/config/` và `app/content/`: menu, phương pháp luyện, nội dung trợ giúp và tour hướng dẫn.
- `server/api/` và `server/utils/`: endpoint AI, tìm kiếm/nhập kho tri thức và tích hợp dịch vụ server-side.
- `backend/sync-server/`: máy chủ đồng bộ tùy chọn.
- `public/audio/`, `public/icons/`, `public/images/`: tài nguyên âm thanh và giao diện.
- `tests/unit/`: kiểm thử logic Morse, âm thanh, thống kê, đồng bộ, chat và các tiện ích.
- `scripts/`: checker SFC/TypeScript và công cụ hỗ trợ dự án.
- `docs/`: kiến trúc, phát triển, triển khai, RAG và hướng dẫn vận hành.

Luồng phụ thuộc chính: trang → component → composable/store → utility và kho dữ liệu. Component không truy cập trực tiếp Web Audio hoặc IndexedDB; dùng composable/store tương ứng. Logic trong `app/utils/` được tổ chức để có thể kiểm thử độc lập khi không cần API Vue.

## Chạy dự án

Yêu cầu Node.js theo `package.json`: `^22.22.3 || ^24.15.0 || >=26.0.0`.

```bash
npm install
npm run dev
```

Ứng dụng phát triển mặc định tại `http://localhost:3000`.

| Lệnh | Mục đích |
|---|---|
| `npm run dev` | Chạy Nuxt dev server. |
| `npm run check` | Chạy unit test, kiểm tra kiểu TypeScript trong app và kiểm tra tĩnh Vue SFC. |
| `npm run check:ts` | Kiểm tra TypeScript bằng script/stub của repository. |
| `npm run check:sfc` | Kiểm tra Vue SFC. |
| `npm run typecheck` | Chạy `nuxt typecheck`, bao gồm kiểu template khi dependency phù hợp đã cài. |
| `npm run test` | Chạy unit test bằng `tsx`. |
| `npm run build` | Tạo build production Nuxt và API server. |
| `npm run generate` | Tạo bản static; không có API server AI. |
| `npm run preview` | Xem thử build Nuxt. |
| `npm run serve:static` | Phục vụ `.output/public` qua máy chủ đồng bộ tích hợp. |

Triển khai bản có AI bằng `npm run build`; không dùng `npm run generate` nếu cần endpoint AI/server.

## AI và kho tri thức RAG

- Nếu không nhập API key cá nhân, chatbot, Huấn luyện viên và nhận xét luyện phát dùng endpoint demo phía server. Mỗi địa chỉ IP có tối đa 20 lượt demo trong cửa sổ trượt 24 giờ, dùng chung giữa các chức năng; Google có thể áp dụng quota riêng. Trên Vercel cần cấu hình Upstash Redis để bộ đếm dùng chung giữa các instance.
- API key cá nhân, model và giới hạn đầu ra được quản lý trong Cài đặt. Key cá nhân được gọi trực tiếp từ trình duyệt tới nhà cung cấp; không chuyển key qua server Morse Personal.
- Các biến cấu hình server gồm `NUXT_GEMINI_API_KEY`, `NUXT_GEMINI_MODEL`, `NUXT_UPSTASH_REDIS_REST_URL`/`NUXT_UPSTASH_REDIS_REST_TOKEN` (quota dùng chung), `NUXT_UPSTASH_VECTOR_REST_URL`/`NUXT_UPSTASH_VECTOR_REST_TOKEN` (tìm kiếm vector), `NUXT_RAG_EMBEDDING_MODEL`, `NUXT_RAG_INGEST_TOKEN` và nhóm `NUXT_R2_*` cho file gốc.
- RAG có nội dung lõi để dự phòng; khi cấu hình Gemini Embedding và Upstash Vector, tìm kiếm có thể kết hợp ngữ nghĩa với từ khóa. Điểm xếp hạng chỉ phục vụ sắp xếp, không phải xác suất đúng.
- `/admin/rag` yêu cầu `NUXT_RAG_INGEST_TOKEN` cho các API quản trị. Có thể tải PDF/DOCX/TXT/Markdown hoặc dán nội dung, lập chỉ mục, thử câu hỏi, chạy đánh giá Hit@K/Precision@K/MRR@K và xuất Markdown/CSV/JSON. File gốc có thể được lưu trên bucket Cloudflare R2 riêng tư.
- Mọi secret phải ở runtime server, không đặt trong `runtimeConfig.public` hoặc biến `NUXT_PUBLIC_*`. Xem `docs/TRIEN-KHAI-AI.md`, `docs/RAG-ADMIN-v37.md`, `docs/RAG-ARCHITECTURE-v36.md` và `docs/BAO-CAO-DO-TIN-CAY-RAG.md` trước khi triển khai AI/RAG.

## Tài liệu thay đổi theo phiên bản

Lịch sử hướng dẫn patch từ v36 đến v51 (bao gồm v40.1) đã được gộp tại [`PATCH-HUONG-DAN-TONG-HOP.md`](PATCH-HUONG-DAN-TONG-HOP.md), sắp xếp theo phiên bản. Đây là ghi chú lịch sử, có thể mô tả trạng thái ở thời điểm phát hành; khi áp dụng cho mã hiện tại, ưu tiên source code và tài liệu triển khai hiện hành.

Xem [Thuyết minh dự án Morse Personal](docs/THUYET-MINH-DU-AN.md) để đọc mô tả mục tiêu, đối tượng phục vụ, chức năng, tính mới, cách các khu vực bổ trợ nhau và giới hạn hiện tại.

Lịch sử thay đổi sản phẩm từ v7 đến v47 được tóm lược theo phiên bản tại [docs/THAY-DOI-TONG-HOP.md](docs/THAY-DOI-TONG-HOP.md).
