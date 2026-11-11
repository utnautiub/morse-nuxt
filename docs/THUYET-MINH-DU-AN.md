# Thuyết minh dự án Morse Personal

## 1. Tổng quan

**Morse Personal** là ứng dụng web/PWA hỗ trợ tự học và luyện tập mã Morse theo tiến độ của từng người. Ứng dụng kết hợp tra cứu ký hiệu, luyện nghe và nhận diện, luyện phát tín hiệu, chấm bài thi, phân tích tệp âm thanh, lưu kết quả và gợi ý nội dung cần ôn tiếp.

Thay vì chỉ cung cấp bảng mã hoặc một trò chơi đơn lẻ, dự án tổ chức các chức năng thành một vòng học tập: **làm quen ký hiệu → luyện nghe/phát → nhận phản hồi → lưu kết quả → xác định nội dung cần ôn → chọn bài tiếp theo**. Phần chấm Morse cốt lõi dựa trên bảng mã và thuật toán của ứng dụng; AI đóng vai trò giải thích, hỏi đáp và hỗ trợ đề xuất, không thay thế bộ chấm.

## 2. Bài toán và mục tiêu

Morse cần người học nhận ra nhịp tín hiệu bằng tai, phản hồi đủ nhanh và phát tín hiệu có thời lượng tương đối ổn định. Việc chỉ đọc bảng chấm-gạch không rèn đầy đủ kỹ năng nghe; việc luyện ngẫu nhiên cũng khó cho biết cần tập trung vào ký tự, tốc độ hay nhịp phát nào.

Morse Personal hướng tới các mục tiêu sau:

- Tập hợp tra cứu, học, nghe, phát, thi và xem tiến bộ trong một ứng dụng.
- Cho phép người học bắt đầu từ nhóm ký tự nhỏ, sau đó tăng độ khó theo phương pháp phù hợp.
- Chuyển kết quả đúng/sai, tốc độ và thời gian phản hồi thành dữ liệu giúp chọn nội dung ôn tập.
- Cung cấp lựa chọn ngoại tuyến cho các hoạt động luyện tập cốt lõi, giảm phụ thuộc vào tài khoản và dịch vụ AI.
- Giữ quyền quyết định ở người học: AI chỉ gợi ý; người dùng chủ động chọn có mở bài luyện, chia sẻ thống kê hay dùng API key cá nhân.

## 3. Đối tượng phục vụ

| Đối tượng | Nhu cầu | Chức năng phù hợp |
|---|---|---|
| Người mới bắt đầu | Tra cứu ký hiệu, nghe nhịp cơ bản, luyện từ nhóm nhỏ | Bảng mã, Học ký hiệu, Koch, phần hướng dẫn và trợ giúp |
| Người tự học đã có nền tảng | Tăng tốc độ nhận diện, luyện ký tự dễ nhầm và theo dõi thói quen | Farnsworth, luyện theo tốc độ, luyện thích ứng, phản xạ, Tiến bộ |
| Người cần rèn phát Morse | Thực hành nhấn/ngắt và xem sai lệch nhịp | Luyện phát bằng Space, dạng sóng, chấm theo văn bản mẫu |
| Người có bản ghi Morse để kiểm tra | Xem nội dung có thể giải mã và nghe lại vùng tín hiệu | Chấm tệp âm thanh, timeline và phần nội dung đọc được |
| Giáo viên hoặc người hướng dẫn cá nhân | Minh họa phương pháp luyện và xem tiến trình trên thiết bị | Tour hướng dẫn, Bài luyện của tôi, Tiến bộ, Huấn luyện viên |
| Người quản trị nội dung dự án | Đưa tài liệu tham khảo vào kho tri thức phục vụ chatbot | Trang quản trị RAG `/admin/rag` |

Ứng dụng hiện tập trung vào hành trình của một người học; không phải hệ thống quản lý lớp, giao bài tập theo nhóm hoặc bảng xếp hạng tập thể.

## 4. Chức năng và vai trò

| Khu vực | Chức năng | Dùng để làm gì | Ai hưởng lợi / liên kết bổ trợ |
|---|---|---|---|
| Trang giới thiệu `/` | Giới thiệu hành trình, phát mẫu A-D, thử nhận diện Morse | Làm quen cách học và thử tương tác trước khi vào bài luyện | Người mới; dẫn đến Bảng mã, Học ký hiệu và Phản xạ. Lượt thử trên trang không làm nhiễu lịch sử cá nhân. |
| Bảng mã `/code` | Tra chữ cái, chữ số, dấu câu; lọc/tìm bằng ký tự hoặc mã; nghe từng mục hoặc danh sách | Làm nguồn tham khảo nhanh và liên kết hình dạng ký hiệu với âm thanh | Mọi người học; hỗ trợ Học ký hiệu và các bài luyện. |
| Học ký hiệu `/learn` | Nghe và xem, luyện nghe/nhận diện, ôn ký tự yếu | Xây dựng khả năng nhận diện ký tự và củng cố phần chưa vững | Người mới và người cần ôn; kết quả liên hệ với bảng ký tự yếu và Luyện thích ứng. |
| Luyện theo tốc độ `/train/speed` | Tạo bản điện theo tham số tốc độ và tùy chọn tăng tốc | Làm quen dần với tốc độ mục tiêu | Người học muốn tăng tốc; kết quả được lưu trong Tiến bộ. |
| Farnsworth `/train/farnsworth` | Giữ tốc độ phần tử nhưng kéo giãn khoảng nghỉ | Giúp người mới nghe hình dạng ký tự ở tốc độ phần tử rõ ràng hơn | Người chưa nhận diện ổn định; bổ trợ cho luyện tốc độ. |
| Koch `/train/koch` | Thêm dần ký tự vào nhóm luyện khi đạt ngưỡng chính xác | Học bằng cách nhận diện ký tự ở tốc độ mục tiêu, mở rộng vốn ký tự từng bước | Người mới hoặc người ôn nhóm cụ thể; có thể nhận nhóm trọng tâm từ kế hoạch. |
| Luyện thích ứng `/train/adaptive` | Ưu tiên ký tự yếu theo kết quả đã lưu | Dành nhiều lượt hơn cho phần cần luyện, giảm trọng số khi tiến bộ | Người đã có lịch sử; dùng cùng dữ liệu với Tiến bộ và Huấn luyện viên. |
| Trò chơi phản xạ `/reflex` | Nghe một ký tự rồi trả lời bằng bàn phím hoặc bàn phím chạm; có tốc độ cố định/thích ứng, loại ký tự và bộ đếm thời gian | Rèn nhận diện tức thời và ghi lại thời gian phản hồi | Người đã làm quen ký hiệu; sai sót có giải thích và được đưa vào thống kê. |
| Luyện phát `/send` | Phát bằng nhấn/giữ Space hoặc thao tác chạm, xem dạng sóng và phân tích nhịp; có thể nhập văn bản mẫu | Rèn kỹ năng gửi tín hiệu, nhận biết nhịp tích/tà và khoảng nghỉ | Người cần thực hành phát; lịch sử và nhận xét có thể bổ trợ cho tiến độ cá nhân. |
| Chấm tệp âm thanh `/audio` | Phân tích tệp Morse trong trình duyệt, xem nội dung/timeline và phát lại vùng cần nghe | Kiểm tra tín hiệu đã ghi mà không phải nghe lại toàn bộ bằng tay | Người có file âm thanh; hỗ trợ việc nhận ra lỗi theo thời gian. Chất lượng tệp và nhiễu ảnh hưởng kết quả; nhiều đài đồng thời không phải mục tiêu hiện tại. |
| Thi kiểm tra `/exam` | Thi cơ bản hoặc nâng cao, mỗi bài gồm đợt chữ cái và chữ số | Tạo phiên kiểm tra có cấu trúc, giúp người học tự đánh giá | Người muốn kiểm tra sau luyện; chỉ bài hoàn tất mới được lưu vào thống kê thi. |
| Thống kê thi `/exam/stats` | Tổng hợp kết quả, lịch sử và ký tự/cặp thường nhầm trong các bài thi | Theo dõi kết quả qua nhiều bài, không chỉ một lượt | Bổ trợ Tiến bộ và giúp chọn nội dung ôn tiếp theo. |
| Tiến bộ `/progress` | Biểu đồ, lịch sử phiên, chuỗi ngày, thời gian, độ chính xác, tốc độ, mục tiêu và ký tự yếu | Biến lịch sử luyện thành cái nhìn tổng hợp về quá trình học | Mọi người học; là đầu vào cho Luyện thích ứng và Huấn luyện viên. |
| Bài luyện của tôi `/plans` | Tạo/sửa lộ trình cá nhân nhiều bước; lưu và chạy từng bước | Sắp xếp bài học theo mục tiêu, nhóm ký tự và thời lượng của người dùng | Người muốn có kế hoạch tự thiết kế; mỗi bước mở phương pháp phù hợp. Kế hoạch AI đã lưu là bản chỉ đọc. |
| Huấn luyện viên `/coach` | Phân tích tiến bộ cục bộ, giải thích lỗi ngoại tuyến hoặc bằng AI, tạo kế hoạch nền/AI | Giúp hiểu vì sao cần ôn và chuyển gợi ý thành bài luyện cụ thể | Người đã có dữ liệu; bổ trợ Tiến bộ, Bài luyện của tôi và các trang luyện. |
| Chatbot `/chat` | Hỏi đáp về Morse/ứng dụng, nhận phản hồi streaming, xem lịch sử, làm bài tập nhận diện hoặc gõ mã tự chấm | Hỗ trợ hỏi đáp và luyện tương tác trong cùng một cuộc trò chuyện | Người cần giải thích nhanh; bài tập tại chỗ vẫn chấm bằng bảng mã, không cần AI. |
| Cài đặt `/settings` | Cấu hình tốc độ, âm thanh, profile/nhiễu, preset, mục tiêu, giao diện, AI và quyền chia sẻ | Điều chỉnh trải nghiệm dùng chung giữa các chức năng | Mọi người học; lựa chọn âm thanh và tốc độ áp dụng trên nhiều trang. |
| Trợ giúp và hướng dẫn `/help` | Câu hỏi thường gặp, tour tổng quan và tour theo trang | Giảm thời gian tìm hiểu giao diện | Người mới và người quay lại sau thời gian chưa sử dụng. |
| Quản trị RAG `/admin/rag` | Nạp tài liệu, quản lý kho, thử truy xuất và xuất báo cáo | Quản lý nguồn tham khảo cho chatbot và kiểm tra khả năng tìm tài liệu | Người vận hành dự án; được bảo vệ bằng token quản trị phía server. |

## 5. Cách các chức năng bổ trợ nhau

1. **Bảng mã → Học ký hiệu:** bảng mã cung cấp đáp án chuẩn và phát mẫu; phần học biến việc xem ký hiệu thành luyện nghe/nhận diện.
2. **Học ký hiệu → Koch/Farnsworth/tốc độ:** người học chọn phương pháp theo mức sẵn sàng: bắt đầu bằng nhóm nhỏ, giãn khoảng nghỉ hoặc tăng tốc.
3. **Luyện → Tiến bộ:** các phiên được chấm ghi lại số lượt, độ chính xác, thời gian và ký tự nhầm. Biểu đồ và thống kê được tính từ các phiên này.
4. **Tiến bộ → Thích ứng/Huấn luyện viên:** ký tự yếu và cặp nhầm giúp tạo bản điện có trọng tâm, giải thích lỗi hoặc đề xuất kế hoạch.
5. **Kế hoạch → Bài luyện:** lộ trình gồm các bước có phương pháp/thời lượng/nhóm ký tự; liên kết mở đúng khu vực để thực hiện, không dừng ở một danh sách lời khuyên.
6. **Luyện nhận → Luyện phát:** người học có thể vừa nghe/giải mã vừa thực hành gửi Morse bằng thao tác phím, rồi xem phân tích nhịp phát.
7. **Chatbot → Công cụ thật:** chatbot có thể đề xuất trang hoặc bài tập; người học tự bấm nút thao tác. Bài tập trong chat tự chấm bằng bảng Morse và ghi kết quả vào tiến độ.
8. **RAG → Chatbot:** kho tri thức giúp trả lời dựa trên tài liệu đã nạp; trang quản trị cho phép kiểm tra nguồn được truy xuất trước khi đánh giá câu trả lời.

## 6. Điểm mới và tính đột phá trong phạm vi dự án

Các điểm dưới đây mô tả cách Morse Personal kết hợp và triển khai chức năng; dự án không tuyên bố đây là những ý tưởng đầu tiên trên thế giới.

- **Khép kín vòng học tập trong một sản phẩm:** tra cứu, nghe, luyện nhận, luyện phát, thi, thống kê, đề xuất và mở bài tiếp theo được nối bằng dữ liệu phiên thay vì hoạt động rời rạc.
- **Kết hợp hai chiều kỹ năng:** ngoài nhận tín hiệu đến, ứng dụng còn ghi thao tác gửi bằng Space và phân tích độ dài/khoảng nghỉ; trang âm thanh hỗ trợ xem lại tín hiệu có sẵn.
- **Cá nhân hóa từ kết quả đã chấm:** trọng tâm luyện được suy ra từ số mẫu, độ chính xác và cặp nhầm. Điều này giúp phân biệt dữ liệu yếu có bằng chứng với phỏng đoán từ một câu chat.
- **AI có ranh giới rõ:** bảng mã quyết định đúng/sai; AI giải thích, trả lời và đề xuất. Kế hoạch AI được kiểm tra định dạng và chỉ dùng các phương pháp/ký tự ứng dụng cho phép.
- **AI không phải điều kiện để học:** các luồng cốt lõi, phân tích nền và một số bài tập chạy trên thiết bị. AI và RAG là phần mở rộng cần mạng, có quota và quyền chia sẻ riêng.
- **Tập trung ngoại tuyến và dữ liệu cá nhân:** PWA lưu tài nguyên dùng thường xuyên; phiên luyện ở IndexedDB, còn lịch sử chat ở bộ nhớ trình duyệt. Đồng bộ giữa thiết bị là tùy chọn, không phải yêu cầu để bắt đầu học.
- **Đưa dữ liệu âm thanh vào cùng hành trình:** phần luyện phát và chấm file bổ sung góc nhìn về nhịp phát, còn phản xạ và thi tập trung vào khả năng nhận tín hiệu.
- **Kiểm thử chất lượng tri thức thay vì chỉ bật AI:** công cụ quản trị RAG có bộ đánh giá truy xuất và xuất báo cáo; tài liệu dự án nhấn mạnh điểm xếp hạng không phải xác suất trả lời đúng.

## 7. Quyền riêng tư và độ tin cậy

- Lưu trữ luyện tập và cài đặt chính ở thiết bị. Dữ liệu chỉ đồng bộ khi người dùng/cấu hình bật cơ chế đồng bộ tương ứng.
- Câu hỏi gửi tới AI là nội dung người dùng chủ động yêu cầu xử lý. Bản tóm tắt tiến độ chỉ được gửi khi đã bật quyền chia sẻ; không gửi toàn bộ lịch sử luyện tập hoặc thông tin nhận dạng theo luồng Huấn luyện viên.
- API key demo ở cấu hình máy chủ. API key cá nhân được gọi trực tiếp từ trình duyệt tới nhà cung cấp AI; không đặt secret trong biến public.
- AI demo cho phép tối đa 20 lượt trên mỗi địa chỉ IP trong cửa sổ trượt 24 giờ, dùng chung giữa chatbot, giải thích, kế hoạch và nhận xét luyện phát. Trên Vercel, Upstash Redis giữ bộ đếm dùng chung giữa các instance; nhà cung cấp AI vẫn có thể áp dụng quota riêng. Người dùng cùng mạng có thể dùng chung hạn mức theo IP.
- Mô hình không được dùng để tự chấm ký tự Morse hay thay đổi bảng mã chuẩn.
- Kết quả của phân tích tệp phụ thuộc chất lượng tín hiệu và trình duyệt giải mã. Nên xem cảnh báo/tính chất tín hiệu trước khi diễn giải điểm.
- Điểm RAG dùng để sắp xếp kết quả, không phải phần trăm đúng. Đánh giá truy xuất và đánh giá câu trả lời cuối cần được báo cáo riêng.

## 8. Kiến trúc triển khai

- Giao diện: Nuxt 4, Vue 3, TypeScript, Pinia và Tailwind CSS; ứng dụng chạy client-side và được đóng gói thành PWA.
- Logic Morse, timeline, thống kê, căn chỉnh và một phần xử lý âm thanh đặt trong `app/utils/` để có thể kiểm thử riêng.
- Composables và stores quản lý trạng thái luyện, cài đặt, lịch sử và quyền chia sẻ; component tập trung hiển thị và nhận thao tác.
- IndexedDB lưu bản ghi luyện tập/cài đặt; localStorage dùng cho một số trạng thái ở trình duyệt như lịch sử chat.
- Nitro/server API xử lý AI demo, quota, truy xuất RAG và chức năng quản trị. Hạ tầng RAG có thể dùng Gemini Embedding, Upstash Vector và Cloudflare R2 khi được cấu hình.
- `backend/sync-server` cung cấp phương án đồng bộ dữ liệu cá nhân giữa thiết bị.

## 9. Giới hạn hiện tại

- AI, semantic search từ xa và máy chủ đồng bộ cần mạng/cấu hình; ngoại tuyến không đồng nghĩa mọi chức năng server đều hoạt động.
- Chất lượng giải thích RAG phụ thuộc nội dung, phân đoạn và phiên bản tài liệu được nạp. Kết quả truy xuất tốt không tự chứng minh câu trả lời AI chính xác.
- Phân tích tệp lớn tốn bộ nhớ/thời gian trên thiết bị. Tín hiệu nhiều đài chồng nhau, trôi tần số mạnh hoặc nhiễu phức tạp cần được xem là giới hạn, không nên coi mọi tệp là đo được chính xác.
- Thống kê và gợi ý cần đủ số lượt để đáng tin; một vài câu trả lời không đại diện cho năng lực ổn định.
- Dự án hiện là công cụ tự học, chưa thay thế giáo trình/giáo viên, quy trình nghiệp vụ liên lạc hoặc chứng nhận chuyên môn.
- Chưa có số liệu thử nghiệm người dùng được trình bày ở đây để khẳng định tỷ lệ cải thiện học tập. Cần nghiên cứu có nhóm tham gia, tiêu chí trước-sau và quy trình đồng ý phù hợp.

## 10. Giá trị kỳ vọng và hướng phát triển

Giá trị kỳ vọng là giúp người học tự tổ chức buổi luyện, nhận phản hồi cụ thể hơn và quay lại đúng nội dung cần củng cố. Với người hướng dẫn, các chức năng có thể dùng để minh họa phương pháp và thảo luận tiến độ trên chính thiết bị của người học.

Hướng đánh giá/phát triển tiếp theo:

- Thử nghiệm với người học ở nhiều mức kinh nghiệm; đo thời gian nhận diện, độ chính xác, mức duy trì luyện tập và trải nghiệm sử dụng trước/sau.
- Kiểm tra trình duyệt/điện thoại thật cho âm thanh, thao tác chạm, xử lý file dài và sử dụng PWA khi mất mạng.
- Đánh giá riêng chất lượng truy xuất RAG và độ đúng/bám nguồn của câu trả lời AI; không gộp thành một chỉ số duy nhất.
- Mở rộng hướng dẫn/tài liệu có căn cứ, theo dõi phiên bản và cải thiện các trường hợp truy xuất thiếu hoặc mâu thuẫn.
- Cân nhắc thêm công cụ cho giáo viên/nhóm học chỉ khi có yêu cầu nghiệp vụ và chính sách dữ liệu rõ ràng; phạm vi hiện tại vẫn ưu tiên cá nhân.

## 11. Kết luận

Morse Personal là nền tảng tự học Morse cá nhân, kết nối nhiều cách luyện thành một chu trình có lưu dấu tiến bộ. Điểm đáng chú ý của dự án nằm ở việc phối hợp luyện nhận và phát, cá nhân hóa dựa trên dữ liệu, hỗ trợ ngoại tuyến, và đặt AI trong vai trò trợ lý có giới hạn. Tính hiệu quả cần tiếp tục được xác nhận bằng thử nghiệm thực tế thay vì chỉ dựa vào số lượng chức năng.