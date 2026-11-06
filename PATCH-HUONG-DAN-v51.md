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
