# Thay đổi v32 — chuẩn bị dependency trước deploy

## Đã sửa trong manifest

- Thêm `overrides.glob = 13.0.6` để các dependency gián tiếp không còn cài nhánh `glob@10`/`glob@11` đã bị deprecated.
- Thêm `allowScripts["esbuild@0.28.2"] = true` theo kiểu pin phiên bản, thay vì mở install scripts cho mọi package. `esbuild` cần chạy postinstall để chọn binary phù hợp với nền tảng.
- Không dùng `npm audit fix --force` và không tự đổi major của Nuxt/Vue.

## Trạng thái xác minh

- `package.json` parse hợp lệ và có các cấu hình ở trên.
- Không thể chạy `npm install`, `npm audit` hoặc production build trong môi trường tạo ZIP này vì truy cập `registry.npmjs.org` lỗi `EAI_AGAIN`; project ZIP đầu vào cũng không có `package-lock.json`.
- Vì log đầu vào chỉ có tổng số `7 high severity vulnerabilities`, không có tên package/advisory, **chưa thể xác nhận bảy lỗ hổng đó đã được khắc phục**. Override glob xử lý cảnh báo deprecated đã nêu; không được xem đây là bằng chứng rằng toàn bộ audit đã sạch.

## Cần hoàn tất trước deploy

Từ thư mục gốc project, chạy trên môi trường có thể truy cập npm registry:

```bash
npm install
npm audit --json > npm-audit.json
npm audit --audit-level=high
npm run check
npm run typecheck
npm run build
```

Nếu audit vẫn báo high, xem `npm-audit.json` để xử lý từng advisory. Có thể thử `npm audit fix` (không có `--force`) nếu npm xác định được bản vá tương thích; kiểm tra lại test/build sau khi cập nhật. Không deploy khi còn high severity chưa được đánh giá.

Sau khi chấp nhận dependency tree, commit `package-lock.json` để CI/deploy dùng `npm ci` và không tự resolve lại cây dependency ở mỗi lần deploy.
