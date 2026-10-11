# Từ bản React sang Nuxt

Bản React (thư mục `morse-trainer/`, đã chạy thử đầy đủ) là tham chiếu hành vi. Bảng đối chiếu để dò lỗi khi so sánh hai bản:

| Bản React (`src/`) | Bản Nuxt (`app/`) |
|---|---|
| `morse.js`, `messages.js`, `profiles.js`, `stats.js` | `utils/morse`, `utils/messages`, `utils/audio/profiles.ts`, `utils/stats` (thêm kiểu TypeScript) |
| `audio.js` | `utils/audio/*` (giọng đọc và nhiễu tải từ `public/audio/*.mp3` thay vì nhúng base64) |
| `db.js`, `sync.js` | `utils/db/idb.ts`, `utils/db/sync.ts` + `composables/useSyncedRecord.ts` |
| `settings.jsx` (context) | `stores/settings.ts` (Pinia) + `components/settings/*` |
| `hooks.js` (`useMorsePlayer`, `useSpeaker`, `useHotkeys`) | `composables/useMorsePlayer.ts`, `useSpeaker.ts`, `useHotkeys.ts` |
| `training.jsx` | `composables/useTraining.ts` + `components/training/*` + `pages/train/[variant].vue` |
| `exam.jsx` | `composables/useExam.ts` + `components/exam/*` + `pages/exam/[mode].vue` |
| `learn.jsx` | `components/learn/*`, `components/practice/PracticeView.vue`, `pages/learn.vue`, `pages/practice.vue` |
| `progress.jsx` | `components/progress/*`, `pages/progress.vue`, `components/morse/MorseTrendChart.vue` |
| `ui.jsx`, `parts.jsx`, `style.css` | `components/ui/*`, `components/morse/*`, Tailwind + `assets/css/main.css` |
| `pwa.js`, `public/sw.js` | `composables/usePwa.ts` + `@vite-pwa/nuxt` (Workbox) |

## Khác biệt có chủ đích

- Đường dẫn: `#/speed` → `/train/speed`, `#/self` → `/exam/self`… (hash routing vẫn bật, nên địa chỉ thực là `/#/train/speed`).
- Giọng đọc/nhiễu là tệp riêng trong `public/audio` (precache bởi service worker), không còn nhúng base64 vào JS.
- Trang “Kết quả” cũ đã gộp vào “Tiến bộ” (như bản React sau cùng).

## Các chỗ cần kiểm tra đầu tiên khi chạy thật

1. `@vite-pwa/nuxt`: `$pwa.needRefresh` / `updateServiceWorker` (tên thuộc tính theo tài liệu; nếu khác, sửa ở `composables/usePwa.ts` — đã truy cập an toàn bằng `?.`).
2. Tên icon lucide (`ChartLine`, `CircleHelp`, `House`…): đổi theo phiên bản `lucide-vue-next` đang cài nếu thiếu.
3. `imports.dirs: ['utils/*/index.ts', 'stores']` và `components` trong `nuxt.config.ts`: nếu Nuxt cảnh báo trùng tên import, bỏ các tệp con khỏi `index.ts`.
4. Lớp Tailwind 4 dùng giá trị số tùy ý (`min-h-22`, `max-w-295`, `bg-destructive/8`…): nếu một lớp không có tác dụng, thay bằng giá trị tương đương `[...]`.
5. Hành vi `defineModel` với ô nhập tự lọc ký tự: các ô cần lọc dùng `<input>` thuần (xem `LearnQuizTab`, `ExamGroupGrid`) để tránh lệch trạng thái.
