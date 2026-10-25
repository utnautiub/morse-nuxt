# Thay đổi v38

- Thêm tour onboarding dạng spotlight cho trang `/admin/rag`.
- Tự khởi động một lần sau khi xác thực quản trị thành công ở trình duyệt mới; có thể mở lại từ nút “Hướng dẫn từng bước”.
- Tô viền mục tiêu, làm tối khu vực xung quanh bằng SVG mask, tự cuộn và tự căn vị trí bảng hướng dẫn.
- Tour chuyển tab tương ứng khi qua phần Kiểm thử truy xuất và Cấu hình.
- Bổ sung điều hướng Quay lại/Tiếp theo/Bỏ qua/Hoàn tất và hỗ trợ Escape.
- Lưu trạng thái đã xem tour trong localStorage, không lưu token trong khóa này.
- Chuyển xóa file đang chọn từ biểu thức template sang hàm `clearSelectedFile`, khắc phục cảnh báo checker về `fileInput.value` trong template.

Kiểm tra tĩnh: `npm run check:sfc` đạt (96 Vue SFC), `npm run check:ts` đạt (66 TypeScript). Chưa xác nhận production build hoặc test trình duyệt.
