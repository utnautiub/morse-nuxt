# Morse — Không gian tự học và phản xạ cá nhân

## Cập nhật v39 — hướng dẫn theo từng trang

- Thêm nút **Tham quan** nhỏ phía trên chatbot AI. Tại trang chủ, hướng dẫn đi qua từng khu vực chính; mỗi mục có đường dẫn **Chi tiết** để mở tour riêng của trang đó.
- Các trang bảng mã, học ký hiệu, phản xạ, thi, thống kê, phương pháp luyện, lộ trình, huấn luyện viên, chatbot, tiến bộ, cài đặt và trợ giúp có kịch bản hướng dẫn riêng.
- Sửa định vị spotlight trong quản trị RAG: thẻ hướng dẫn được chuyển sang phía đối diện vùng cần làm nổi bật khi có đủ không gian, và được giới hạn trong màn hình ở các bước cấu hình cuối.
- Kiểm tra tĩnh: 97 tệp Vue, 67 tệp TypeScript và 55 điểm neo hướng dẫn đạt. Chưa xác nhận Nuxt production build hoặc tương tác trên trình duyệt thật trong môi trường đóng gói.
- Chi tiết: [`docs/THAY-DOI-v39.md`](docs/THAY-DOI-v39.md); áp dụng bản vá: [`PATCH-HUONG-DAN-v39.md`](PATCH-HUONG-DAN-v39.md).

## Cập nhật v34 — sửa cache PWA trên Vercel

- Sửa revision của HTML shell `/`: mỗi deployment dùng commit SHA (hoặc build timestamp) để Workbox nhận ra HTML đã thay đổi. Tránh giữ HTML cũ trong precache trong khi các chunk JS đã đổi, một nguyên nhân phù hợp với lỗi mở lại web bị trắng màn hình.
- Thêm `vercel.json` để HTML gốc, `sw.js` và manifest được revalidate, đồng thời đặt `Service-Worker-Allowed: /` cho service worker.
- Hướng dẫn xóa cache Service Worker cũ một lần, deploy lại và kiểm thử offline tại [`docs/VERCEL-OFFLINE-CACHE-v34.md`](docs/VERCEL-OFFLINE-CACHE-v34.md).
- Chưa xác nhận production build hoặc kiểm thử trên domain Vercel trong môi trường đóng gói; cần thực hiện sau khi push bản sửa.


## Cập nhật v30

- Giới hạn chatbot vào mã Morse và kỹ năng liên quan; câu ngoài phạm vi được xử lý tại thiết bị, đồng thời API demo chặn ở máy chủ trước khi gọi mô hình.
- Câu hỏi thường gặp về tư thế ngồi, cầm manip và nhịp chấm–gạch được trả lời cục bộ kèm minh họa SVG; tra mã của một ký tự cũng không gọi AI. Các hướng dẫn này không tiêu lượt demo hay token cá nhân.
- Thêm nút hướng dẫn nhanh; AI chỉ được gọi khi cần giải thích linh hoạt. Context tối đa 6 tin nhắn gần nhất, giới hạn độ dài mỗi tin, prompt ngắn hơn và demo tối đa 256 token.
- Giữ nguyên streaming cho câu trả lời AI và luyện Morse tự chấm ngay trên thiết bị.
- Chi tiết: [`docs/THAY-DOI-v30.md`](docs/THAY-DOI-v30.md).

## Cập nhật v28

- Tách hai chế độ dùng AI: demo do website chi trả và cá nhân dùng API key riêng.
- Chế độ demo dùng `gemini-3.5-flash-lite`, giới hạn đầu ra ngắn và cho một lượt thành công ở mỗi chức năng (giải thích lỗi, kế hoạch, chatbot) trong phiên trình duyệt.
- Lượt demo được kiểm soát ở máy chủ; khi triển khai nhiều instance cần cấu hình Upstash Redis để áp dụng quota thống nhất. API key website chỉ được cấu hình ở biến môi trường server.
- Khi có API key cá nhân trong Cài đặt, người dùng mới mở được lựa chọn model và giới hạn đầu ra. Key cá nhân gọi thẳng Google từ trình duyệt, áp dụng quota của Google và không tiêu thụ lượt demo.
- Thêm link trực tiếp để đọc hướng dẫn và tạo API key trong Google AI Studio.
- Chi tiết: [`docs/THAY-DOI-v28.md`](docs/THAY-DOI-v28.md).

## Cập nhật v22

- Chuyển “Phát đầu bản điện” thành cài đặt toàn cục, dùng thống nhất giữa các phương pháp luyện và modal cài đặt nhanh.
- Thêm “Ẩn bản điện khi bắt đầu phát”. Khi ẩn, cả băng ký hiệu và nội dung bản điện đều không hiển thị; nút “Hiện” mở modal xác nhận, có thể chọn lưu để những lần luyện sau không tự ẩn nữa.
- Khi bắt đầu phát ở trang luyện, giao diện chuyển ngay sang bố cục tập trung: bảng nhập nằm ở vùng chính, thẻ phát thu gọn ở cột bên cạnh trên desktop; trên mobile thẻ phát gọn ở trên bảng nhập. Không cần cuộn xuống để tới ô nhập; ô nhóm đầu tiên tự nhận tiêu điểm.
- Thu gọn kích thước băng Morse trên mobile để dấu mở đầu “=” không bị cắt ở mép; hỗ trợ chế độ ký hiệu compact.
- Kiểm tra tĩnh: 90 tệp `.vue`, 59 tệp `.ts` và CSS đều qua checker nội bộ. Chưa xác nhận Nuxt production build hoặc thao tác trên thiết bị thật do môi trường thiếu dependency đầy đủ.

## Cập nhật v20

- Mặc định bảng màu mới là **Sĩ quan Thông tin**; cỡ chữ mặc định 100%. Lựa chọn đã lưu của người dùng vẫn được tôn trọng.
- Cỡ chữ điều chỉnh cả nút mở dropdown và các lựa chọn trong menu; tần số tone có đúng 5 mốc nhanh ở vùng trung tâm: 600, 700, 800, 900 và 1000 Hz.
- Tự bật “Phát đầu bản điện” mặc định trong các phương pháp luyện, đồng thời di trú tùy chọn cũ một lần để người dùng có thể tắt lại sau đó.
- Sửa vị trí tô ký tự đang phát để dùng chỉ số nguồn zero-based, tránh tô trước một ký tự.
- Đầu ra âm thanh chỉ là MP3. Bộ mã hóa được đóng gói cùng ứng dụng; nếu chunk cục bộ chưa sẵn sàng, ứng dụng báo lỗi rõ ràng và không tạo WAV thay thế.
- Mặc định lịch sử hiển thị 5 bản ghi mỗi trang; bổ sung tùy chọn phát số tắt tại các luồng có thể phát chữ số như bảng mã, gõ-nghe, học, luyện, Koch, phản xạ và đợt chữ số của bài thi. Mã trực quan cũng theo cùng tùy chọn.
- Chi tiết: [`docs/THAY-DOI-v20.md`](docs/THAY-DOI-v20.md).

## Cập nhật v15

- Thêm khu vực thi riêng: thi cơ bản (15–45 chữ/phút, mặc định 15) và thi nâng cao (45–250 chữ/phút, mặc định 65).
- Mỗi bài gồm hai đợt: 30 chữ cái rồi 30 chữ số; người thi nghe tín hiệu, nhập bằng bàn phím và đáp án tự điền vào bảng điện. Có thể tắt hiệu ứng điền ký tự.
- Thêm thống kê thi riêng ở `/exam/stats`, lưu kết quả sau khi hoàn thành đủ hai đợt và hỗ trợ xem ký tự/cặp nhầm nhiều.
- Chuẩn hóa nút điều khiển phát, tạm dừng, tiếp tục và dừng bằng `MorseTransportControls`.
- Kiểm tra tĩnh sau cập nhật: 88 tệp `.vue` và 54 tệp `.ts` đạt các checker nội bộ; chưa xác nhận production build do môi trường không có đầy đủ dependency.
- Chi tiết thay đổi: [`docs/THI-KIEM-TRA.md`](docs/THI-KIEM-TRA.md).

## Cập nhật v14

- Thanh điều hướng nổi chỉ render trên màn hình hẹp; ở desktop không còn xuất hiện dải menu kiểu điện thoại.
- Trò chơi phản xạ hỗ trợ đếm ngược mặc định bật, chọn theo tốc độ hoặc tùy chỉnh số giây. Mốc tự động thay đổi theo tốc độ hiện hành.
- Ký tự sai trong băng bản điện chỉ mở bảng giải thích khi người dùng di chuột, focus hoặc chạm vào ký tự đó. Bảng giải thích hiển thị ký tự đúng, mã Morse của hai lựa chọn và vị trí khác biệt.
- Bàn phím mobile được sắp xếp theo số hàng ký tự thực tế, giảm khoảng trống không cần thiết; vẫn dành ít nhất 40% chiều cao vùng nhìn cho dock và đặt băng bản điện ngay phía trên.
- Bài luyện theo đề xuất AI giữ giới hạn ký tự trong cả trò chơi phản xạ và các bài luyện; kết quả cuối bài có thể chuyển sang Huấn luyện viên để đánh giá tiếp.
- Chi tiết thay đổi và trạng thái kiểm tra: [`docs/THAY-DOI-v14.md`](docs/THAY-DOI-v14.md).

Ứng dụng web **offline-first (PWA)** dành cho người tự học Morse: học ký hiệu, luyện Koch/Farnsworth, trò chơi phản xạ âm thanh, luyện thông minh theo ký tự yếu, tự kiểm tra và theo dõi tiến bộ cá nhân. Chạy trên iPhone/iPad, Android, Windows và macOS; có thể cài vào màn hình chính và ưu tiên dùng ngoại tuyến.

Công nghệ: **Nuxt 4** (SPA, `ssr: false`) · Vue 3 `<script setup lang="ts">` · **Pinia** · **Tailwind CSS 4** · component kiểu **shadcn-vue** (`app/components/ui`) · `@lucide/vue` · `@vite-pwa/nuxt` (Workbox).

## Trạng thái kiểm thử — đọc trước khi dùng

Bản hiện tại có ba giai đoạn Huấn luyện viên, cùng trang `/chat` để hỏi đáp và luyện Morse theo tương tác. Phân tích/kế hoạch nền và bài luyện trong chatbot không cần mạng. Khi chưa có key cá nhân, mỗi chức năng AI có một lượt demo dùng key phía máy chủ; khi nhập key cá nhân, chatbot streaming và tác vụ huấn luyện gọi Gemini trực tiếp từ trình duyệt.

| Kiểm tra | Kết quả trong môi trường tạo gói |
|---|---|
| Vue SFC | 95 tệp `.vue` — kiểm tra tĩnh không phát hiện vấn đề cú pháp/template. |
| TypeScript trong app | 64 tệp `.ts` đạt kiểm tra strict bằng khai báo tối thiểu cho Vue/Pinia/Nuxt/Lucide. Đây chưa thay thế `nuxt typecheck`. |
| API và streaming | Đã bổ sung quota demo theo phiên/chức năng phía máy chủ và endpoint streaming demo; chưa xác nhận gọi Gemini thật qua trình duyệt. |
| Unit test | `npm test` chưa chạy được vì dependency `tsx` không có trong môi trường. |
| Nuxt production build / trình duyệt | Chưa xác nhận: cài dependency bị hết thời gian trong môi trường này và Node tại đây là v22.16.0, thấp hơn ngưỡng khai báo trong `package.json`. |

Gói source không kèm `package-lock.json` cũ vì nó không còn khớp với các phiên bản dependency đã cập nhật. Hãy chạy `npm install` trên máy phát triển để tạo lockfile mới trước khi chạy `npm ci` hoặc deploy.

## Bắt đầu

```bash
npm install            # tự chạy `nuxt prepare`
npm run dev            # http://localhost:3000
npm run check          # test logic + kiểm tra kiểu .ts + kiểm tra tĩnh .vue
npm run typecheck      # vue-tsc (cần chạy lần đầu để phát hiện lỗi kiểu trong .vue)
npm run build          # build production Nuxt + API server cho Vercel
# npm run generate     # chỉ dùng cho bản static không kèm API AI
```

Yêu cầu Node.js theo trường `engines` trong `package.json` (Node 22.22.3 trở lên thuộc nhánh 22, hoặc 24.15.0 trở lên thuộc nhánh 24).

## Cấu trúc thư mục

```
app/
├── app.vue                     Gốc: <NuxtLayout><NuxtPage/></NuxtLayout>
├── assets/css/main.css         Tailwind 4 + biến màu (sáng/tối) kiểu shadcn
├── layouts/default.vue         Khung: thanh bên, thanh trên, thanh dưới (mobile), banner, hộp thoại
├── pages/                      Định tuyến theo tệp (chỉ ghép component, không chứa logic)
│   ├── index.vue (giới thiệu dạng scroll) · learn.vue · reflex.vue · practice.vue · progress.vue · settings.vue · help.vue
│   ├── train/[variant].vue     speed | farnsworth | koch | adaptive
│   ├── coach.vue              Huấn luyện viên cá nhân, 3 giai đoạn
│   ├── chat.vue               Chatbot luyện Morse, bài tập tại chỗ và phản hồi streaming
│   ├── exam/index.vue          Chọn cấp độ thi
│   ├── exam/[mode].vue         basic | advanced (30 chữ cái + 30 chữ số)
│   └── exam/stats.vue          Thống kê thi riêng
├── components/
│   ├── ui/                     Thành phần cơ bản kiểu shadcn-vue (Button, Card, Slider, Dialog…)
│   ├── layout/                 Sidebar, Topbar, BottomNav, Drawer, Banners, StatusLine, PageHead
│   ├── morse/                  Thành phần riêng của Morse: Glyph, Tape, MessageView, TrendChart…
│   ├── training/ learn/ exam/ progress/ settings/ practice/ home/    Component theo từng màn hình
├── composables/                Logic có trạng thái: useTraining, useExam, useMorsePlayer, useHotkeys, usePwa…
├── stores/                     Pinia: settings (cài đặt chung), sessions (lịch sử + thống kê)
├── utils/                      Logic thuần TypeScript (không phụ thuộc Vue) — có test
│   ├── morse/                  Bảng mã, dòng thời gian phát, căn chỉnh bài thu, nhóm ký tự học
│   ├── messages/               Loại bản điện, khung = … +
│   ├── audio/                  Web Audio: phát, nhiễu, hồ sơ thực chiến, ghi MP3, đọc giọng nói
│   ├── stats/                  Thống kê, chuỗi ngày, luyện thích ứng
│   ├── coach/                  Phân tích tiến bộ cục bộ, kế hoạch luyện và kiểm tra đầu ra AI
│   ├── db/                     Kho IndexedDB offline + đồng bộ nền
│   └── files/                  ZIP, lưu tệp
├── config/                     Dữ liệu cấu hình: menu, chức năng trang chủ, chế độ thi, tiêu đề
├── content/help.ts             Nội dung trang Trợ giúp
├── plugins/                    db.client.ts (mở kho trước khi hiển thị), theme.client.ts
├── types/index.ts              Kiểu dữ liệu dùng chung
└── lib/utils.ts                cn() (clsx + tailwind-merge)
backend/
└── sync-server/                Máy chủ đồng bộ dữ liệu cá nhân bằng mã (Node, không cần cài gói)
public/audio, public/icons      Giọng đọc A–Z/0–9, nhiễu thực tế, biểu tượng ứng dụng
scripts/check-sfc.mjs           Kiểm tra tĩnh .vue
scripts/typecheck-ts.mjs        Kiểm tra kiểu .ts khi chưa cài Nuxt (kèm scripts/stubs)
tests/unit/                     Unit test cho tầng logic, thống kê và huấn luyện viên AI
docs/                           Tài liệu
```

## Quy ước chính

- **Trang mỏng, component nhỏ, logic ở composable/util.** Màn hình phức tạp có một composable giữ trạng thái (`useTraining`, `useExam`) trả về `reactive(...)`; các component con nhận nó qua prop `t`/`e` và chỉ hiển thị.
- **Tự động import**: không cần `import` cho `ref/computed`, composable, store và mọi hàm trong `app/utils/**` (qua các `index.ts`). Kiểu (`type`) thì phải `import type` tường minh.
- **Component**: `components/ui/*` đăng ký không tiền tố (`<Button>`, `<Card>`); các thư mục khác lấy tên thư mục làm tiền tố (`components/morse/MorseTape.vue` → `<MorseTape>`).
- **Dữ liệu người dùng** đi qua `useSyncedRecord(id, type, mặcĐịnh)` hoặc store; không ghi thẳng `localStorage` cho dữ liệu cần đồng bộ.

Xem `docs/PHAT-TRIEN.md` (công thức nâng cấp), `docs/KIEN-TRUC.md`, `docs/TRIEN-KHAI.md`, `docs/LO-TRINH.md`, `docs/TU-REACT-SANG-NUXT.md`.

## Huấn luyện viên AI và Chatbot

Mở `/coach` để xem phân tích tiến bộ cục bộ, nhận giải thích và tạo kế hoạch luyện thích ứng. Mở `/chat` để trò chuyện và luyện từng câu ngay trong giao diện. Phân tích và kế hoạch cơ bản chạy không cần mạng. Kết nối mô hình ngôn ngữ là tùy chọn, yêu cầu endpoint Nitro/server API và các biến môi trường trong `.env.example`. Trên Vercel dùng `npm run build`, không dùng `npm run generate` cho bản có AI.

Xem [hướng dẫn triển khai AI](docs/TRIEN-KHAI-AI.md) trước khi cấu hình khóa API hoặc triển khai production.

## Triển khai Vercel + offline + Gemini

Xem hướng dẫn tại [`docs/TRIEN-KHAI-AI.md`](docs/TRIEN-KHAI-AI.md). Các biến bắt buộc là `NUXT_GEMINI_API_KEY` và `NUXT_GEMINI_MODEL=gemini-3.5-flash-lite`; cần cấu hình `NUXT_UPSTASH_REDIS_REST_URL` và `NUXT_UPSTASH_REDIS_REST_TOKEN` để bật quota demo trên Vercel. PWA cache phần học cục bộ; endpoint AI luôn đi mạng và không cache.

## Cập nhật v17

- Modal dùng chung toàn ứng dụng (`useSystemDialog` + `SystemDialogHost`) cho xác nhận, thông báo và nhập nhanh; đã thay hộp `window.confirm` của bài thi.
- Lịch sử tiến bộ có phân trang và lựa chọn số bản ghi/trang.
- Trang `/plans` phân biệt lộ trình do người dùng tạo (có thể sửa) và kế hoạch AI (chỉ đọc); lộ trình lưu offline trong kho dữ liệu hiện có.
- Luyện thu có tùy chọn “thu nước chảy”: băng ghi chỉ chốt ký tự trước khi tín hiệu tiếp theo bắt đầu; trò chơi phản xạ và bài thi vẫn trả lời tức thời.
- Xem `docs/THAY-DOI-v17.md` để biết chi tiết.


## Thay đổi gần nhất
- [v18: Bảng thu theo nhóm và xử lý trạng thái nút AI](docs/THAY-DOI-v18.md)


## Cập nhật v19

- Tách riêng kết quả “Giải thích trên thiết bị” và “Trợ lý AI”; nội dung của một luồng không ghi đè kết quả luồng còn lại.
- Câu hỏi nêu trên hai ký tự được giải thích ngoại tuyến ngắn gọn theo một cặp, kèm nút chuyển sang AI để phân tích toàn bộ khi người dùng đồng ý chia sẻ.
- Các cặp thường nhầm trong Huấn luyện viên hiển thị mã bằng `MorsePattern` chung thay vì chuỗi chấm-gạch viết thô.
- Thêm ngưỡng phản hồi tham chiếu theo tốc độ mục tiêu, mặc định lấy từ tốc độ cài đặt; ngưỡng có sàn 1.500 ms.
- Xem `docs/THAY-DOI-v19.md` để biết cách hoạt động và công thức ngưỡng.

## Xuất MP3 khi ngoại tuyến

Bộ mã hóa MP3 dùng `@breezystack/lamejs` và được đóng gói thành chunk JavaScript nội bộ, không tải từ CDN. Cấu hình Workbox precache các tệp `.js` trong build (bao gồm chunk mã hóa) và giới hạn kích thước precache ở 5 MiB. Người dùng cần mở/cài hoặc cập nhật PWA khi có mạng để trình duyệt tải và lưu phiên bản tài nguyên mới; sau đó việc tạo ZIP chứa MP3 và đáp án được thực hiện ngay trên thiết bị. Nếu chunk chưa được lưu hoặc cache bị xóa, ứng dụng báo lỗi và không tạo tệp WAV thay thế.

`@breezystack/lamejs` được phát hành theo LGPL-3.0. Khi phân phối ứng dụng, cần giữ thông báo bản quyền/giấy phép đi kèm và tuân thủ các điều kiện của giấy phép thư viện.

## Cập nhật giao diện v23

- Điều khiển **Tốc độ phát** có thêm các mức chọn nhanh: 15, 40, 75, 125 và 180 chữ/phút.
- Mức được chọn sẽ được đánh dấu trực quan và áp dụng ngay cho cài đặt chung.
- Các mức nằm ngoài giới hạn của bộ điều khiển cụ thể sẽ tự ẩn; màn hình điều chỉnh tốc độ trong bài luyện tăng tốc giữ bộ nút riêng vì chúng còn thiết lập dải tăng tốc.


## Cập nhật v29 — Chatbot toàn cục và sửa quyền AI

- Sửa nút quyền chia sẻ AI: gắn `SystemDialogHost` vào layout để hộp xác nhận thực sự hiển thị và lưu lựa chọn bật/tắt. Chuyển mục quyền chia sẻ xuống cuối thẻ Cấu hình AI.
- Thêm nút nổi Trợ lý Morse trên mọi trang. Có thể nhập câu hỏi nhanh ở bất kỳ đâu; gửi sẽ mở `/chat` và bắt đầu phản hồi streaming, mở rộng giữ lại nội dung đã nhập.
- Bài luyện Morse không còn thêm câu hỏi/đáp án cục bộ thành các tin nhắn trùng trong transcript; kết quả được giữ tại thẻ bài luyện. Bỏ dòng chữ mã Morse trùng với hình vẽ tín hiệu.
- Câu trả lời của trợ lý hiển thị Markdown an toàn (tiêu đề, đoạn văn, danh sách, in đậm, mã nội tuyến, khối mã và trích dẫn), vẫn cập nhật theo từng phần khi streaming.
- Kiểm tra tĩnh: `node scripts/check-sfc.mjs` và `node scripts/typecheck-ts.mjs` đạt. Chưa xác minh production build vì dependencies của project chưa được cài trong môi trường kiểm tra.
- Chi tiết: `docs/THAY-DOI-v29.md`.

## Chatbot Morse v31

Bản v31 bổ sung ô chat mini sử dụng được khi thu nhỏ ở các trang khác, lưu và chọn lại lịch sử trò chuyện trên thiết bị, đồng thời tách hình minh họa tư thế ngồi/cầm manip thành asset độc lập trong `public/images/morse/`. Xem `docs/THAY-DOI-v31.md` để biết chi tiết.

## Quản lý kho tri thức RAG (v37)

Trang quản trị tài liệu nằm tại `/admin/rag`. Trang được bảo vệ bằng `NUXT_RAG_INGEST_TOKEN` ở mọi API quản trị; không đưa token hoặc R2 credentials vào frontend. R2 giữ file gốc, Upstash Vector giữ embedding và chunks, Gemini Embedding tạo vector.

Xem hướng dẫn triển khai và CORS cho R2 tại [`docs/RAG-ADMIN-v37.md`](docs/RAG-ADMIN-v37.md). Sau khi cập nhật dependency, chạy `npm install` để đồng bộ lockfile; sau đó chạy `npm run check`, `npm run typecheck`, `npm run build`.

## v40.1 — Chat Markdown / Morse symbols

Bản cập nhật v40.1 giữ nguyên khả năng định dạng Markdown trong câu trả lời chatbot, đồng thời chuẩn hóa các ký hiệu Morse LaTeX phổ biến sang Unicode và yêu cầu model ưu tiên ký hiệu Unicode cho nội dung mới. Xem `PATCH-HUONG-DAN-v40.1.md` và `docs/CHAT-MARKDOWN-FIX-v40.md`.
