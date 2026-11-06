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
