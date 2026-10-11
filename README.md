# Huấn luyện thu tín hiệu báo Morse — Nuxt 4

Ứng dụng web **offline-first (PWA)** luyện thu Morse: Koch, Farnsworth, luyện thông minh theo ký tự yếu, hồ sơ nhiễu thực chiến, tự kiểm tra, thi, thống kê tiến bộ. Chạy trên iPhone/iPad, Android, Windows, macOS; cài vào màn hình chính; dùng khi không có mạng.

Công nghệ: **Nuxt 4** (SPA, `ssr: false`) · Vue 3 `<script setup lang="ts">` · **Pinia** · **Tailwind CSS 4** · component kiểu **shadcn-vue** (`app/components/ui`) · `lucide-vue-next` · `@vite-pwa/nuxt` (Workbox).

## ⚠ Trạng thái kiểm thử — đọc trước khi dùng

Dự án này được viết trong môi trường **không có mạng**, nên chưa từng được `npm install` / `nuxt dev` / `nuxt build` ở nơi viết. Cụ thể:

| Phần | Đã làm | Chưa làm |
|---|---|---|
| Logic `app/utils/**` (Morse, âm thanh, thống kê, kho offline, đồng bộ, ZIP) | Kiểm tra kiểu TypeScript `strict` + **30 test chạy đạt** (`npm test`) | — |
| `composables/`, `stores/`, `config/`, `plugins/` (54 tệp `.ts` gồm cả `utils`) | `tsc` strict với khai báo Vue/Pinia tối thiểu (`npm run check:ts`); đã thử cố ý đưa lỗi vào để chắc chắn bước này bắt được | Chưa kiểm tra với kiểu thật của Vue/Pinia/Nuxt |
| Giao diện Vue (93 tệp `.vue`) | Kiểm tra tĩnh bằng `scripts/check-sfc.mjs` (cú pháp, thẻ đóng/mở, biến trong template, component tồn tại, import đúng tệp) | **Chưa biên dịch bằng Vue/Nuxt, chưa chạy trong trình duyệt, chưa có e2e** |
| Cấu hình `nuxt.config.ts`, phiên bản gói trong `package.json`, API của `@vite-pwa/nuxt` | Viết theo tài liệu | Chưa cài thử |

Bản **React** (`morse-trainer/`) là bản tham chiếu đã chạy thử đầy đủ trong trình duyệt (offline, đồng bộ, thi, mobile) — dùng nó để so hành vi khi gặp lỗi. Việc đầu tiên khi nhận dự án này: chạy các lệnh dưới đây và sửa các lỗi nhỏ (nếu có) mà trình biên dịch báo.

## Bắt đầu

```bash
npm install            # tự chạy `nuxt prepare`
npm run dev            # http://localhost:3000
npm run check          # test logic + kiểm tra kiểu .ts + kiểm tra tĩnh .vue
npm run typecheck      # vue-tsc (cần chạy lần đầu để phát hiện lỗi kiểu trong .vue)
npm run generate       # tạo .output/public — thư mục tĩnh để đưa lên máy chủ HTTPS
```

Yêu cầu: Node.js 20 trở lên.

## Cấu trúc thư mục

```
app/
├── app.vue                     Gốc: <NuxtLayout><NuxtPage/></NuxtLayout>
├── assets/css/main.css         Tailwind 4 + biến màu (sáng/tối) kiểu shadcn
├── layouts/default.vue         Khung: thanh bên, thanh trên, thanh dưới (mobile), banner, hộp thoại
├── pages/                      Định tuyến theo tệp (chỉ ghép component, không chứa logic)
│   ├── index.vue · learn.vue · practice.vue · progress.vue · settings.vue · help.vue
│   ├── train/[variant].vue     speed | farnsworth | koch | adaptive
│   └── exam/[mode].vue         self | basic | advanced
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
│   ├── audio/                  Web Audio: phát, nhiễu, hồ sơ thực chiến, ghi MP3/WAV, đọc giọng nói
│   ├── stats/                  Thống kê, chuỗi ngày, luyện thích ứng
│   ├── db/                     Kho IndexedDB offline + đồng bộ nền
│   └── files/                  ZIP, lưu tệp
├── config/                     Dữ liệu cấu hình: menu, chức năng trang chủ, chế độ thi, tiêu đề
├── content/help.ts             Nội dung trang Trợ giúp
├── plugins/                    db.client.ts (mở kho trước khi hiển thị), theme.client.ts
├── types/index.ts              Kiểu dữ liệu dùng chung
└── lib/utils.ts                cn() (clsx + tailwind-merge)
backend/
├── sync-server/                Máy chủ đồng bộ bằng mã (Node, không cần cài gói) — đã kiểm thử
└── unit-server/                Máy chủ đơn vị: tài khoản, lớp, giao bài thi — API đã kiểm thử, chưa nối vào app
public/audio, public/icons      Giọng đọc A–Z/0–9, nhiễu thực tế, biểu tượng ứng dụng
scripts/check-sfc.mjs           Kiểm tra tĩnh .vue
scripts/typecheck-ts.mjs        Kiểm tra kiểu .ts khi chưa cài Nuxt (kèm scripts/stubs)
tests/unit/                     30 test cho tầng logic
docs/                           Tài liệu
```

## Quy ước chính

- **Trang mỏng, component nhỏ, logic ở composable/util.** Màn hình phức tạp có một composable giữ trạng thái (`useTraining`, `useExam`) trả về `reactive(...)`; các component con nhận nó qua prop `t`/`e` và chỉ hiển thị.
- **Tự động import**: không cần `import` cho `ref/computed`, composable, store và mọi hàm trong `app/utils/**` (qua các `index.ts`). Kiểu (`type`) thì phải `import type` tường minh.
- **Component**: `components/ui/*` đăng ký không tiền tố (`<Button>`, `<Card>`); các thư mục khác lấy tên thư mục làm tiền tố (`components/morse/MorseTape.vue` → `<MorseTape>`).
- **Dữ liệu người dùng** đi qua `useSyncedRecord(id, type, mặcĐịnh)` hoặc store; không ghi thẳng `localStorage` cho dữ liệu cần đồng bộ.

Xem `docs/PHAT-TRIEN.md` (công thức nâng cấp), `docs/KIEN-TRUC.md`, `docs/TRIEN-KHAI.md`, `docs/LO-TRINH.md`, `docs/TU-REACT-SANG-NUXT.md`.
