# Cập nhật dependency và kiểm tra bảo mật

Source này nâng mức Nuxt tối thiểu lên `4.6.2` để có bản vá route rules, chuyển icon sang package Vue mới `@lucide/vue`, và giới hạn tự động quét component vào file `.vue` để tránh tên `Badge`/`Button` bị trùng.

> Lưu ý khi nhận source: registry npm không truy cập được trong môi trường đóng gói, nên `package-lock.json` chưa thể tái tạo tại đây. Hãy đồng bộ lockfile trên máy có mạng trước khi commit hoặc dùng `npm ci`.

```bash
# Nuxt 4.6.2 yêu cầu Node mới hơn các bản cũ
node -v

# Đồng bộ package-lock.json với package.json mới
npm install

# Cập nhật các dependency bắc cầu có bản vá trong phạm vi semver
npm audit fix

# Xác nhận và kiểm tra
npm audit
npm run check
npm run build
```

Không dùng `npm audit fix --force` trước khi xem thay đổi phiên bản, vì lệnh đó có thể nâng cấp package vượt phạm vi tương thích. Nếu `npm audit` vẫn báo `node-forge` hoặc một dependency bắc cầu, xem phiên bản đang được cài (`npm ls node-forge fast-uri undici serialize-javascript @simple-git/argv-parser simple-git`) và đánh giá bản vá upstream; không kết luận đã an toàn chỉ từ thông báo `npm install` thành công.
