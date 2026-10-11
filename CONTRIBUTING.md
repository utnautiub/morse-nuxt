# Làm việc nhóm

1. Tạo nhánh từ `main`: `feature/ten-viec` hoặc `fix/ten-loi`; commit nhỏ, rõ ràng.
2. Trước khi mở Pull Request: `npm run check` và `npm run typecheck` phải qua. Nếu đụng giao diện: chạy `npm run dev`, thử **giao diện sáng/tối** và **màn hình điện thoại** (~375px). Nếu đụng offline/đồng bộ/thi: thử `npm run generate` + `npm run serve:static`, ngắt mạng và mở lại.
3. Ít nhất một người xem lại trước khi gộp; CI chạy kiểm tra và build.

## Quy ước mã

- TypeScript; `<script setup lang="ts">`; component một tệp một việc. **Logic thuần để trong `app/utils/**` kèm test** (`tests/unit/*.test.ts`); không import Vue/Nuxt trong đó.
- Màn hình phức tạp: logic ở composable trả về `reactive(...)`, component con chỉ hiển thị.
- Chữ hiển thị cho người dùng: tiếng Việt có dấu.
- Dữ liệu người dùng qua `useSyncedRecord` hoặc store; khi đổi cấu trúc dữ liệu **chỉ thêm trường mới và đọc với giá trị mặc định** để dữ liệu cũ vẫn chạy (xem `normalizeSettings`).
- Không commit `node_modules/`, `.nuxt/`, `.output/`, dữ liệu máy chủ (`backend/*/data`).
