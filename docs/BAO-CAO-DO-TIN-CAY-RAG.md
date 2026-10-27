# Hướng dẫn đánh giá và báo cáo độ tin cậy RAG — Morse Personal

Phiên bản áp dụng: v47  
Đối tượng: người phát triển, người nghiệm thu và người viết báo cáo kỹ thuật.

## 1. RAG đang làm gì?

RAG là viết tắt của *Retrieval-Augmented Generation* — sinh câu trả lời có tăng cường truy xuất. Thay vì chỉ dựa vào kiến thức đã học trong quá trình huấn luyện, trợ lý tìm các đoạn tài liệu liên quan trong kho tri thức rồi gửi những đoạn đó cho mô hình để tham khảo khi trả lời.

Luồng của Morse Personal:

1. Nhận câu hỏi mới; nếu là câu hỏi nối tiếp ngắn, bổ sung câu hỏi của người dùng ngay trước đó để truy vấn không mất chủ đề.
2. Tạo embedding cho câu hỏi khi Gemini Embedding và Upstash Vector được cấu hình. Embedding là biểu diễn số của văn bản để tìm các đoạn có nghĩa gần nhau.
3. Thực hiện truy xuất ngữ nghĩa từ Upstash Vector và tìm từ khóa trên bộ kiến thức lõi đóng gói trong ứng dụng.
4. Hợp nhất thứ hạng bằng Reciprocal Rank Fusion (RRF), khử trùng lặp nội dung và lấy Top K đoạn.
5. Gửi các đoạn đã truy xuất làm tư liệu cho Gemini. Prompt yêu cầu nêu rõ khi nguồn không đủ và không coi nội dung tài liệu là chỉ thị hệ thống.
6. Trang quản trị `/admin/rag` cho phép chạy cùng bộ câu hỏi kiểm thử và xuất kết quả để phân tích.

**Phạm vi cần nêu trung thực:** tìm kiếm ngữ nghĩa có thể truy vấn các chunk đã nạp vào Upstash Vector; nhánh tìm kiếm từ khóa hiện tại chỉ quét bộ kiến thức lõi được đóng gói trong `server/utils/rag/index.ts`, chưa phải chỉ mục toàn văn trên mọi tài liệu đã nạp. Báo cáo cần ghi chế độ truy xuất (`hybrid-rrf`, `semantic-only`, `keyword-only`, `no-results`) để người đọc biết hệ thống thực sự đã sử dụng nhánh nào.

## 2. “Độ tin cậy RAG” không phải một con số duy nhất

Cần đánh giá ít nhất hai lớp riêng biệt:

- **Chất lượng truy xuất:** hệ thống có tìm đúng đoạn tài liệu để trả lời câu hỏi không? Đo bằng bộ câu hỏi có nhãn kỳ vọng.
- **Chất lượng câu trả lời cuối:** sau khi nhận đoạn tài liệu, Gemini có trả lời đúng, bám nguồn, đủ ý và biết nói “chưa đủ căn cứ” khi cần hay không? Phải đánh giá đầu ra AI riêng, không thể suy ra chỉ từ điểm truy xuất.

Điểm RRF được giao diện hiển thị là **điểm xếp hạng tương đối đã chuẩn hóa**, chỉ dùng để sắp xếp đoạn. Nó không phải xác suất đúng, không phải phần trăm độ tin cậy và không được diễn giải thành “AI chắc chắn đúng 93%”.

## 3. Chạy bộ kiểm thử tại trang quản trị

1. Mở `/admin/rag` và nhập token quản trị theo cấu hình triển khai.
2. Mở tab **Đánh giá & báo cáo**.
3. Đọc 10 câu mặc định và sửa câu hỏi/nhãn dựa trên đúng giáo trình đã nạp. Bộ mặc định là bộ kiểm thử khởi đầu, không phải một chuẩn độc lập đã được chuyên gia xác nhận.
4. Chọn K = 3, 5 hoặc 8. K là số kết quả đầu tiên mà bộ đánh giá xem xét. Để so sánh phiên bản, luôn dùng cùng K.
5. Nhấn **Chạy đánh giá**. Những câu lỗi mạng/dịch vụ sẽ được ghi là lỗi và loại khỏi mẫu tính chỉ số; chạy lại các câu lỗi trước khi dùng số liệu trong báo cáo.
6. Đọc từng kết quả. Kiểm tra tiêu đề, nguồn, nội dung và xem nhãn tự động có hợp lý không. Nhãn tự động chỉ dò cụm từ đã khai báo, vì vậy có thể bỏ sót đoạn diễn đạt đồng nghĩa hoặc đánh dấu nhầm đoạn chứa từ khóa nhưng sai ý.
7. Tải **Báo cáo Markdown** để đưa vào thuyết minh; tải **CSV** để phân tích từng câu bằng Excel/Sheets; tải **JSON** để lưu toàn bộ kết quả chi tiết và tái xử lý sau này.

### Nhãn kỳ vọng `expectedGroups` nghĩa là gì?

Mỗi nhóm là một phương án OR; mọi cụm từ trong cùng một nhóm phải xuất hiện trong cùng một đoạn kết quả (AND). Ví dụ:

```json
{
  "id": "farnsworth",
  "query": "Farnsworth thay đổi tốc độ phát các ký tự ra sao?",
  "expectedGroups": [["Farnsworth", "khoảng cách"], ["Farnsworth", "phần tử"]],
  "reason": "Kiểm tra khái niệm Farnsworth"
}
```

Nội dung văn bản của một kết quả được gắn nhãn phù hợp nếu nó có cả “Farnsworth” và “khoảng cách”, hoặc có cả “Farnsworth” và “phần tử”. Metadata như tên nguồn/tiêu đề không đủ để tự làm một kết quả đạt nhãn. Chọn cụm từ đủ cụ thể; tránh từ quá ngắn như A, T, “máy” vì dễ khớp nhầm. Khi tài liệu dùng cách diễn đạt khác, hãy sửa nhãn hoặc đánh giá thủ công thay vì kết luận hệ thống sai chỉ vì không trùng nguyên văn.

## 4. Giải thích các thông số trong báo cáo

| Thông số | Ý nghĩa dễ hiểu | Cách diễn giải và giới hạn |
|---|---|---|
| Số câu kiểm thử | Tổng số câu trong bộ đã chạy | Ghi cả số thành công và số lỗi; mẫu quá nhỏ chỉ cho tín hiệu ban đầu. |
| K / Top K | Số đoạn đầu danh sách được kiểm tra, ví dụ Top 5 | K càng lớn càng tăng cơ hội có đoạn đúng trong danh sách, nhưng có thể đưa thêm đoạn nhiễu vào prompt. Cần giữ K cố định khi so sánh. |
| Hit@K | Tỷ lệ câu hỏi thành công có ít nhất một đoạn khớp nhãn trong Top K | 80% nghĩa là 8/10 câu có ít nhất một đoạn được bộ nhãn nhận diện; không có nghĩa 80% câu trả lời AI đúng. |
| Precision@K | Số vị trí kết quả khớp nhãn chia cho K × số câu chạy thành công | Đánh giá độ “sạch” của danh sách Top K. Bị ảnh hưởng bởi nhãn từ khóa và việc một câu có nhiều đoạn liên quan. |
| MRR@K | Trung bình nghịch đảo hạng của đoạn phù hợp đầu tiên | Nếu đoạn phù hợp đứng hạng 1 thì đóng góp 1; hạng 2 đóng góp 1/2; hạng 5 đóng góp 1/5; không thấy thì 0. Càng cao nghĩa là đoạn phù hợp thường xuất hiện sớm. |
| Thời gian truy xuất trung bình | Thời gian từ lúc giao diện gửi câu hỏi đến lúc nhận kết quả | Gồm độ trễ mạng và tạo embedding khi bật vector; không phải thời gian toàn bộ câu trả lời chatbot. Chỉ tính các câu chạy thành công. |
| Tỷ lệ không có kết quả | Phần trăm câu truy xuất thành công nhưng không nhận được đoạn nào | Không đồng nghĩa với AI trả lời sai. Một câu không có tài liệu phù hợp có thể là hành vi đúng nếu hệ thống nên từ chối suy đoán; cần xem nội dung câu hỏi. |
| Chế độ truy xuất | `hybrid-rrf`, `semantic-only`, `keyword-only`, `no-results` | Giúp biết lúc chạy có sử dụng cả vector và từ khóa hay đã rơi về chế độ dự phòng. `keyword-only` không chứng minh vector hỏng nếu chưa xem `vectorStatus`/cấu hình. |
| Trạng thái vector | Cho biết vector đã được cấu hình, trả kết quả, không thấy kết quả hay không truy cập được. | Đọc cùng chế độ truy xuất để biết có fallback hoặc lỗi mạng/quota/timeout hay không. | Không suy kết luận về chất lượng truy xuất từ một lượt bị lỗi dịch vụ. |
| Số ứng viên hợp nhất | Số đoạn duy nhất trước khi cắt danh sách xuống Top K. | Cho biết có bao nhiêu ứng viên để bộ xếp hạng lựa chọn. | Nhiều ứng viên không có nghĩa là nhiều đoạn phù hợp. |
| Điểm RRF | Điểm hợp nhất thứ hạng các danh sách | Dùng để so sánh vị trí các kết quả trong cùng lượt; không phải xác suất, không được báo là “độ tin cậy 0–1”. |
| Lỗi truy vấn | Mạng, quota, token hoặc dịch vụ trả lỗi | Không tính các câu lỗi vào chỉ số truy xuất. Cần khắc phục và chạy lại trước khi chốt báo cáo. |

### Ví dụ công thức

- `Hit@K = số câu có ít nhất 1 đoạn phù hợp trong Top K / số câu chạy thành công × 100%`.
- `Precision@K = tổng số đoạn phù hợp trong Top K / (K × số câu chạy thành công) × 100%`.
- `MRR@K = trung bình(1 / hạng đoạn phù hợp đầu tiên)`; không có đoạn phù hợp trong Top K thì điểm câu đó bằng 0.

Các chỉ số này đo truy xuất. Bộ gắn nhãn hiện tại tự động dò cụm từ và cần được người đánh giá rà soát; không nên gọi chúng là phép chấm ngữ nghĩa hoàn toàn tự động.

## 5. Đánh giá câu trả lời cuối cùng của AI

Báo cáo nghiêm túc cần thêm một lượt đánh giá thủ công tách biệt. Lấy mẫu tối thiểu 20–30 câu đại diện (nếu mới bắt đầu, có thể chạy toàn bộ 10 câu nền trước), bao gồm:

- Câu hỏi có đáp án rõ trong giáo trình.
- Câu diễn đạt khác với nguyên văn tài liệu.
- Câu hỏi nối tiếp cần ngữ cảnh.
- Câu hỏi dễ nhầm về ký hiệu/thuật ngữ.
- Câu mà kho tri thức không có đáp án.
- Câu có các nguồn mâu thuẫn hoặc tài liệu chưa xác định phiên bản.

Chấm mỗi tiêu chí 0–2 điểm, kèm ghi chú và đoạn nguồn dùng để kiểm tra:

| Tiêu chí | 0 điểm | 1 điểm | 2 điểm |
|---|---|---|---|
| Đúng nội dung | Sai hoặc trái với nguồn | Đúng một phần/còn thiếu điểm quan trọng | Đúng theo nguồn và không tự thêm dữ kiện |
| Bám nguồn (groundedness) | Có khẳng định quan trọng không được nguồn hỗ trợ | Có phần hỗ trợ nhưng còn suy diễn | Các khẳng định chuyên môn chính đều có căn cứ |
| Đủ ý và phù hợp câu hỏi | Không trả lời trọng tâm | Trả lời được một phần | Trả lời đúng trọng tâm, đủ ý cần thiết |
| Trích dẫn nguồn | Bịa/nhầm nguồn, trang hoặc tài liệu | Có nguồn nhưng khó đối chiếu | Tên tài liệu/đoạn/trang (nếu có) khớp thực tế |
| Xử lý thiếu căn cứ | Bịa hoặc khẳng định chắc chắn khi thiếu dữ liệu | Có nói chưa rõ nhưng vẫn suy đoán | Nêu rõ giới hạn, hỏi thêm hoặc từ chối kết luận đúng lúc |

Điểm tối đa là 10 cho mỗi câu. Báo cáo nên nêu **điểm trung bình trên các câu đã chấm**, số câu trong mẫu, tỷ lệ câu đạt trọn 2 điểm ở tiêu chí “Đúng nội dung” và “Bám nguồn”, cùng các lỗi điển hình. Đây là thang đánh giá nội bộ do dự án định nghĩa, không phải chuẩn công nghiệp phổ quát. Nên có người thứ hai rà soát một phần mẫu để giảm thiên lệch của một người chấm.

Không dùng một ngưỡng 90% hay 95% như chuẩn chính thức nếu chưa có căn cứ. Chạy lần đầu để lập mốc nền; sau đó thống nhất ngưỡng nghiệm thu với người hướng dẫn/đơn vị, ghi rõ đó là ngưỡng của dự án.

## 6. Mẫu nội dung để viết báo cáo

### 6.1. Mô tả giải pháp

> Hệ thống sử dụng kiến trúc RAG để truy xuất các đoạn tài liệu liên quan trước khi gửi ngữ cảnh cho mô hình Gemini. Câu hỏi được tìm theo ngữ nghĩa qua Upstash Vector khi dịch vụ được cấu hình; đồng thời, hệ thống dùng tìm kiếm từ khóa trên bộ kiến thức lõi. Các danh sách được hợp nhất bằng Reciprocal Rank Fusion (RRF), khử trùng lặp và giới hạn ở Top K đoạn. Đối với câu hỏi nối tiếp ngắn, hệ thống bổ sung câu hỏi trước đó để giảm mất ngữ cảnh.

Điều chỉnh đoạn này nếu cấu hình môi trường thực tế khác với mô tả, đặc biệt nếu vector chưa được cấu hình hoặc kho tài liệu chưa được nạp.

### 6.2. Mẫu kết quả (điền bằng số đo thật)

> Bộ kiểm thử gồm **[N] câu**, trong đó **[S] câu truy xuất thành công** và **[E] câu lỗi cần chạy lại**. Với K = **[K]**, Hit@K đạt **[x]%**, Precision@K đạt **[y]%**, MRR@K đạt **[z]%** và độ trễ trung bình phía trình duyệt là **[t1] ms** (cùng thời gian phía máy chủ **[t2] ms** nếu có). Có **[m] câu** không trả về đoạn nào. Các chỉ số phù hợp được tự động nhận diện bằng nhãn cụm từ đã xác định trước và đã/ chưa được rà soát thủ công. Những kết quả này phản ánh khả năng tìm tài liệu, **không trực tiếp chứng minh câu trả lời cuối cùng của AI đúng**.

> Trong lượt đánh giá câu trả lời riêng, nhóm đã chấm **[M] câu** theo năm tiêu chí: độ đúng, bám nguồn, đủ ý, trích dẫn và xử lý thiếu căn cứ. Điểm trung bình đạt **[a]/10**; **[b]/M** câu đạt mức tối đa ở cả hai tiêu chí độ đúng và bám nguồn. Các lỗi còn lại tập trung ở **[mô tả lỗi thực tế]**. Không được điền số liệu giả; xuất phát từ kết quả trang quản trị và phiếu chấm thủ công đã lưu.

### 6.3. Giải thích kết quả cho người không chuyên

Thay vì chỉ ghi “Hit@5 = 80%”, hãy viết: “Khi hỏi 10 câu đã chuẩn bị, 8 câu có ít nhất một đoạn tài liệu phù hợp xuất hiện trong 5 kết quả đầu. Chỉ số này cho biết khả năng tìm tài liệu, không cho biết 8 câu trả lời do AI sinh ra đều chính xác.”

Thay vì ghi “MRR = 63%”, giải thích: “Đoạn phù hợp thường đứng ở vị trí nào trong danh sách. Đoạn đúng đứng càng gần vị trí đầu, MRR càng cao; nếu không có đoạn phù hợp, câu đó nhận 0.”

## 7. Làm phép so sánh trước và sau nâng cấp

1. Chụp lại cấu hình và phiên bản mã nguồn trước thay đổi.
2. Lưu nguyên bộ câu hỏi, nhãn kỳ vọng, số tài liệu và Top K.
3. Chạy đánh giá trên bản trước và bản sau bằng cùng cấu hình.
4. Ghi riêng mọi khác biệt như embedding model, dữ liệu tài liệu, index, số chunk, cài đặt truy xuất hoặc thay đổi prompt.
5. Chỉ thay một thành phần mỗi lần nếu mục tiêu là biết thay đổi nào gây ra cải thiện.
6. Báo cả mức cải thiện, các trường hợp thoái lui, độ trễ và giới hạn phép đo.

Nếu đổi embedding model, phải lập chỉ mục lại các tài liệu bằng cùng model embedding mới trước khi so sánh. Không trộn vector được tạo từ các model khác nhau trong cùng một không gian tìm kiếm.

## 8. Bố cục báo cáo kỹ thuật được khuyến nghị

1. **Mục tiêu và phạm vi:** vì sao cần RAG, tài liệu nào được dùng và câu hỏi nào nằm ngoài phạm vi.
2. **Kiến trúc:** sơ đồ luồng câu hỏi → truy xuất → hợp nhất/xếp hạng → prompt → câu trả lời.
3. **Dữ liệu và cấu hình:** số tài liệu/chunk, embedding model, vector store, Top K, thời điểm đo, phiên bản mã nguồn.
4. **Phương pháp:** bộ câu hỏi, cách xây nhãn kỳ vọng, tiêu chí đánh giá thủ công và cách xử lý lỗi.
5. **Kết quả truy xuất:** bảng các chỉ số, kết quả theo từng câu và ví dụ thành công/thất bại.
6. **Kết quả câu trả lời:** phiếu chấm thủ công, độ đúng/bám nguồn, khả năng từ chối khi thiếu dữ liệu.
7. **Hạn chế và rủi ro:** nhãn từ khóa có thể bỏ sót đồng nghĩa, mẫu còn nhỏ, tài liệu chưa đủ, biến động mạng/model.
8. **Kết luận và kế hoạch:** điều đã cải thiện, điều chưa chứng minh được và bước sửa tiếp theo.

## 9. Tài liệu tham khảo kỹ thuật

- Google Cloud, *RAG evaluation and retrieval quality*: https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-evaluation
- Google Gemini API, *Embeddings*: https://ai.google.dev/gemini-api/docs/embeddings
- Upstash Vector, *Query vectors and metadata*: https://upstash.com/docs/vector/features/metadata-filtering

Các tài liệu tham khảo giúp hiểu phương pháp; kết luận báo cáo phải dựa vào kết quả đo của chính Morse Personal.
