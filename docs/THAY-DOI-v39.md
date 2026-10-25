# Thay đổi v39 — Hướng dẫn toàn site và sửa spotlight RAG

## Hướng dẫn cho người học

- Thêm `app/components/PageGuide.vue`, nút nhỏ “Tham quan” ở trang chủ và “Hướng dẫn” ở các trang học/luyện, đặt phía trên nút chatbot AI.
- Trang chủ dùng kịch bản tổng quan, lần lượt giới thiệu nhanh các khu vực và có nút “Chi tiết: …” để chuyển thẳng sang kịch bản chi tiết của trang đích.
- Các trang bảng mã, học ký hiệu, phản xạ, thi, thống kê, luyện theo phương pháp, lộ trình, huấn luyện viên, chatbot, tiến bộ, cài đặt và trợ giúp có kịch bản riêng.
- Khi chọn liên kết tới trang chủ, tham quan tổng quan khởi động từ bước đầu; khi chọn một trang chức năng, kịch bản chi tiết của trang đó tự mở.
- Spotlight tự cuộn tới vùng mục tiêu, phủ tối phần còn lại, có tiến độ, Trước/Tiếp theo/Bỏ qua/Hoàn tất và có thể đóng bằng Escape.
- Dùng `data-guide="..."` làm điểm neo để sau này cập nhật kịch bản mà không cần sửa logic của component.
- `PageGuide` không hiển thị trong khu vực `/admin`; trang quản trị RAG vẫn dùng kịch bản riêng.

## Sửa hướng dẫn quản trị RAG

- Điều chỉnh vị trí card hướng dẫn theo vị trí mục tiêu: ưu tiên bên đối diện khi đủ chỗ, nếu không thì đặt phía trên/dưới và giới hạn trong viewport.
- Card hướng dẫn được render qua `Teleport` với layer riêng, `z-index` cao hơn lớp phủ; không cho vùng được highlight che card.
- Sửa nhãn hiển thị bước để phân biệt “Giới thiệu” với các bước thao tác.

## Tệp chính

- `app/components/PageGuide.vue` — launcher và spotlight dùng chung.
- `app/content/page-guides.ts` — kịch bản tổng quan và kịch bản chi tiết từng trang.
- `app/layouts/default.vue` — mount hướng dẫn toàn site.
- `app/pages/admin/rag.vue` — sửa vị trí spotlight quản trị.
- Các trang và component có `data-guide` — điểm neo của từng bước.

## Kiểm tra

- `npm run check:sfc`: đạt.
- `npm run check:ts`: đạt.
- Đã kiểm tra tĩnh 55 target của guide đều có `data-guide` tương ứng.
- Chưa chạy production build hoặc kiểm thử tương tác trực tiếp trên trình duyệt trong môi trường chỉnh sửa; cần chạy build trong project có đầy đủ dependencies trước khi deploy.
