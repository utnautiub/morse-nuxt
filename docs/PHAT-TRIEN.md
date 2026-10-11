# Hướng dẫn tự nâng cấp

Sau mỗi thay đổi: `npm run dev` để xem, `npm run check` (test + kiểm tra `.vue`), `npm run typecheck`.

## 1. Thêm một trang mới

1. Tạo `app/pages/trang-moi.vue` (đường dẫn tự thành `/trang-moi`):
   ```vue
   <script setup lang="ts">
   useHead({ title: 'Trang mới' })
   </script>
   <template>
     <div class="flex flex-col gap-6">
       <LayoutPageHead title="Trang mới" desc="Mô tả ngắn" />
       <Card><CardHeader><CardTitle>Nội dung</CardTitle></CardHeader><CardContent>…</CardContent></Card>
     </div>
   </template>
   ```
2. Thêm vào menu: một dòng trong `app/config/navigation.ts` (`{ to: '/trang-moi', label: '…', icon: Star }`). Muốn hiện ở thanh dưới trên điện thoại thì thêm vào `BOTTOM`.
3. Trang phức tạp: đặt logic trong `app/composables/useTrangMoi.ts` (trả về `reactive(...)`), UI trong `app/components/trang-moi/*`, trang chỉ ghép lại.

## 2. Thêm loại bản điện

`app/utils/messages/kinds.ts` thêm vào `KINDS`; `app/utils/messages/generate.ts` thêm `case`. Chỉ dùng ký tự có trong `MORSE`. Bản điện chỉ có số → thêm id vào `DIGIT_KINDS`; nhóm 5 ký tự → `GROUP_KINDS`. Test “mọi loại bản điện đều mã hóa được” (`tests/unit/morse.test.ts`) tự bao phủ.

## 3. Thêm hồ sơ nhiễu thực chiến

`app/utils/audio/profiles.ts`: thêm vào `PROFILES` và `BASE`. Hiệu ứng mới: thêm tham số vào `resolveEnv()` rồi xử lý trong `schedule()` (`app/utils/audio/schedule.ts`). `schedule` chạy được trên cả `AudioContext` thật và `OfflineAudioContext` (ghi tệp), chỉ dùng node và automation chuẩn của Web Audio.

## 4. Thêm một cài đặt chung

1. `app/types/index.ts` → thêm vào `Settings`.
2. `app/stores/settings.ts` → thêm giá trị mặc định vào `FACTORY` (dữ liệu cũ tự nhận mặc định).
3. `app/utils/audio/opts.ts` → đưa vào `toPlayOpts()` / `toTimingOpts()`; dùng ở `schedule.ts` hoặc `timeline.ts`.
4. Thêm thanh chỉnh trong `components/settings/SettingsSoundFields.vue` hoặc `SettingsNoiseFields.vue`. Cấu hình đã lưu tự mang theo khóa mới.

## 5. Thêm nhóm ký tự học

`app/utils/morse/groups.ts` → `GROUPS`. Bảng mã, luyện nghe và test “mọi ký tự đều có mã” tự nhận.

## 6. Ghi một loại lần luyện mới vào lịch sử

```ts
const sessions = useSessionsStore()
sessions.record({ mode: 'ten-che-do', cpm, groups, sec, profile, ...alignStats(daPhat, nguoiDungGo) })
```
Thêm nhãn vào `app/utils/stats/labels.ts`. Lịch sử, biểu đồ, ký tự yếu, chuỗi ngày và luyện thông minh tự dùng bản ghi này.

## 7. Lưu dữ liệu riêng của người dùng

```ts
const data = useSyncedRecord('khoa-duy-nhat', 'pref', macDinh)   // như ref, nhưng lưu offline + đồng bộ
data.value.x = 1                                                  // sửa sâu cũng được ghi
```

## 8. Thay giọng đọc / nhiễu thực tế

Thay tệp trong `public/audio/` (`A.mp3`…`Z.mp3`, `0.mp3`…`9.mp3`, `real_noise.mp3`; nên mono, ≤ 40 kbps). Service worker tự lưu lại ở bản build kế tiếp.

## 9. Đổi giao diện

- Màu và bo góc: biến CSS ở đầu `app/assets/css/main.css` (`:root` sáng, `.dark` tối), cùng tên với shadcn (`--primary`, `--muted`…).
- Thành phần `app/components/ui/*` theo quy ước shadcn-vue (cva + `cn`). Muốn dùng bản chính thức: `npx shadcn-vue@latest add <tên>` (đã có `components.json`), rồi ghi đè tệp tương ứng.

## 10. Đổi tên, biểu tượng, màu ứng dụng

`nuxt.config.ts` (mục `pwa.manifest` và `app.head`); biểu tượng trong `public/icons/` (sinh lại bằng `scripts/make_icons.py`, cần Pillow).

## Mẹo gỡ lỗi

- Dữ liệu người dùng: DevTools → Application → IndexedDB → `morse-pwa` → `records`.
- Service worker mặc định **tắt khi `npm run dev`**; để thử offline hãy `npm run generate` rồi phục vụ `.output/public` qua `npm run serve:static` (localhost được coi là an toàn).
- Âm thanh im lặng trên iPhone: kiểm tra công tắc im lặng; phải có thao tác chạm trước khi phát (đã xử lý trong `getCtx()`).
