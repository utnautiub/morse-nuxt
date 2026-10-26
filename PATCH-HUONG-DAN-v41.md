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
