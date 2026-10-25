# Morse Personal v27 — Vị trí nút Quản lý quyền AI

## Thay đổi

- Giai đoạn 2 và Giai đoạn 3 đều có nút **Quản lý quyền AI** ở dưới cùng của chính section.
- Hai nút dùng cùng một đường dẫn `/settings?focus=ai-consent`, nên thay đổi quyền vẫn tập trung ở một nơi và không tạo hai cấu hình khác nhau.
- Dòng trạng thái cho biết quyền chia sẻ AI đang bật hay tắt được đặt cạnh nút ở cuối từng giai đoạn.
- Giữ nguyên chatbot luyện Morse, cấu hình model/API key và các luồng AI hiện có.

## Xác minh

- Đã kiểm tra markup để bảo đảm mỗi giai đoạn 2 và 3 có đúng một liên kết Quản lý quyền AI tại phần cuối section, cùng đích điều hướng.
- Chưa chạy được `node scripts/check-sfc.mjs`, kiểm tra TypeScript đầy đủ hoặc production build trong môi trường đóng gói vì thiếu `node_modules`; Node có sẵn là v22.16.0 trong khi `package.json` yêu cầu `^22.22.3 || ^24.15.0 || >=26.0.0`.
