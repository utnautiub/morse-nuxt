# Nguồn tài liệu Morse cho RAG (tiếng Việt)

Tài liệu Morse **không nằm trong mã**. 13 tệp Markdown tiếng Việt nằm ở thư mục `tai-lieu-rag/`; bạn nạp từng tệp qua `/admin/rag` (cần Upstash Vector + Gemini embedding). Mỗi mục là **bản tóm tắt tự viết** bằng tiếng Việt từ nguồn ghi trong trường `source`; số liệu và quy tắc kỹ thuật giữ đúng theo nguồn, câu chữ không sao chép.

## Danh mục nguồn và giấy phép

| Nguồn | Nội dung dùng | Giấy phép / cách xử lý |
|---|---|---|
| ITU-R M.1677-1 (10/2009), International Morse code. https://www.itu.int/rec/R-REC-M.1677-1-200910-I/en | Độ dài tín hiệu và khoảng nghỉ; ý nghĩa dấu `=` và `+`; prosign; cách gửi số, phân số, dấu đặc biệt | Văn bản ITU, tải miễn phí nhưng bản quyền thuộc ITU. **Chỉ tóm tắt**; muốn dịch toàn văn cần xin phép ITU. |
| US Army/Air Force TM 11-459 "International Morse Code (Instructions)", 1957. https://archive.org/details/Tm11-4591957 | Phương pháp code-voice, quy trình luyện thu, đo tiến bộ, lỗi thường gặp, kỹ thuật phát bằng manip | Tài liệu chính phủ Mỹ, kho lưu ghi "Public Domain Mark". **Có thể dịch toàn văn** và nạp. |
| TM 11-454 "The Radio Operator", 1942 (govinfo.gov); FM 24-5 Basic Field Manual Signal Communication; TM 29 Telegraph Operator Instructors Guide, 1925 | Quy trình điện báo vô tuyến, huấn luyện báo vụ | Tài liệu chính phủ Mỹ (phạm vi công cộng). Chưa tóm tắt; nên đọc và chọn phần liên quan trước khi nạp. |
| Morse Code World (morsecode.world): Farnsworth, Wordsworth, keyers/iambic | Công thức Farnsworth, iambic A/B | © tác giả trang. Chỉ tóm tắt và dẫn nguồn. |
| Long Island CW Club (LICW): tóm tắt báo cáo Koch 1936, hướng dẫn prosign và mã Q | Nguyên lý Koch, prosign | © LICW. Chỉ tóm tắt; không chép bảng hay đoạn văn. |
| CW Academy (CWops) Fundamental Curriculum | Quy trình học: ký tự 25 WPM với Farnsworth, mục tiêu 10–13 WPM | © CWops. Chỉ tóm tắt. |
| W. G. Pierpont N0HFF, *The Art and Skill of Radio-Telegraphy* (3rd ed.) | Giáo trình luyện thu toàn diện | Giấy phép chưa rõ ràng; **chưa dùng**. Cần liên hệ tác giả trước khi nạp hoặc dịch. |
| Wikipedia (EN, VI): Morse code, Prosigns for Morse code, Q code, Telegraph key | Có thể làm nguồn tham khảo bổ sung | CC BY-SA 4.0: được dịch và nạp nếu ghi công, dẫn giấy phép, giữ cùng giấy phép cho bản dịch. **Phiên làm việc này không truy cập được Wikipedia nên chưa dùng.** |

Các trang tin tức tiếng Việt về "mã Morse là gì" cho kết quả khá sơ sài và không nêu nguồn kỹ thuật, nên không dùng làm căn cứ.

## Nguyên tắc ghi nguồn trong RAG

- Mỗi mục có `source` ghi rõ tên tài liệu, đường dẫn và "tóm tắt". Mục nào có chi tiết chưa xác nhận (ví dụ quy trình của HL_MORSE_HV) đều ghi rõ trong `source` và nội dung.
- Không để trợ lý trích nguyên văn nguồn có bản quyền; câu trả lời nên nêu ý và dẫn nguồn.

## Cách nạp

1. Mở `/admin/rag`, chọn nạp văn bản (hoặc nạp tệp `.md`).
2. Với mỗi tệp trong `tai-lieu-rag/`: mã tài liệu = dòng "Mã tài liệu" ở đầu tệp, tiêu đề = dòng `#`, nguồn = dòng "Nguồn", nhóm = dòng "Nhóm"; dán phần nội dung.
3. Chạy bộ kiểm thử ở tab đánh giá và xem từng kết quả.

Mỗi lần nạp tối đa 22.000 ký tự; tài liệu dài (ví dụ TM 11-459) cần dịch và tách theo chương.

Lưu ý: tài liệu nạp qua trang quản trị chỉ được truy xuất bằng nhánh **ngữ nghĩa**. Nhánh từ khóa chỉ quét giáo trình lõi trong mã. Nếu chưa cấu hình Upstash thì tài liệu nạp thêm sẽ không được dùng.

## Chất lượng tìm kiếm

Nhánh từ khóa (chỉ giáo trình lõi) đã được sửa: khớp nguyên từ, trọng số IDF, thưởng cụm từ, loại kết quả quá yếu. Chất lượng nhánh ngữ nghĩa với 13 tài liệu này **chưa đo**; cần đo ở tab đánh giá của `/admin/rag` bằng bộ câu hỏi do người khác viết.
