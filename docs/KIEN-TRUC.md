# Kiến trúc

```
 pages/*.vue ──► components/** ──► composables (useTraining, useExam, …) ──► stores (Pinia) ──► utils/** (logic thuần)
                                                                                      │
                                                                      utils/db (IndexedDB + đồng bộ nền)  ◄──►  backend/sync-server
 Service worker (@vite-pwa/nuxt / Workbox) lưu toàn bộ app + âm thanh để mở khi mất mạng
```

## Quy tắc phụ thuộc

- `utils/**` **không import Vue/Nuxt** (trừ `lib` DOM/Web Audio): chạy được bằng Node để kiểm thử. Mọi thứ cần phản ứng (reactive) nằm ở `composables/` và `stores/`.
- Component không gọi Web Audio hay IndexedDB trực tiếp: đi qua composable/store.
- Trang (`pages/`) chỉ ghép component và đặt tiêu đề.

## Mô hình dữ liệu (`app/utils/db/idb.ts`)

Mọi dữ liệu cá nhân là **bản ghi** trong IndexedDB, đồng thời có bản sao trong bộ nhớ để đọc đồng bộ:

```ts
{ id, type, data, updatedAt, deleted, dirty }   // dirty = 1: chưa đồng bộ lên máy chủ
```

| `id` | `type` | Nội dung |
|---|---|---|
| `settings`, `settings-default` | pref | Cài đặt chung / bộ mặc định (`FACTORY` trong `stores/settings.ts`) |
| `presets`, `goals`, `names`, `last-page` | pref | Cấu hình đã lưu, mục tiêu cá nhân, bảng tên chữ cái, mục đang học |
| `tr-speed`, `tr-farnsworth`, `tr-koch`, `tr-adaptive` | pref | Tham số từng phương pháp luyện (có mức Koch) |
| `s:<ts>:<rand>` | session | Một lần luyện/thi |

Một `session`: `{ ts, mode, cpm, groups, n, correct, wrong, missed, acc, sec, per: {A:[n,đúng]}, conf: {A:{B:số lần}}, profile }`. Thống kê ký tự yếu, biểu đồ, chuỗi ngày… **tính lại từ danh sách session** (`stores/sessions.ts`), nên chỉ cần đồng bộ session.

Lớp Vue: `useSyncedRecord(id, type, mặcĐịnh)` (như `ref`, tự ghi và tự nhận bản từ máy chủ), `useSessionsStore()`.

## Đồng bộ (`app/utils/db/sync.ts` ↔ `backend/sync-server`)

`POST /api/sync` với header `X-Sync-Code`:

```json
→ { "device": "d1x…", "since": 12, "records": [ {id,type,data,updatedAt,deleted}, … ] }
← { "seq": 15, "records": [ …các bản ghi có seq > since… ] }
```

Xung đột: bản có `updatedAt` lớn hơn thắng. Session có id duy nhất nên không ghi đè nhau. Đồng bộ sau mỗi thay đổi (trễ 2 giây), khi có mạng trở lại, khi mở lại ứng dụng, mỗi 60 giây. Test: `tests/unit/sync.test.ts` (máy chủ giả).

## Âm thanh (`app/utils/audio`)

`buildTimeline()` (morse/timeline.ts) tạo danh sách xung `{s, d}` và vị trí từng ký tự; `schedule()` biến nó thành đồ thị Web Audio:

```
oscillator ─► gain (đường bao rise/fall) ─► [fading/swell] ─► [méo + bù biên độ] ─► ra
nguồn nhiễu (trắng / real_noise.mp3, vị trí bắt đầu ngẫu nhiên) ─► gain ─► ra
[QRM] oscillator thứ hai phát chữ ngẫu nhiên ở tần số lệch ─► ra
[QRN] nguồn nhiễu trắng + các xung ngắn ngẫu nhiên ─► ra
```

`resolveEnv()` biến hồ sơ + cường độ + “ngẫu nhiên hóa” thành tham số cho **một lần phát**. Cùng `schedule` chạy trên `OfflineAudioContext` để ghi MP3/WAV (`renderPCM`). Tốc độ: 75 ký tự/phút ⇒ chấm = 66 ms; nghỉ ký tự = 3 đơn vị × `charSpace`, nghỉ nhóm = 7 × `wordSpace`.

## Luyện thông minh (`utils/stats/adaptive.ts`)

Ký tự < 90% (≥ 3 lần gặp) là “yếu”; nhóm yếu chiếm `min(80%, 45% + 10% × số ký tự yếu)` bản điện, chia theo độ yếu, co lại dần khi tiến gần 90% và về mức thường khi đạt 90%. Ký tự chưa đủ dữ liệu được thăm dò nhỉnh hơn một chút.

## PWA

`@vite-pwa/nuxt` (Workbox) precache các tệp JS/CSS/HTML/icon/`public/audio`; `registerType: 'prompt'` để báo “Có bản mới” thay vì tự tải lại giữa lúc luyện. Bộ mã hóa `@breezystack/lamejs` được đóng gói thành chunk JavaScript nội bộ và nằm trong danh sách precache, không tải từ CDN. Định tuyến dùng hash (`#/…`) nên chạy trên mọi máy chủ tĩnh.
