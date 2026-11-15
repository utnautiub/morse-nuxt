# Nguồn gốc tài nguyên và bản quyền

Tài liệu này ghi lại tài nguyên nào trong dự án có nguồn gốc từ phần mềm "Huấn luyện thu tín hiệu báo Morse" (HL_MORSE_HV, Khoa Vô tuyến điện, Trường Sĩ quan Chỉ huy Kỹ thuật Thông tin; tài liệu nhúng ghi tác giả Nguyễn Tùng Hưng, 2009–2010), và việc cần làm trước khi công bố hoặc dự thi.

## Kết quả đối chiếu

Đối chiếu bằng cách so tệp trong gói cài đặt gốc (`huan_luyen_morse.CAB`) với `public/audio/`:

| Tài nguyên trong dự án | Đối chiếu | Kết luận |
|---|---|---|
| `public/audio/A.mp3` … `Z.mp3`, `0.mp3` … `9.mp3` (36 tệp giọng đọc) | Dạng sóng trùng khớp với `AA.wav` … `ZZ.wav`, `00.wav` … `99.wav` của bản gốc (hệ số tương quan ≈ 0,99 ở các mẫu thử A, K, 5; độ dài lệch chỉ do mã hóa MP3) | **Là bản mã hóa lại từ tài nguyên của phần mềm gốc.** |
| `public/audio/real_noise.mp3` | Cùng nội dung với `real_noise.wav` của bản gốc (≈ 23,7 s) | **Là bản mã hóa lại từ tài nguyên của phần mềm gốc.** |
| Sóng âm Morse (sin), bảng mã, thuật toán chấm, giao diện, mã nguồn | Tự viết | Thuộc dự án. |
| Nhiễu "tự sinh" (`app/utils/audio/noise.ts`) | Sinh bằng thuật toán trong trình duyệt | Thuộc dự án. |

Các phương pháp được mô tả (Koch, Farnsworth), bảng mã Morse và bố cục bài tự kiểm tra là kiến thức chung hoặc quy trình sư phạm; điều cần thận trọng là **bản ghi giọng và bản ghi nhiễu** (tác phẩm ghi âm) và việc sao chép nguyên văn nội dung hướng dẫn.

## Đã xử lý trong mã

- `NOISE_SOURCE` trong `app/utils/audio/assets.ts` mặc định là `'procedural'`: nhiễu "thực tế" được sinh trong trình duyệt, **không còn tải `real_noise.mp3`**. Đặt `'recorded'` nếu muốn quay lại bản ghi cũ (không khuyến nghị khi chưa có phép).
- Tệp `real_noise.mp3` vẫn còn trong `public/audio/` và trong danh sách cache offline. **Xóa tệp này khi đã xác nhận nhiễu tự sinh đạt yêu cầu** (và bỏ khỏi cấu hình PWA nếu có liệt kê).

## Chưa xử lý được và cần quyết định

1. **Giọng đọc 36 tệp** là giọng người ghi âm; không thể tự sinh thay thế bằng mã. Hai hướng:
   - **Xin phép bằng văn bản** từ đơn vị sở hữu/tác giả (Khoa VTĐ, Trường SQCHKT Thông tin) cho phép dùng và phân phối các bản ghi này, rồi ghi nguồn như mục dưới.
   - **Thu giọng mới** (tự đọc hoặc người cho phép): 36 tệp, mỗi tệp một ký tự đọc rõ, giữ nguyên tên `A.mp3`…`Z.mp3`, `0.mp3`…`9.mp3` trong `public/audio/`; không cần sửa mã. Gợi ý: 44,1 kHz mono, độ dài 0,3–0,6 s, cắt sát đầu/cuối, chuẩn hóa cùng âm lượng.
   Trong lúc chưa có, đừng mô tả giọng đọc là sản phẩm tự thực hiện.
2. **Tên và nội dung phần mềm gốc.** Không dùng tên "Huanluyen_Morse" hay logo của đơn vị. Phần giới thiệu nên ghi là *lấy cảm hứng từ quy trình luyện thu của phần mềm HL_MORSE_HV*, và nêu rõ phần nào là tự làm.
3. **Cách trình bày khi dự thi.** Giám khảo thường hỏi về tính nguyên gốc. Nên chuẩn bị sẵn: (a) danh sách trên, (b) văn bản cho phép nếu có, (c) liệt kê rõ phần đóng góp mới (web/PWA offline, AI, phân tích nhịp phát, chấm tệp âm thanh, luyện chép tay, đo hiệu quả).

## Mẫu ghi nguồn (dùng khi đã có phép)

> Bộ giọng đọc A–Z, 0–9 sử dụng bản ghi từ phần mềm "Huấn luyện thu tín hiệu báo Morse" (HL_MORSE_HV) của Khoa Vô tuyến điện, Trường Sĩ quan Chỉ huy Kỹ thuật Thông tin, theo sự đồng ý của [tên người/đơn vị cho phép], ngày [ngày].

## Thư viện và ý tưởng bên thứ ba

Xem `THIRD-PARTY-LICENSES.md`. Riêng phần vẽ tay (Beta) tham khảo ý tưởng bề dày nét theo vận tốc và làm mượt Bezier của `react-native-signature-ink` (MIT); không dùng mã của thư viện đó (thư viện là mã native cho React Native, không chạy trên web).
