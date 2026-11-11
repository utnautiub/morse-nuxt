# Kịch bản thuyết trình Morse Personal · 8 phút

**Mục tiêu:** giới thiệu sản phẩm, nêu tính năng nổi bật, demo được vòng lặp luyện tập và AI, đồng thời trình bày giới hạn, ngoại lệ và hướng cải tiến.

**Tệp slide:** [MORSE_PERSONAL_THUYET_TRINH_8_PHUT.pptx](MORSE_PERSONAL_THUYET_TRINH_8_PHUT.pptx). Bản này được rút gọn từ mẫu `D:\SQTT\A.I\MorseAI_BaoCao_2026-2027.pptx`; tệp mẫu được giữ nguyên.

**Thông điệp xuyên suốt:** Morse Personal tạo vòng lặp *nghe/phát → phản hồi → lưu kết quả → tìm điểm cần ôn → đề xuất bước tiếp theo*. AI giúp giải thích và gợi ý; ứng dụng dùng bảng mã Morse để chấm, người học quyết định có thực hiện gợi ý hay không.

## Kịch bản 8 phút

| Thời gian | Slide | Nội dung nói và thao tác |
|---|---|---|
| 0:00–0:20 | 1. Morse Personal | “Kính thưa thầy cô và các bạn, em xin giới thiệu Morse Personal, một ứng dụng hỗ trợ tự học và rèn phản xạ mã Morse. Điểm chính không chỉ là tra bảng mã, mà là biến từng lần luyện thành dữ liệu để người học biết bước tiếp theo.” |
| 0:20–0:55 | 2. Bài toán | “Morse đòi hỏi nghe, nhận diện và phản hồi liên tục. Khi sai, người học cần biết đó là nhầm ký tự, nhịp chấm-gạch hay khoảng nghỉ. Nếu chỉ luyện ngẫu nhiên, ta khó biết nên dành thời gian cho phần nào. Sản phẩm hướng tới một vòng phản hồi có căn cứ thay vì chỉ phát tín hiệu.” |
| 0:55–1:45 | 3. Tính năng nổi bật | “Ứng dụng có bảng mã và nghe mẫu; bốn phương pháp luyện gồm tốc độ, Farnsworth, Koch và thích ứng; trò chơi phản xạ ghi nhận đúng-sai và thời gian trả lời; luyện phát bằng Space có dạng sóng; ngoài ra có thể phân tích tệp âm thanh Morse. Phiên luyện và thống kê được lưu để xem tiến bộ, không cần tài khoản đám mây cho phần cốt lõi.” |
| 1:45–2:20 | 4. AI hỗ trợ | “AI có ba vai trò chính: hỏi đáp theo ngữ cảnh và kho tri thức, giải thích tiến độ, đề xuất kế hoạch ngắn. Khi câu trả lời gợi ý một trang hoặc bài luyện, giao diện có thể hiện nút mở đúng chức năng và truyền nhóm ký tự hợp lệ. AI không tự tạo hay tự chấm kết quả Morse.” |
| 2:20–2:45 | 5. Huấn luyện viên có kiểm soát | “Thống kê được tổng hợp trên thiết bị. Kế hoạch AI bị giới hạn loại bài, thời lượng và ký tự cho phép trước khi hiển thị. Nếu chưa chia sẻ dữ liệu, kế hoạch nền vẫn có thể tạo ngoại tuyến. Đây là cách giữ AI ở vai trò trợ lý, không trao quyền quyết định kết quả.” |
| 2:45–3:10 | 6. Riêng tư và offline | “Phần học, phát tín hiệu, chấm và thống kê cốt lõi có thể chạy offline sau khi ứng dụng đã tải tài nguyên. AI cần mạng. Khóa demo giữ ở máy chủ; khóa cá nhân gọi trực tiếp nhà cung cấp. Bản tóm tắt tiến độ chỉ gửi sau khi người học đồng ý; câu hỏi chat là nội dung người dùng chủ động gửi.” |
| 3:10–4:00 | 7. Demo 1 · Phản xạ | **Thao tác:** mở `/reflex?chars=KM`, chọn 10 lượt nếu chưa chạy ván, bấm bắt đầu, nghe 2–3 tín hiệu và nhập đáp án. **Lời nói:** “Ở đây hệ thống phát từng ký tự, chờ người học trả lời, rồi ghi nhận kết quả và thời gian phản hồi. Em cố ý làm một lượt sai để minh họa việc dữ liệu lỗi sẽ được giữ lại; không kết luận điểm yếu chỉ từ một lượt.” |
| 4:00–4:50 | 8. Demo 2 · Luyện phát | **Thao tác:** mở `/send`, nhập văn bản mẫu ngắn như `ET`, bấm bắt đầu ghi, nhấn Space ngắn cho E và giữ lâu cho T, sau đó dừng. **Lời nói:** “Đây là chiều phát tín hiệu: thao tác được ghi thành thời điểm nhấn-nhả, hiển thị thành dạng sóng và phân tích theo độ dài tích, tà cùng khoảng nghỉ. Khi có văn bản mẫu, hệ thống có thể đối chiếu nội dung. Với demo ngắn, em chỉ minh họa luồng; kết luận đáng tin cần đủ lượt.” |
| 4:50–5:50 | 9. Demo 3 · Huấn luyện viên | **Thao tác:** mở `/coach`; chỉ vào tổng lượt, độ chính xác, ký tự yếu/cặp nhầm; mở kế hoạch nền, sau đó gọi kế hoạch AI nếu mạng, consent và quota sẵn sàng. **Lời nói:** “Bảng này phân tích dữ liệu 45 ngày gần đây, ưu tiên ký tự dưới ngưỡng và hiển thị số mẫu để tránh hiểu nhầm dữ liệu ít là kết luận chắc chắn. Kế hoạch có link bắt đầu bài tương ứng. Em sẽ chỉ gọi AI khi consent và kết nối đã sẵn sàng.” |
| 5:50–6:35 | 10. Demo 4 · Chat và hành động | **Thao tác:** mở `/chat`, hỏi: “Dựa trên tiến độ của tôi, tôi nên ôn ký tự nào? Hãy gợi ý mở Bài tập hoặc Bản điện cho nhóm đó.” Chờ phản hồi streaming, chỉ nút hành động nếu xuất hiện. **Lời nói:** “Chat nhận câu hỏi theo luồng, truy xuất tài liệu phù hợp rồi tạo câu trả lời. Nút mở trang là đề xuất để người học chủ động bấm; nó không phải AI tự điều khiển ứng dụng. Nếu phản hồi không đủ nguồn, AI cần nói rõ chưa xác nhận.” |
| 6:35–7:35 | 11. Ngoại lệ và cải tiến | “Nếu chưa có lịch sử, ứng dụng không bịa ký tự yếu; ta chạy bài E/T hoặc một ván ngắn trước. Nếu mất mạng hay hết quota, demo AI dừng ở trạng thái báo lỗi, nhưng phản xạ và kế hoạch nền vẫn trình diễn được. Nếu tệp âm thanh không rõ, thử mẫu ngắn, kiểm tra định dạng hoặc nhập tần số khi biết. Hướng tiếp theo là đo chất lượng RAG, kiểm thử với người học, cải thiện trải nghiệm mobile và đánh giá hiệu quả bằng số liệu trước-sau. Hiện em không đưa ra tỷ lệ cải thiện khi chưa có thử nghiệm.” |
| 7:35–8:00 | 12. Kết luận | “Tóm lại, giá trị của Morse Personal là nối luyện tập thực tế với phản hồi có dữ liệu. Ứng dụng giữ phần chấm cốt lõi minh bạch; AI hỗ trợ giải thích và định hướng khi người học cần. Em xin cảm ơn thầy cô và các bạn, em sẵn sàng trao đổi.” |

## Chuẩn bị demo

1. Mở ứng dụng và kiểm tra trên đúng máy/trình duyệt sẽ trình chiếu; tắt thông báo cá nhân, phóng to giao diện và kiểm tra âm thanh.
2. Với demo phản xạ/cá nhân hóa, chuẩn bị trước vài phiên luyện có một số lượt sai. Nếu chưa có dữ liệu, không tạo “điểm yếu” giả; dùng `/reflex?chars=ET` để minh họa bài tập có trọng tâm nhưng nói rõ đây là nhóm demo.
3. Với demo Space, kiểm tra trình duyệt cho phép Web Audio sau thao tác bấm của người dùng. Chuẩn bị nội dung ngắn và phát thử trước.
4. Với AI, kiểm tra mạng, consent và quota trước giờ trình bày. Tài khoản demo có thể đã dùng lượt; không gọi thử đi gọi lại ngay trước phần trình bày.
5. Có sẵn tab `/reflex`, `/send`, `/coach`, `/chat`. Tránh gõ API key cá nhân trước khán giả; không để lộ khóa trên màn hình.
6. Nếu muốn minh họa `/audio`, chuẩn bị tệp Morse ngắn, rõ, dưới 100 MB và không quá 30 phút. Không dùng tệp có thông tin cá nhân.

## Kịch bản ngoại lệ

| Tình huống | Cách xử lý trong lúc trình bày |
|---|---|
| Chưa có dữ liệu tiến bộ | Nêu rõ chưa đủ căn cứ xác định ký tự yếu; chuyển sang `/reflex?chars=ET` để demo vòng luyện, không gọi đó là cá nhân hóa từ lịch sử. |
| Người dùng chưa đồng ý chia sẻ thống kê | Hủy hộp thoại consent và trình bày kế hoạch ngoại tuyến. Không bật consent thay người dùng. |
| AI mất mạng, lỗi 429 hoặc hết lượt demo | Nêu đây là dịch vụ cần mạng/quota; không giả lập câu trả lời AI. Chuyển sang phân tích cục bộ và tiếp tục demo phản xạ. |
| Kho tri thức không có câu trả lời | Nói rõ nguồn chưa đủ và không đoán nội dung giáo trình. Dùng câu hỏi về tính năng ứng dụng đã có trong kho lõi nếu cần minh họa RAG. |
| Tệp audio không đọc được hoặc không có tín hiệu | Kiểm tra tệp có phải âm thanh Morse, cắt ngắn/đổi MP3-WAV; nếu biết tone thì thử nhập tần số. Chuyển sang `/send` nếu vẫn lỗi. |
| Chưa kịp hoàn tất lượt demo | Chỉ làm 2–3 lượt để minh họa cơ chế, không tuyên bố độ chính xác thống kê. Kết quả tổng hợp có thể mở trên `/coach` nếu đã chuẩn bị từ trước. |

## Đối chiếu mã nguồn

| Tính năng / phần demo | Mã nguồn và tác dụng |
|---|---|
| Bảng mã Morse chuẩn | [`app/utils/morse/code.ts`](../app/utils/morse/code.ts#L3): bảng mã; [`app/utils/morse/timeline.ts`](../app/utils/morse/timeline.ts#L9): dựng timeline phát tín hiệu. Đây là nguồn chấm, không phải AI. |
| Trò chơi phản xạ | [`app/pages/reflex.vue`](../app/pages/reflex.vue#L226): phát tín hiệu; [cùng file](../app/pages/reflex.vue#L276): bắt đầu ván; [cùng file](../app/pages/reflex.vue#L294): nhận/chấm câu trả lời; [cùng file](../app/pages/reflex.vue#L337): kết thúc và lưu phiên. |
| Luyện cá nhân theo nhóm ký tự | [`app/composables/useTraining.ts`](../app/composables/useTraining.ts#L42): đọc `?chars=` và chuẩn hóa nhóm; [cùng file](../app/composables/useTraining.ts#L49): tạo bản điện từ nhóm được chọn. [`app/utils/morse/code.ts`](../app/utils/morse/code.ts#L14) lọc ký tự hợp lệ. |
| Luyện phát bằng Space | [`app/composables/useMorseKey.ts`](../app/composables/useMorseKey.ts#L109): bắt đầu ghi, nhận sự kiện Space/chạm và lưu thời điểm; [`app/utils/morse/keying.ts`](../app/utils/morse/keying.ts#L230): phân tích nhịp, nội dung, lỗi và độ tin cậy. |
| Chấm tệp âm thanh | [`app/pages/audio.vue`](../app/pages/audio.vue#L57): chấm lại từ tín hiệu trích xuất; [cùng file](../app/pages/audio.vue#L87): kiểm tra file, giải mã âm thanh và báo lỗi; [`app/utils/morse/audio-keying.ts`](../app/utils/morse/audio-keying.ts#L111): dò tone, tách các lần nhấn và cảnh báo chất lượng. |
| Tiến độ và ký tự yếu | [`app/utils/coach/analysis.ts`](../app/utils/coach/analysis.ts#L43): tổng hợp 45 ngày, độ chính xác và ký tự yếu; [`app/utils/stats/aggregate.ts`](../app/utils/stats/aggregate.ts#L27): lọc ký tự theo ngưỡng/mẫu; [`app/pages/coach.vue`](../app/pages/coach.vue#L33): kết nối dữ liệu vào trang Huấn luyện viên. |
| Kế hoạch ngoại tuyến và AI | [`app/utils/coach/analysis.ts`](../app/utils/coach/analysis.ts#L83): kế hoạch nền; [cùng file](../app/utils/coach/analysis.ts#L168): kiểm tra schema, loại bài, thời lượng, ký tự; [`app/pages/coach.vue`](../app/pages/coach.vue#L121): xin consent; [cùng file](../app/pages/coach.vue#L182): gọi AI cải thiện kế hoạch; [`app/stores/practicePlans.ts`](../app/stores/practicePlans.ts#L77): lưu kế hoạch AI. |
| Chat AI và streaming | [`app/composables/useMorseChatEngine.ts`](../app/composables/useMorseChatEngine.ts#L67): dựng ngữ cảnh và gửi câu hỏi; [cùng file](../app/composables/useMorseChatEngine.ts#L138): hiển thị phản hồi tăng dần; [`server/api/ai/chat.post.ts`](../server/api/ai/chat.post.ts#L105): quota, truy xuất và gọi Gemini streaming. |
| RAG | [`server/utils/rag/index.ts`](../server/utils/rag/index.ts#L231): truy xuất tri thức; [cùng file](../server/utils/rag/index.ts#L267): định dạng ngữ cảnh cho AI. Semantic/vector cần cấu hình; kho lõi vẫn có thể truy xuất từ khóa. |
| Nút thao tác sau trả lời | [`app/utils/chat-actions.ts`](../app/utils/chat-actions.ts#L22): chỉ tạo link tới route nội bộ trong allowlist, lấy ký tự đơn hợp lệ; [`app/pages/chat.vue`](../app/pages/chat.vue#L242): hiển thị nút để người học chủ động bấm. |
| Lưu dữ liệu cục bộ | [`app/utils/db/idb.ts`](../app/utils/db/idb.ts#L17): mở IndexedDB; [cùng file](../app/utils/db/idb.ts#L55): ghi dữ liệu; [`app/stores/sessions.ts`](../app/stores/sessions.ts#L21): ghi phiên luyện. |

## Câu hỏi thường gặp

**AI có quyết định đáp án đúng không?** Không. Ứng dụng dùng bảng Morse chuẩn để chấm; AI giải thích hoặc đề xuất bước tiếp theo.

**Có dùng được khi mất mạng không?** Phần luyện cốt lõi và kế hoạch nền hoạt động cục bộ khi tài nguyên đã có trên thiết bị. Gemini/RAG server cần mạng.

**Ứng dụng đã chứng minh tăng hiệu quả học tập chưa?** Chưa có số liệu thực nghiệm được đưa ra trong bài trình bày này. Đây là hướng cần đo với nhóm người học và bộ tiêu chí trước-sau.

**RAG luôn tìm bằng vector không?** Không. Truy xuất vector là tùy cấu hình; cần phân biệt kho tri thức lõi với hạ tầng vector ngoài.