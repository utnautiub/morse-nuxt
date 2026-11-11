# Lịch sử hướng dẫn patch theo phiên bản

Tài liệu này gộp các file `PATCH-HUONG-DAN-v*.md` trước đây. Nội dung bên dưới là ghi chú theo thời điểm phát hành, nên giới hạn, hướng dẫn áp dụng hoặc trạng thái kiểm thử có thể khác mã nguồn hiện tại.

## v36 — RAG và công cụ bài tập

# Patch v36 — RAG và công cụ bài tập

## Cách áp dụng

Giải nén ZIP patch vào thư mục gốc project Nuxt hiện tại, giữ nguyên `package.json` và `package-lock.json` hiện có (đặc biệt nếu dependency đã được cập nhật bằng `npm audit fix --force`). Cho phép ghi đè các file ứng dụng có cùng đường dẫn.

## Biến môi trường bổ sung trên Vercel

- `NUXT_UPSTASH_VECTOR_REST_URL`
- `NUXT_UPSTASH_VECTOR_REST_TOKEN`
- `NUXT_RAG_INGEST_TOKEN`
- `NUXT_RAG_EMBEDDING_MODEL=gemini-embedding-001`

Semantic RAG cần thêm API key Gemini server-side (`NUXT_GEMINI_API_KEY`) và Upstash Vector index 768 chiều, metric COSINE. Không đưa bất kỳ secret nào vào biến `NUXT_PUBLIC_*`.

## Build và kiểm tra

```bash
npm install
npm run check
npm run typecheck
npm run build
```

Chỉ chạy các script thật sự tồn tại trong `package.json`. Sau deploy, xem `docs/RAG-ARCHITECTURE-v36.md` để cấu hình index, nạp tài liệu và thực hiện smoke test.

## v38 — cập nhật trang quản trị RAG

# Cập nhật v38 vào project hiện tại

Nếu project hiện tại đã được deploy hoặc đã chạy `npm audit fix --force`, có thể giữ nguyên dependency và chỉ chép đè:

- `app/pages/admin/rag.vue`
- `docs/RAG-ONBOARDING-v38.md`
- `docs/THAY-DOI-TONG-HOP.md` (mục v38)

Không chép đè `package.json` hoặc `package-lock.json` khi không thay đổi dependency. Sau đó chạy:

```bash
npm run check:sfc
npm run check:ts
npm run build
```

Commit và push các file mới để Vercel tạo deployment mới.

## v39 — tour hướng dẫn

# Cách áp dụng patch v39

Patch v39 bổ sung tour hướng dẫn toàn trang và sửa spotlight ở `/admin/rag`.

1. Sao lưu repository hiện tại hoặc commit các thay đổi trước khi chép patch.
2. Giải nén `morse-personal-trainer-v39-patch.zip` vào thư mục gốc project, giữ nguyên đường dẫn thư mục.
3. Không ghi đè `package.json` hoặc `package-lock.json`; patch không yêu cầu thêm dependency mới.
4. Chạy:

   ```bash
   npm run check:sfc
   npm run check:ts
   npm run build
   ```

5. Mở trang chủ và bấm **Tham quan**. Đi qua các bước tổng quan; ở một bước có liên kết **Chi tiết: …**, bấm để mở trang tương ứng và bắt đầu kịch bản chuyên sâu.
6. Ở một trang học/luyện cụ thể, bấm **Hướng dẫn** phía trên nút chatbot để chạy riêng kịch bản của trang đó.
7. Ở `/admin/rag`, chạy lại hướng dẫn và xác nhận các bước cuối (cấu hình biến môi trường/CORS) đặt thẻ hướng dẫn ở bên đối diện mục tiêu, không phủ lên phần được làm nổi bật.
8. Nếu ổn, commit và push lên GitHub để Vercel triển khai.

Nếu `npm run build` lỗi, sửa các lỗi build trước khi triển khai; kiểm tra tĩnh SFC/TypeScript không thay thế cho production build.

## v40 — sửa công thức trong chat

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

## v40.1 — Markdown và ký hiệu Morse trong chat

# Morse Personal v40.1 — Markdown và ký hiệu Morse trong chat

Bản đầy đủ được xây dựng từ Morse Personal v40, áp dụng các cập nhật v40.1 cho renderer chat, prompt AI ở chế độ demo và API key cá nhân, cùng các kiểm thử định dạng.

## Các điểm cập nhật

- Chuẩn hóa các ký hiệu Morse LaTeX phổ biến về Unicode, ví dụ `\\cdot` thành `·` và `$-$` thành `—`.
- Giữ Markdown cho chữ đậm, chữ nghiêng, tiêu đề, danh sách và khối mã.
- Yêu cầu AI ưu tiên ký hiệu Unicode nhưng vẫn dùng Markdown để trình bày câu trả lời.
- Giữ tương thích khi render lịch sử chat cũ đã chứa LaTeX.
- Bổ sung test cho kết hợp giữa Markdown và ký hiệu Morse.

## Kiểm tra trước khi deploy

Trong môi trường đã cài đủ dependency, chạy:

```bash
npm run check:sfc
npm run check:ts
npm run test
npm run build
```

Chỉ deploy khi các lệnh phù hợp với cấu hình project đều thành công. Bản này chưa được xác minh bằng production build trong môi trường đóng gói.

## v41 — cập nhật timeline và nút trợ lý

# Morse Personal v41 — hướng dẫn áp dụng

Patch này dành cho project hiện tại và không bao gồm `package.json` hoặc `package-lock.json`.

## File thay đổi

- `app/types/index.ts`
- `app/utils/morse/timeline.ts`
- `app/composables/useTraining.ts`
- `app/components/training/TrainingMessageCard.vue`
- `app/assets/css/main.css`
- `app/composables/useDraggableFloating.ts` (mới)
- `app/components/ChatLauncher.vue`
- `app/components/PageGuide.vue`
- `app/pages/chat.vue`
- `tests/unit/morse.test.ts`

## Áp dụng

Giải nén ZIP patch vào thư mục gốc project và cho phép ghi đè file trùng tên. Giữ nguyên các dependency hiện tại, đặc biệt nếu đã chạy `npm audit fix --force`.

Sau khi cài dependency, chạy:

```bash
npm run check:sfc
npm run check:ts
npm test
npm run build
```

## Lưu ý về thời lượng

Bảng điện 30 nhóm sẽ có thời lượng gần 11:11 khi dùng 15 chữ/phút, giãn cách ×1/×1 và loại nội dung nhóm 5 ký tự. Nếu ứng dụng web đang dùng tốc độ 25 chữ/phút hoặc giãn cách Farnsworth khác, thời gian vẫn khác theo đúng cấu hình đó.

## v42 — hiệu ứng kỷ niệm 75 năm

# Morse Personal — cập nhật hiệu ứng kỷ niệm 75 năm

## Thay đổi

- Bổ sung biểu trưng Trường Sĩ quan Thông tin vào hiệu ứng chuyển sang palette `Sĩ quan Thông tin`; logo xuất hiện bằng hiệu ứng reveal, ánh sáng và chuyển động 3D nhẹ.
- Hiệu ứng được kích hoạt nhất quán khi đổi palette từ thanh trên cùng hoặc trang Cài đặt.
- Giữ nguyên hiệu ứng số 75, năm 1951–2026 và thông tin ngày truyền thống.
- Đưa nút `Tham quan` / `Hướng dẫn` xuống phía trên bong bóng chatbot ở góc dưới phải. Nút tự căn theo vị trí thực tế của chatbot.
- Đổi khóa lưu vị trí nút hướng dẫn sang v2 để loại bỏ tọa độ cũ gây ghim nút trên đầu màn hình; tính năng kéo thả vẫn được giữ.
- Logo được lưu trong `public/images/anniversary/` và được Workbox precache theo cấu hình PWA hiện tại. Không thêm dependency.

## Kiểm tra

Sau khi cài dependencies, chạy:

```bash
npm run check:sfc
npm run check:ts
npm test
npm run build
```

## v43 — hiệu ứng chào mừng kỷ niệm

# Morse Personal — hiệu ứng chào mừng kỷ niệm 75 năm (v43)

## Thay đổi trong v43

- Khi ứng dụng vừa mở, nếu palette đang được lưu là `signal` (Sĩ quan Thông tin), hiệu ứng logo và kỷ niệm 75 năm sẽ tự chạy một lần cho phiên mở ứng dụng đó.
- Nếu palette đang là Trắng, Kem hoặc Tối, không tự hiện hiệu ứng lúc khởi động.
- Khi người dùng chuyển từ palette khác sang `signal`, hiệu ứng vẫn chạy như trước.
- Không đổi hành vi khi chuyển trang nội bộ; hiệu ứng không tự phát lại trong cùng phiên điều hướng.
- Thời lượng khoảng 2,2 giây; người dùng có thể bấm để bỏ qua.

## Cập nhật

Bản vá chỉ cần ghi đè `app/components/layout/LayoutTopbar.vue` vào thư mục gốc dự án. Bản đầy đủ đã bao gồm tài nguyên logo từ v42.

## Kiểm tra

Chưa chạy được check SFC/typecheck/build trong môi trường đóng gói này do các dependencies của dự án chưa được cài (`typescript` không khả dụng). Cần chạy lại trong môi trường phát triển đã cài dependencies:

```bash
npm run check:sfc
npm run check:ts
npm test
npm run build
```

## v44 — tinh chỉnh hiệu ứng kỷ niệm

# Bản vá v44 — tinh chỉnh hiệu ứng kỷ niệm 75 năm

## Thay đổi

- Bỏ dải chấm/gạch Morse ở phía trên huy hiệu.
- Thêm đĩa nền trắng ngà phía sau phần vòng tròn của logo để tia sét đỏ nổi rõ hơn; ảnh logo gốc vẫn được giữ nguyên.
- Tăng tương phản tên trường bằng viền vàng, nền tối trong suốt, chữ vàng-trắng đậm và ánh sáng nhẹ.
- Tăng kích thước, độ đậm và độ sáng của ngày `11.11.1951 — 11.11.2026`.

## Tệp thay đổi

- `app/components/layout/LayoutTopbar.vue`
- `app/assets/css/main.css`

Logo hiện có ở `public/images/anniversary/logo-tsqtt.png` tiếp tục được sử dụng; không cần thêm thư viện hay dependency.

## v45 — sửa gợi ý ký tự yếu và kế hoạch AI

# Bản vá v45 — sửa gợi ý ký tự yếu và kế hoạch AI

## Cách áp dụng

Giải nén bản vá vào thư mục gốc dự án Morse Trainer v44 và cho phép ghi đè các tệp trùng tên. Sau đó chạy:

```bash
npm run check
npm run build
```

Nếu dự án đang dùng Git, xem lại `git diff` trước khi commit/push.

## Các tệp được cập nhật

- `app/utils/coach/analysis.ts`: chỉ xếp ký tự có độ chính xác dưới 90% vào nhóm cần ôn; nhận diện cả ký tự có một lượt sai, sắp ưu tiên theo độ chính xác, và không tự gán E/T/A/N làm điểm yếu khi đã có dữ liệu.
- `app/pages/coach.vue`: hiển thị kèm số lượt mẫu, gửi danh sách trọng tâm được tính toán sang AI, và chỉ chấp nhận ký tự nằm trong danh sách ưu tiên này.
- `server/api/ai/coach.post.ts`: lọc dữ liệu yếu không hợp lệ trước khi gửi sang model demo, giới hạn danh sách ký tự trọng tâm.
- `app/utils/gemini-personal.ts`: yêu cầu model dùng đúng dữ liệu thống kê thay vì tự chọn ký tự mạnh.
- `tests/unit/coach.test.ts`: thêm kiểm thử hồi quy cho ký tự 0% mới có một lượt và việc loại ký tự mạnh khỏi kế hoạch AI.

## Lưu ý

Ký tự có một lượt đúng/sai vẫn được đưa vào ôn nếu độ chính xác dưới 90%, nhưng giao diện ghi rõ số lượt để người học hiểu đây mới là dấu hiệu sơ bộ. Nên luyện thêm để xác nhận trước khi kết luận chắc chắn.

## v46 — trang giới thiệu, ôn ký tự yếu và nút nổi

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

## v47 — đánh giá chất lượng truy xuất RAG

# Hướng dẫn áp dụng bản vá v47

Bản vá dành cho dự án v46. Hãy commit hoặc sao lưu trước khi ghi đè.

1. Giải nén `morse-personal-trainer-v47-rag-evaluation-patch.zip` vào thư mục gốc dự án v46, giữ nguyên các thư mục `app/`, `server/`, `tests/` và `docs/`.
2. Cho phép ghi đè các tệp trùng tên. Bản vá không gồm `node_modules` và không thay đổi secret triển khai.
3. Trong môi trường Node được dự án hỗ trợ, chạy:

   ```bash
   npm install
   npm run check
   npm run build
   ```

4. Triển khai preview trước. Vào `/admin/rag`, kiểm tra cấu hình dịch vụ và mở tab **Đánh giá & báo cáo**.
5. Kiểm tra 10 nhãn mẫu, chỉnh cụm từ kỳ vọng theo tài liệu đang nạp, chọn K (3/5/8), chạy đánh giá và kiểm tra lỗi từng câu.
6. Xuất Markdown để đọc báo cáo, CSV để phân tích bảng, JSON để lưu lại kết quả chi tiết. Chạy lại các câu bị lỗi trước khi sử dụng số liệu chính thức.
7. Với báo cáo độ tin cậy hoàn chỉnh, đánh giá thủ công thêm các câu trả lời do chatbot sinh theo hướng dẫn `docs/BAO-CAO-DO-TIN-CAY-RAG.md`.

## Cách hiểu kết quả

- Hit@K, Precision@K, MRR@K đo chất lượng truy xuất theo nhãn kiểm thử, không đo trực tiếp độ đúng cuối cùng của câu trả lời AI.
- Điểm RRF là điểm xếp hạng, không phải xác suất hay phần trăm tin cậy.
- Bộ nhãn mặc định là ví dụ khởi đầu; nếu cụm từ kỳ vọng không phản ánh đúng nội dung giáo trình, sửa nhãn trước khi chạy lại.
- Không đưa dữ liệu mẫu vào báo cáo như số đo thật; mọi số liệu phải xuất từ lần chạy thực tế.

## v48 — luyện phát Morse bằng phím Space

# Hướng dẫn áp dụng bản vá v48 — Luyện phát Morse bằng phím Space

Bản vá dành cho dự án v47. Hãy commit hoặc sao lưu trước khi ghi đè.

## Nội dung

- **Lõi phân tích nhịp phát** `app/utils/morse/keying.ts` — hàm thuần túy `analyzeKeying()`: nhận danh sách thời điểm nhấn/nhả, trả về phân loại tích/tà, khoảng nghỉ, lỗi (méo tích, méo tà, nhầm tích/tà, dính, rời, lửng lơ), chữ người nhận đọc được, tốc độ ước lượng, tỷ lệ tà/tích, độ đều, độ trôi nhịp và điểm 0–100. Không cần huấn luyện mô hình, chạy ngay trên thiết bị.
- **Ghi phím** `app/composables/useMorseKey.ts` — bắt phím Space (và chạm/chuột), phát âm báo theo tần số/âm lượng trong Cài đặt, chống nảy phím, tự nhả khi mất tiêu điểm.
- **Timeline** `app/components/morse/MorseKeyTimeline.vue` — dạng sóng vuông thời gian thực (cửa sổ 10 giây) và chế độ xem lại có tô đỏ phần tử lỗi.
- **Trang mới** `app/pages/send.vue` (đường dẫn `/send`, mục "Luyện phát (phím Space)" trong menu).
- Cập nhật: `app/utils/morse/index.ts`, `app/config/navigation.ts`, `app/content/page-guides.ts`, `scripts/stubs/vue-pinia-nuxt.d.ts` (thêm icon `Keyboard`), `tests/unit/keying.test.ts` (21 test).

## Cách áp dụng

1. Giải nén `morse-keying-patch-v48.zip` vào thư mục gốc dự án v47, giữ nguyên cấu trúc thư mục, cho phép ghi đè tệp trùng tên.
2. Chạy:

   ```bash
   npm install
   npm run check
   npm run build
   ```

3. Mở `/send`, bấm **Bắt đầu ghi**, nhấn giữ Space, rồi **Dừng và chấm điểm**.

## Cách hiểu kết quả

- Chuẩn: tà = 3 tích; nghỉ trong chữ = 1; nghỉ giữa chữ = 3; nghỉ giữa từ = 7 (đơn vị = 1 tích **của chính người phát**, không phải tốc độ mục tiêu).
- **Không có văn bản mẫu**: chỉ biết được nhịp. Khoảng nghỉ 1,2 đơn vị giữa hai chữ vẫn hợp lệ về nhịp (người nhận đọc thành một chữ khác), nên hệ thống chỉ gắn *Dính* khi quá ngắn (< 0,65 đơn vị) và *Lửng lơ* khi nằm giữa hai mức hợp lệ.
- **Có văn bản mẫu và số lần nhấn khớp**: biết chắc từng khoảng nghỉ đáng ra là loại nào, nên phân biệt được *Dính*, *Rời* và *Nhầm tích/tà*. Nếu số lần nhấn khác, hệ thống quay về chấm theo nhịp và báo rõ.
- Nghỉ giữa từ kéo dài không bị coi là lỗi.
- Từ 10 lần nhấn trở lên mới coi là đủ mẫu; ít hơn chỉ là nhận xét sơ bộ.
- Độ trễ bàn phím/trình duyệt vài mili-giây là giới hạn của phần cứng; đủ cho luyện tập, không dùng như thiết bị đo.

## Điều chỉnh tên lỗi

Tên hiển thị nằm ở `ISSUE_LABEL` và `GAP_LABEL` trong `app/utils/morse/keying.ts`. Nếu cách gọi "dính/rời/méo" của đơn vị khác với cách hiểu trong bản vá, chỉ cần sửa tại đó.

## Chưa có trong bản vá này

- Chưa lưu kết quả vào lịch sử/tiến bộ và chưa có nhận xét của Gemini cho bài phát.
- Trang tải tệp mp3 để đọc timeline và chấm.

## v49 — nhận xét AI, lịch sử luyện phát và chấm âm thanh

# Hướng dẫn áp dụng bản vá v49 — Nhận xét AI, lịch sử luyện phát và chấm tệp âm thanh

Bản vá **chồng lên v48** (cần áp dụng v48 trước). Hãy commit hoặc sao lưu trước khi ghi đè.

## Nội dung

### A. Nhận xét AI và lịch sử cho bài phát bằng phím Space
- `app/utils/keying-coach.ts` — module thuần túy dùng chung client/server: `summarizeKeying()` (bản tóm tắt tối thiểu gửi AI), `sanitizeKeyingSummary()` (lọc lại phía máy chủ), `localKeyingAdvice()` (lời khuyên ngoại tuyến), `buildKeyingRecord()` (bản ghi lịch sử).
- `server/api/ai/keying.post.ts` — endpoint nhận xét, dùng lại cơ chế sẵn có: giới hạn tần suất, xác nhận đồng ý, một lượt demo mỗi phiên, xử lý lỗi Gemini như `coach.post.ts`.
- `app/utils/gemini-personal.ts` — thêm `requestPersonalKeying()` cho người dùng nhập API key cá nhân (gọi thẳng từ trình duyệt).
- `server/utils/ai-usage.ts` — thêm loại tính năng demo `keying`.
- `app/stores/keyingHistory.ts` — lịch sử bài phát (bản ghi loại `keying` trong kho offline, đồng bộ như các bản ghi khác).
- Giao diện: `MorseKeyingResultPanel.vue` (điểm, chỉ số, lỗi, nút lưu), `MorseKeyingCoachCard.vue` (gợi ý ngoại tuyến và nút "Nhờ AI nhận xét"), `MorseKeyingHistoryCard.vue` (lịch sử và xu hướng điểm). `send.vue` được chuyển sang dùng các component này.

### B. Chấm tệp âm thanh (mp3/wav/ogg/m4a)
- `app/utils/morse/audio-keying.ts` — xử lý tín hiệu: tự dò tần số âm (300–1500 Hz), tách đường bao, ngưỡng thích ứng theo từng đoạn 1 giây (chịu được pha-đinh), nội suy thời điểm nhấn/nhả, trả về `KeyMark[]` để dùng lại `analyzeKeying()`.
- `app/pages/audio.vue` — trang `/audio`: tải tệp, hiển thị chất lượng tín hiệu, dạng sóng đồng bộ với trình phát, bấm vào sóng hoặc nút ▶ cạnh lỗi để nghe lại đúng đoạn.
- `MorseKeyTimeline.vue` — thêm con trỏ phát, bấm để tua, tự cuộn theo, bỏ đoạn im lặng dài ở đầu.
- Cập nhật: `app/config/navigation.ts` (mục "Chấm tệp âm thanh"), `app/content/page-guides.ts`, `scripts/stubs/vue-pinia-nuxt.d.ts` (thêm icon `FileAudio`).
- Test: `tests/unit/audio-keying.test.ts` (10), `tests/unit/keying-coach.test.ts` (9).

## Cách áp dụng

```bash
# giải nén morse-keying-patch-v49.zip vào thư mục gốc dự án (đã có v48), cho phép ghi đè
npm run check
npm run build
```

Không cần cấu hình thêm: AI dùng chung khóa `geminiApiKey` / `geminiModel` sẵn có.

## Quyền riêng tư

- **Âm thanh không rời khỏi thiết bị.** Giải mã và phân tích đều chạy trong trình duyệt.
- Nhận xét AI chỉ gửi **bản tóm tắt số liệu** (tốc độ, tỷ lệ tà/tích, số lỗi theo loại, tối đa 6 vị trí lỗi, tối đa 5 điểm gần nhất). **Không gửi** âm thanh, tên tệp, văn bản mẫu, chữ đã giải mã hay thời điểm thô. Máy chủ lọc lại lần nữa và từ chối nếu dữ liệu sai dạng.
- Chỉ gửi khi người dùng đã đồng ý (cùng cơ chế "Quyền AI" của trang Huấn luyện viên). Lời khuyên ngoại tuyến luôn có, không cần mạng.
- Lịch sử chỉ lưu bản ghi gọn (điểm, tốc độ, số lỗi…), không lưu âm thanh hay văn bản.

## Giới hạn đã kiểm chứng

Mô phỏng âm thanh tổng hợp (sóng sin biên độ 0,5, nhiễu trắng, tốc độ 13–27 nhóm/phút):
- Nhiễu đến σ = 0,6 (lớn hơn cả biên độ tín hiệu): đọc đúng 10/10 lần, sai số độ dài tín hiệu trung bình khoảng 1–2 ms.
- Nhiễu σ = 0,9: không giải mã được; trang báo chất lượng kém/không thấy tín hiệu thay vì chấm sai.
- Nhiễu thuần (không có tín hiệu): bị loại, không tạo kết quả giả.
- Pha-đinh chậm (mức tín hiệu dao động khoảng 3 lần) vẫn đọc đúng.

**Chưa kiểm chứng với bản ghi vô tuyến thật.** Âm thanh tổng hợp là sóng sin sạch tần số cố định; bản ghi thật có thể trôi tần số, nhiều đài chồng nhau, hoặc nhiễu xung. Nếu gặp, hãy nhập tần số âm thủ công. Khi có vài tệp thật, nên dùng chúng để chỉnh các ngưỡng trong `AUDIO_KEYING_LIMITS`.

Các giới hạn khác:
- Tệp tối đa 10 MB và chỉ phân tích 3 phút đầu (trình duyệt giải mã cả tệp vào RAM).
- Một tệp chỉ nên có một đài/một tần số. Tệp có nhiều đài cùng lúc chưa được hỗ trợ.
- Độ chính xác thời gian của tệp mp3 phụ thuộc bộ giải mã của trình duyệt (khoảng vài ms).

## Chưa làm / gợi ý tiếp theo

- Chưa kiểm tra giao diện trên trình duyệt thật (sandbox không có mạng để chạy Nuxt); mới qua `tsc strict`, `check-sfc` và test đơn vị. Hãy thử `/send` và `/audio` bằng một tệp mp3 thật.
- Đưa lịch sử luyện phát vào trang Tiến bộ và Huấn luyện viên (`coach.post.ts`) để kế hoạch luyện tập tính đến lỗi phát.
- Nhận diện nhiều đài trong một tệp (tách theo tần số).

## v50 — nâng giới hạn phân tích tệp âm thanh

# Hướng dẫn áp dụng bản vá v50 — Nâng giới hạn tệp âm thanh lên 100 MB / 30 phút

Bản vá **chồng lên v49** (cần áp dụng v48 và v49 trước).

## Thay đổi

| | Trước | Sau |
|---|---|---|
| Dung lượng tệp tối đa | 10 MB | **100 MB** |
| Thời lượng phân tích tối đa | 3 phút | **30 phút** (tệp dài hơn bị cắt ở phút thứ 30, kèm cảnh báo) |

Các tệp thay đổi:
- `app/utils/morse/audio-keying.ts` — `defaultMaxSeconds` từ 180 lên 1800.
- `app/pages/audio.vue` — giới hạn mới; **giải mã ở 11,025 kHz** thay vì tần số mặc định của máy; thông báo cho tệp lớn.
- `app/components/morse/MorseKeyTimeline.vue` — **chỉ vẽ phần đang nhìn thấy** và thích ứng tỷ lệ theo độ dài bài.
- `tests/unit/audio-keying.test.ts` — thêm 2 test: tệp 30 phút và tệp vượt 30 phút.

## Vì sao không chỉ đổi con số

1. **Bộ nhớ khi giải mã.** Trình duyệt giải mã cả tệp vào RAM bằng số thực 32-bit. Tệp 30 phút stereo ở 48 kHz chiếm khoảng 700 MB, dễ làm treo tab, nhất là trên điện thoại. Âm Morse nằm dưới 3 kHz nên trang giờ yêu cầu trình duyệt giải mã thẳng ở 11,025 kHz, còn khoảng 160 MB (cộng thêm khoảng 80 MB bản đơn kênh khi phân tích). Nếu trình duyệt không hỗ trợ mức này, trang tự quay về cách cũ.
2. **Vẽ timeline.** 30 phút có hàng chục nghìn tín hiệu; vẽ hết một lúc sẽ giật. Timeline giờ chỉ vẽ vùng đang nhìn thấy (cộng lề) và cập nhật theo nấc cuộn 200 px. Bài dài được nén tỷ lệ (30 phút ≈ 108 nghìn px), vẫn bấm để nghe và con trỏ phát vẫn tự cuộn theo.

## Số liệu đo trong sandbox (Node, âm thanh tổng hợp, nhiễu trắng)

Bài 29,8 phút, 5.508 tín hiệu:
- Tách tín hiệu: khoảng 0,8 giây. Chấm điểm: khoảng 0,1 giây. Đọc đúng toàn bộ nội dung.
- Thuật toán không phải điểm nghẽn. Thời gian chờ thực tế chủ yếu là bước **giải mã của trình duyệt**, phụ thuộc máy.

## Chưa kiểm chứng

- **Chưa đo được `decodeAudioData` trên trình duyệt thật** với tệp 100 MB hoặc 30 phút (sandbox không có trình duyệt). Trên máy yếu hoặc điện thoại, tệp lớn có thể mất vài chục giây hoặc báo lỗi; khi đó trang hiện thông báo gợi ý cắt ngắn tệp. Hãy thử một tệp lớn thật trên cả máy tính và điện thoại.
- Việc vẽ timeline theo vùng nhìn thấy chưa được kiểm tra trực quan; mới qua kiểm tra tĩnh. Nếu thấy khoảng trắng nhấp nháy khi cuộn nhanh, tăng `MARGIN_PX` trong `MorseKeyTimeline.vue`.
- 100 MB là giới hạn dung lượng tệp, không phải đảm bảo mọi tệp 100 MB đều giải mã được: tệp wav không nén dài 10 phút đã khoảng 100 MB nên vẫn nằm trong giới hạn thời lượng, còn mp3 nén cao có thể dài hơn 30 phút và sẽ bị cắt ở phút thứ 30.

## v51 — sửa giải mã và cải tiến trình phát/timeline

# Hướng dẫn áp dụng bản vá v51 — Sửa giải mã tệp âm thanh, trình phát mới, timeline có nhãn lỗi, lối vào menu

Bản vá **chồng lên v50** (cần áp dụng v48, v49, v50 trước).

```bash
# giải nén morse-keying-patch-v51.zip vào thư mục gốc dự án, cho phép ghi đè
npm run check && npm run build
```

## 1. Lỗi đọc ra `TEEET TEEET TEET TTEE TT…` (đã tái hiện và sửa)

**Nguyên nhân.** Bộ giải mã lấy độ dài *tích* làm thước đo khoảng nghỉ. Khi người phát có tích ngắn mà khoảng nghỉ trong chữ dài hơn 2 lần tích (hoặc kiểu Farnsworth), mọi khoảng nghỉ trong chữ bị coi là ranh giới chữ, nên chữ bị chẻ thành từng tín hiệu. Chuỗi rác thực chất là các chữ thật (`TEET`=X, `TTEE`=Z, `TT`=M, `TTE`=G, `E`, `TEEE`=B…). Bảng mã **đã có** `=` (`-...-`); lỗi nằm ở bước tách chữ, không phải thiếu mã. Bộ tách tín hiệu từ âm thanh vẫn chính xác (lệch khoảng 1 ms).

**Cách sửa** (`app/utils/morse/keying.ts`): gom nhóm chính các khoảng nghỉ (ngắn, vừa, dài) trên thang logarit rồi tách chữ/từ theo ranh giới giữa các nhóm, thay vì theo độ dài tích. Đơn vị nghỉ riêng được ước lượng độc lập; tỷ lệ tích ÷ nghỉ được báo ở "Nhận xét kỹ thuật". Có chế độ **"Theo nhịp chuẩn"** (cách cũ) để chọn tay nếu cần. Ít hơn 8 khoảng nghỉ thì tự dùng cách cũ để tránh đoán bừa.

Đo trên mô phỏng (nhóm 5 chữ cái, 5 chữ số, 3 chữ cái; 20 bài mỗi ô): kiểu **chuẩn, tích ngắn/nghỉ dài, Farnsworth, tích dài/nghỉ ngắn** đều đúng 20/20 ở nhịp lệch ±10% và ±20%, và 19–20/20 ở ±30%; cách cũ đúng 0/20 với mọi kiểu không chuẩn.

## 2. Tách tín hiệu từ âm thanh bền hơn (`audio-keying.ts`)

Mỗi tín hiệu tự đo ở **nửa biên độ đỉnh của chính nó** (không theo đỉnh chung), kèm lấp chỗ trũng hẹp do nhiễu và dung sai thích ứng theo chất lượng tín hiệu. Kết quả: chịu được **pha-đinh** (mức tín hiệu lên xuống ~8 dB), cạnh tín hiệu rất mềm (60 ms) và tích rất ngắn (40 ms). Đổi lại, ở mức nhiễu cực đoan (nhiễu lớn hơn biên độ tín hiệu, σ = 0,6) còn 9/10 thay vì 10/10; đến σ = 0,4 vẫn 10/10.

## 3. Giao diện

- **Lối vào:** menu "Luyện tập" của desktop (nhóm mới "PHÁT VÀ CHẤM TÍN HIỆU"), tiêu đề trang, và hàng thẻ thứ hai ở trang chủ. Lý do trước đây không thấy: thanh trên cùng của desktop (`LayoutTopbar.vue`) có danh sách tự viết riêng, không đọc `NAV`; menu điện thoại thì đã có.
- **Trình phát tùy chỉnh** `MorseAudioPlayer.vue`: nút phát/dừng, lùi/tiến 5 giây, tốc độ 0,5×–1,5×, âm lượng, thanh tiến trình kéo được và có **vạch đỏ/vàng đánh dấu vị trí lỗi**, bàn phím (←/→/Home/End).
- **Thanh vàng không chạy khi bấm vào timeline:** do sự kiện `seeked` đang được gắn vào hàm *dừng* vòng cập nhật. Trình phát mới chỉ dừng khi thật sự tạm dừng/hết bài.
- **Timeline** (`MorseKeyTimeline.vue`): nhãn lỗi cụ thể (Dính, Rời, Méo tích, Méo tà, Nhầm, Lửng lơ) ngay trên chỗ lỗi, **chữ đã giải mã nằm dưới sóng**, trục thời gian, chú giải, con trỏ phát màu hổ phách (cố định, không phụ thuộc chủ đề). Bố cục tách thành hàm thuần túy `timeline-layout.ts` có test.
- **Thẻ "Nội dung đọc được"** `MorseDecodedText.vue`: mỗi chữ là một ô kèm mã tích/tà; ô đỏ có lỗi nhịp; bấm một ô để nghe đúng chữ đó; nút chép nội dung.
- Trang `/audio`: vùng thả tệp thu gọn khi đã có tệp, thanh thiết lập dính bên cạnh, chọn cách tách chữ, "Chi tiết kỹ thuật" (tích/tà/nghỉ tính bằng ms). Trang `/send`: phím Space vẽ như phím thật, chỉ báo ĐANG GHI, hướng dẫn 3 bước.

## 4. Nhãn lỗi: khi nào có "Dính", "Rời", khi nào chỉ "Lửng lơ"

- **Không có văn bản mẫu:** hệ thống không biết người phát *định* nghỉ giữa chữ hay trong chữ, nên khoảng nghỉ nằm giữa hai nhóm chỉ được gắn **Lửng lơ** (không đoán bừa). Chỉ khoảng nghỉ ngắn hơn hẳn nhóm "nghỉ trong chữ" mới chắc chắn là Dính.
- **Có văn bản mẫu và số tín hiệu khớp:** phân biệt chắc chắn **Dính / Rời / Nhầm tích-tà**. Nếu muốn thấy các nhãn này, hãy nhập văn bản mẫu vào ô thiết lập; có thể nhập sau khi đã tải tệp, hệ thống chấm lại ngay.
- Lỗi độ dài (Méo tích, Méo tà) luôn hiện, không cần văn bản mẫu.

## Đã kiểm chứng và chưa kiểm chứng

Đã kiểm chứng: tái hiện đúng chuỗi lỗi trên âm thanh tổng hợp; sửa xong đọc đúng; 139 test (138 đạt; `rag-admin` lỗi do sandbox thiếu gói `h3`, có sẵn ở bản gốc); `tsc strict` và `check-sfc` sạch; markup SVG của timeline được dựng lại từ cùng hàm bố cục và xem bằng Chromium (nhãn, chữ, trục, con trỏ hiển thị đúng, không chồng nhau).

**Chưa kiểm chứng:**
- **Tệp thật của bạn.** Tôi chưa có tệp, nên mới tái hiện được kiểu lỗi qua mô phỏng. Nếu tệp vẫn đọc sai, mở "Chi tiết kỹ thuật" trên trang `/audio` và gửi lại các con số (tích, tà, nghỉ trong chữ, cách tách chữ), hoặc thử đổi "Cách tách chữ" và nhập tần số âm thủ công.
- **Các trang Vue chạy thật trên trình duyệt** (sandbox không chạy được Nuxt): bố cục tổng thể, trình phát, hành vi thanh vàng. Các kiểm tra mới là tĩnh và đơn vị.
- `decodeAudioData` với tệp lớn trên máy yếu/điện thoại (đã nêu ở v50).
- Âm thanh vô tuyến thật nhiều đài chồng nhau, trôi tần số: chưa hỗ trợ.