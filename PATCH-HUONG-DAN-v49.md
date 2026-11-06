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
