# Lịch sử thay đổi Morse Personal

Tài liệu này gom các ghi chú `THAY-DOI-v*.md` trước đây thành một lịch sử theo phiên bản. Nội dung được rút gọn để tra cứu nhanh; các kết quả kiểm thử và môi trường ở thời điểm phát hành đã được bỏ vì không phản ánh trạng thái kiểm thử hiện tại. Các phiên bản không có file ghi chú riêng trong repository không được suy diễn hoặc bổ sung.

## v7 — Trò chơi nghe và nhận diện

- Chuyển sang luyện phản xạ từng ký tự: phát tín hiệu, nhận câu trả lời trực tiếp và tự chuyển lượt.
- Chọn chữ cái, chữ số, dấu câu hoặc kết hợp; có tốc độ cố định/thích ứng, gợi ý Morse và bố cục tập trung cho mobile.
- Giữ băng bản điện đã nhận để người học quan sát kết quả theo lượt.

## v11 — Tinh chỉnh trải nghiệm học

- Chuẩn hóa hình ảnh chấm-gạch qua thành phần Morse dùng chung; bỏ các chuỗi ký hiệu văn bản bị lặp.
- Ẩn ký tự đích trong chế độ xem mã rồi gõ; cải thiện bàn phím mobile và gợi ý xuất hiện theo nhịp phát.
- Đưa bộ chuyển phương pháp luyện vào trang và chuyển menu mobile sang dạng ngăn kéo.

## v12 — Thanh điều hướng mobile

- Làm mới thanh điều hướng dưới theo dạng nổi, có trạng thái active, safe area và dự phòng khi trình duyệt không hỗ trợ hiệu ứng nền.
- Giữ nguyên route và ẩn thanh trong chế độ phản xạ tập trung.

## v13 — Bài luyện Koch tùy chỉnh

- Cải thiện bố cục trò chơi phản xạ và bàn phím ảo trên mobile.
- Thêm bài Koch theo nhóm ký tự chỉ định, ví dụ `?chars=SH`, cùng lối quay về lộ trình Koch chuẩn.
- Thống nhất cách trình bày ký hiệu và biểu tượng giữa bảng mã, trang chủ và phần học.

## v14 — Đếm ngược và đánh giá phản xạ

- Thêm thời gian trả lời tự tính theo tốc độ, thời gian tùy chỉnh hoặc tắt đếm ngược.
- Lượt sai có giải thích theo thao tác chủ động; lượt hết giờ được lưu là bỏ lỡ.
- Truyền kết quả bài luyện tập trung sang Huấn luyện viên để xem độ chính xác, thời gian phản hồi và số lần hết giờ.

## v16 — Tương tác điều hướng kéo ngang

- Thanh điều hướng mobile hỗ trợ chạm giữ và kéo ngang để xem trước rồi mở route; thao tác kéo dọc vẫn cuộn trang.
- Bổ sung xử lý hủy pointer, dọn listener và tôn trọng tùy chọn giảm chuyển động.

## v17 — Hộp thoại, lịch sử và lộ trình cá nhân

- Thêm hộp thoại dùng chung cho xác nhận, thông báo và nhập liệu; phân trang lịch sử tiến bộ.
- Thêm trang Bài luyện của tôi với lộ trình người dùng tự tạo và kế hoạch AI chỉ đọc.
- Bổ sung chế độ thu nước chảy để băng bản điện chốt ký tự trễ một nhịp khi luyện thu.

## v18 — Bảng nhập theo nhóm và quyền AI

- Thay vùng nhập dài bằng các ô theo nhóm, giới hạn ký tự hợp lệ và đánh dấu nhóm đúng/sai.
- Nút AI cho phép người dùng tìm hiểu luồng consent; khi chưa đồng ý, ứng dụng giải thích mà không gửi dữ liệu.
- Khi AI/mạng không sẵn sàng, phần giải thích và kế hoạch ngoại tuyến vẫn sử dụng được.

## v19 — Giải thích ngoại tuyến và mục tiêu phản hồi

- Tách kết quả giải thích cục bộ khỏi kết quả AI; nhận diện ký tự rõ ràng hơn và nêu giới hạn khi phân tích nhiều ký tự.
- Thêm mục tiêu thời gian phản hồi tham chiếu theo tốc độ, có thể điều chỉnh; đây là mục tiêu luyện tập, không phải chuẩn tuyệt đối.

## v20 — Cài đặt âm thanh và phát số

- Cập nhật giao diện mặc định, tùy chọn phát đầu bản điện và cách làm nổi bật ký tự đang phát.
- Đồng bộ tùy chọn số rút gọn giữa bảng mã, học, Koch, phản xạ, thi và luyện thu.
- Xuất MP3 cùng đáp án trong ZIP; nếu encoder cục bộ không sẵn sàng thì báo lỗi thay vì tạo WAV thay thế.
- Lịch sử có phân trang và lựa chọn số bản ghi.

## v21 — MP3 ngoại tuyến và thao tác bottom sheet

- Đóng gói encoder MP3 cùng ứng dụng và precache chunk để hỗ trợ xuất khi ngoại tuyến sau khi tài nguyên đã được tải.
- Dùng thao tác kéo từ tay nắm để đóng bottom sheet trên mobile, đồng thời giữ nút đóng, chạm nền và Escape.
- Ghi nhận giấy phép thư viện MP3 trong tài liệu bên thứ ba.

## v22 — Chế độ luyện tập trung và ẩn đáp án

- Chuyển các cài đặt phát đầu bản điện thành cài đặt chung; thêm lựa chọn ẩn toàn bộ tín hiệu/đáp án khi bắt đầu phát.
- Tái bố trí màn hình tập trung để bảng nhập luôn ở vùng chính, không cần cuộn xuống; hỗ trợ thoát bằng nút hoặc Escape.
- Thu gọn băng Morse trên mobile để hạn chế tràn/cắt ký hiệu.

## v25 — Bố cục luyện tập và quyền chia sẻ AI

- Tinh chỉnh vị trí vùng tín hiệu, tiến trình, bàn phím và bảng nhập trên mobile.
- Thêm đường dẫn tới đúng thiết lập consent AI, tự cuộn/focus mục tiêu và tôn trọng giảm chuyển động.

## v26 — Chatbot luyện Morse

- Thêm `/chat` với hỏi đáp Gemini streaming và hai bài tập tại chỗ: nhìn mã đoán ký tự, hoặc nhập mã cho ký tự.
- Bài tập được chấm bằng bảng Morse của ứng dụng nên không cần API key; cấu hình chatbot cá nhân được lưu tại trình duyệt.
- Bổ sung điều hướng trực tiếp tới phần cài đặt AI và liên kết từ Huấn luyện viên.

## v27 — Quản lý quyền AI

- Thống nhất vị trí và đích của liên kết quản lý consent trong các giai đoạn Huấn luyện viên.
- Hiển thị trạng thái bật/tắt quyền cạnh khu vực thao tác.

## v28 — Chế độ AI demo và API key cá nhân

- Tách lượt demo do server cung cấp khỏi chế độ dùng API key cá nhân; đặt giới hạn đầu ra và quota theo chức năng.
- Kiểm tra quota phía server, hỗ trợ Redis dùng chung cho các serverless instance.
- Key cá nhân được giữ tại trình duyệt và gọi trực tiếp nhà cung cấp; ứng dụng cốt lõi vẫn hoạt động khi không dùng AI.

## v29 — Chat mini toàn cục và Markdown an toàn

- Thêm lối vào chat mini trên các trang khác, chuyển câu hỏi/bản nháp sang trang `/chat` khi người dùng chọn.
- Sửa host hộp thoại quyền AI; tránh lặp nội dung bài tập trong transcript.
- Hiển thị Markdown giới hạn cho câu trả lời, escape HTML thô và giữ văn bản người dùng ở dạng thuần.

## v30 — Trợ lý tại thiết bị và tối ưu ngữ cảnh

- Trả lời cục bộ các câu hỏi Morse phổ biến như tra mã, tư thế, thao tác manip và nhịp tín hiệu.
- Giới hạn phạm vi/request của AI demo, rút ngắn lịch sử ngữ cảnh và token; vẫn giữ streaming và bài tập tự chấm.

## v31 — Chat mini và lịch sử hội thoại

- Dùng chat mini ở các trang khác mà không điều hướng ngay; trang chat toàn màn hình dùng chung engine và hội thoại.
- Lưu, mở lại, tạo mới và xóa lịch sử chat trên thiết bị; bổ sung hình minh họa tư thế/ngón tay có thể thay thế.

## v32 — An toàn dependency trước triển khai

- Pin override cho `glob` và cho phép postinstall có kiểm soát theo phiên bản `esbuild`.
- Ghi rõ chưa thể xác nhận các cảnh báo audit khi thiếu thông tin advisory; khuyến nghị kiểm tra báo cáo và không dùng `npm audit fix --force` một cách mù quáng.

## v33 — Chat mini và giao diện hội thoại toàn trang

- Làm chat mini gửi/nhận ngay tại trang; trang `/chat` có bố cục chiếm chiều cao màn hình với danh sách tin nhắn cuộn riêng và ô nhập cố định phía dưới.
- Đồng bộ lịch sử, model, quota và streaming giữa widget với trang chat.

## v35 — Hội thoại theo ngữ cảnh và bài học tương tác

- Hiểu các câu tiếp nối ngắn như “rồi”, “bắt đầu đi” theo hội thoại trước đó.
- Thêm luồng nhập môn E/T tại thiết bị, tránh tạo bài trùng và cho phép yêu cầu câu tiếp theo.
- Cập nhật prompt để tiếp tục hướng dẫn thay vì từ chối máy móc khi người học đang trong một bài.

## v36 — RAG và trợ giảng có ngữ cảnh

- Thêm kho tri thức lõi truy xuất từ khóa và tùy chọn semantic search qua Gemini Embedding/Upstash Vector.
- Gửi bản tóm tắt tiến độ cho AI chỉ khi người dùng đồng ý; câu hỏi tạo bài có thể mở hành động luyện thực tế và ghi kết quả cục bộ.
- Thêm endpoint tìm kiếm/nhập dữ liệu ở server; ghi rõ yêu cầu cấu hình và giới hạn khi chưa có Vector.

## v37 — Quản trị kho tri thức RAG

- Thêm `/admin/rag` để kiểm tra dịch vụ, nạp/quản lý tài liệu, thử truy xuất và xóa khỏi index.
- Hỗ trợ PDF/DOCX/TXT/Markdown, dán văn bản, upload trực tiếp lên Cloudflare R2 bằng URL ký sẵn và lưu manifest.
- Bảo vệ API quản trị bằng Bearer token server-side.

## v38 — Hướng dẫn quản trị RAG

- Thêm tour spotlight cho trang quản trị, chuyển tab theo bước và cung cấp điều khiển quay lại/tiếp tục/bỏ qua.
- Lưu trạng thái đã xem mà không lưu token quản trị; chuyển xử lý xóa file sang hàm riêng.

## v39 — Tour hướng dẫn toàn ứng dụng

- Thêm tour tổng quan ở trang chủ và hướng dẫn theo trang, dùng điểm neo `data-guide`.
- Tự cuộn và định vị bảng hướng dẫn; sửa spotlight quản trị RAG để không che vùng đang hướng dẫn.

## v41 — Đồng bộ thời lượng và bố cục

- Điều chỉnh timeline cho bản điện theo nhóm để tương thích quy ước thời lượng; hiển thị tốc độ/hệ số giãn cách đang dùng.
- Cho cột thiết lập phản xạ cuộn độc lập; thêm khả năng kéo và lưu vị trí nút chatbot/hướng dẫn.

## v45 — Độ chính xác gợi ý Huấn luyện viên

- Xác định ký tự yếu dựa trên độ chính xác dưới 90% và có mẫu; hiển thị số lượt để tránh kết luận quá mức từ ít dữ liệu.
- Giới hạn AI vào danh sách trọng tâm đã phân tích; nếu không có ký tự yếu, đề xuất bài kiểm tra trộn.

## v46 — Trang giới thiệu và ký tự yếu

- Thêm tương tác nghe A-D, trò chơi thử và hiển thị tiến độ thật hoặc dữ liệu mẫu có nhãn.
- Đồng nhất bộ chọn ký tự yếu; điều chỉnh bố cục/nút nổi theo viewport để tránh che nội dung.

## v47 — Nâng cấp và đánh giá RAG

- Hợp nhất kết quả vector/từ khóa bằng RRF, giữ chẩn đoán nguồn truy xuất và xem điểm RRF là thứ hạng, không phải xác suất đúng.
- Thêm đánh giá Hit@K, Precision@K, MRR@K và xuất báo cáo Markdown/CSV/JSON.
- Tách đánh giá khả năng truy xuất khỏi đánh giá độ đúng của câu trả lời AI; nhãn tự động cần được rà soát theo tài liệu thật.
## Cải tiến về độ giống bản gốc, âm thanh, AI và luyện chép tay

- Khoảng nghỉ quanh "=" và "+" có tham số riêng `frameGapUnits`; hằng số nhịp gom về `TIMING_CALIBRATION`. Thêm `scripts/calibrate-morse.ts` để đo nhịp từ MP3 xuất ra từ bản gốc.
- Thêm `/exam/standard`: thi chuẩn như bản gốc (50 nhóm, đầu điện, phiếu nhập 30 phút, chấm theo nhóm).
- Đường bao dấu Morse dạng raised-cosine; đèn và ký tự đang phát bù độ trễ ra loa (`baseLatency + outputLatency`).
- Thêm `/write` (Beta): luyện thu viết chữ bằng ô vẽ tay, tự chấm hoặc nhờ AI đọc chữ viết (cần bật chia sẻ AI và API key cá nhân).
- Thêm thẻ "Hiệu quả luyện tập" (trước/sau, trừ tiến bộ chung), xuất CSV cho thử nghiệm nhóm; kết quả tóm tắt được đưa vào snapshot của huấn luyện viên AI.
- Nhiễu "thực tế" mặc định tự sinh trong trình duyệt; ghi chú nguồn gốc tài nguyên trong `docs/NGUON-GOC-TAI-NGUYEN.md`.

## Viết chữ ngay trong chế độ nghe (Beta)

- Trang luyện thu có mục "Viết chữ bằng tay thay vì gõ (Beta)". Bật lên thì bảng điện đổi thành các ô vuông theo ký tự (nhóm 5 ô), có ô riêng cho dấu mở "=" và dấu kết "+".
- Hai cách hiện bảng viết: "Hiện khi nghe xong ký tự" (tấm viết chỉ hiện khi có ký tự cần viết) và "Luôn bật bảng vẽ". Viết xong (tự gửi sau khi nhấc bút, hoặc bấm Xong) thì nét chữ bay xuống đúng ô của bảng điện. Ô được điền theo thứ tự nên viết chậm hơn tín hiệu vẫn không lệch ô; có nút Bỏ qua cho ký tự không kịp.
- Vị trí: màn hình nhỏ là tấm trượt từ đáy (bảng điện được chừa chỗ để không bị che); màn hình rộng là thẻ nổi ở góc dưới bên phải, không đè lên bảng điện ở bên trái.
- Chấm: bấm Kiểm tra để xem lại, nhờ AI đọc chữ (cần chia sẻ AI và khóa cá nhân) hoặc chạm từng ô để tự đánh dấu đúng/sai, rồi Chấm điểm; kết quả đi qua đường chấm và lưu lịch sử như bình thường.
- Mã: `useInkEntry` (trạng thái), `TrainingInkPad`, `TrainingInkSheet`, `utils/ink/slots.ts` (ánh xạ ký tự ↔ ô), `utils/ink/fly.ts` (hiệu ứng bay; tôn trọng "giảm chuyển động").

## Đợt sửa lỗi bổ sung (viết tay, đọc bản điện, RAG)

- Bảng nhập thường có ô "Đầu" (`=`) và "Kết" (`+`) như bản mực; không chấm điểm, chỉ báo đáp án đúng sau khi kiểm tra.
- Kéo giãn bảng viết giữ cố định cạnh/góc đối diện (không còn giãn cả 4 phía).
- "Đọc bản điện": hiện ký tự đang đọc cùng cả văn bản đang chạy; lỗi tải giọng đọc được hiển thị thay vì im lặng. Nguyên nhân gốc chưa tái hiện được (chưa chạy trên trình duyệt thật).
- RAG: 13 tài liệu Morse tiếng Việt để nạp qua `/admin/rag` (thư mục `tai-lieu-rag/`, không nằm trong mã), viết lại nhánh từ khóa (khớp nguyên từ, IDF, cụm từ, ngưỡng loại kết quả ngoài chủ đề). Xem `docs/NGUON-TAI-LIEU-MORSE.md`.

## AI ở mọi trang

- Trợ lý Morse biết người học đang ở trang nào: mỗi trang có mô tả và câu hỏi gợi ý riêng (`app/config/ai-pages.ts`), hiện dưới dạng nút gợi ý trong khung trợ lý; tiêu đề khung ghi "Đang ở: …".
- Trang/thành phần gửi thêm dữ liệu đang hiển thị qua `useAiPageContext()`; dữ liệu này chỉ đi kèm câu hỏi khi người học bật chia sẻ AI. Máy chủ lọc lại (`app/utils/ai-page-context.ts`) trước khi đưa vào lời nhắc, cả ở chế độ demo lẫn API key cá nhân.
- Nút "Hỏi AI" ngay tại kết quả: luyện thu, thi cơ bản/nâng cao, thi chuẩn, trò chơi phản xạ, luyện phát và chấm tệp âm thanh, ký tự yếu ở trang Tiến bộ, mẹo nhớ ở Bảng mã (`AiAskButton`).
- Bôi đen chữ ở bất kỳ đâu → nút "Hỏi AI" cạnh vùng chọn (`AiSelectionAsk`). Ctrl/⌘ + K mở/đóng trợ lý ở mọi trang.
- Trong lúc thi, trợ lý bị khóa (ẩn nút, không nhận câu hỏi) và chỉ mở lại khi đã có kết quả. Ở trang luyện thu, nội dung bản điện không được gửi trước khi người học bấm Kiểm tra.
- Sửa lỗi: tóm tắt tiến độ người học trước đây luôn được gửi cho AI vì kiểm tra nhầm `consent.enabled` (đối tượng ref) thay vì `consent.enabled.value`.
