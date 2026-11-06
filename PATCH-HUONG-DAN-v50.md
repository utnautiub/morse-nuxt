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
