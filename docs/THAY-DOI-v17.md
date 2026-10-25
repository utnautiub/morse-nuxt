# Morse Personal v17 — modal dùng chung, lộ trình cá nhân và thu nước chảy

## Modal dùng chung

`app/composables/useSystemDialog.ts` cung cấp `alert`, `confirm` và `prompt`; `SystemDialogHost.vue` là host toàn cục được gắn trong `app/app.vue`. Dùng `await useSystemDialog().confirm({ title, description, confirmText, cancelText, destructive })` thay cho `window.confirm`. Modal có nút xác nhận/hủy, đóng bằng Escape, đóng khi bấm nền và giao diện đồng nhất trên điện thoại/máy tính.

## Lịch sử có phân trang

`ProgressHistoryCard.vue` có lựa chọn 10, 15, 25 hoặc 50 bản ghi mỗi trang, nút chuyển trang, số trang hiện tại và bộ lọc Tất cả/Luyện/Thi. Đổi bộ lọc hoặc số bản ghi sẽ trở về trang đầu. Xóa một phiên dùng modal chung.

## Bài luyện của tôi

Trang `/plans` quản lý hai loại nguồn:

- **Bạn tạo:** có thể tạo/sửa/xóa lộ trình, mỗi lộ trình có tối đa 8 bước. Mỗi bước chọn phương pháp, thời lượng, ký tự tập trung và có thể bật thu nước chảy.
- **AI đề xuất:** lưu từ Huấn luyện viên AI, gắn nhãn chỉ đọc và không có nút sửa. Có thể bắt đầu từng bước hoặc xóa kế hoạch khỏi thiết bị.

Dữ liệu lưu qua kho offline-first hiện có (`practice-plan` trong IndexedDB/localStorage fallback); không tạo thêm kho lưu trữ riêng. Kế hoạch AI được lưu khi người dùng nhấn “Lưu vào Bài luyện của tôi”.

## Thu nước chảy

Trong các trang luyện thu, có tùy chọn **Thu nước chảy (ghi lùi một ký tự)**. Khi ký tự tín hiệu tiếp theo bắt đầu, băng thu trực quan chốt phần trả lời trước đó; ký tự cuối giữ ở vùng chờ đến khi kiểm tra. Ô nhập vẫn nhận nội dung để chấm toàn bộ bản thu, nhưng chữ được làm trong suốt trong chế độ này để người học theo dõi băng thu trễ một ký tự. Khi bật từ lộ trình tùy chỉnh, đáp án bản điện được ẩn tự động. Chế độ này chỉ dành cho luyện thu, không áp dụng trò chơi phản xạ hoặc thi kiểm tra.
