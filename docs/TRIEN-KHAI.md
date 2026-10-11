# Triển khai

## 1. Build tĩnh

```bash
npm install
npm run generate     # tạo .output/public
```

`.output/public` là toàn bộ ứng dụng (HTML, JS, CSS, âm thanh, service worker, manifest, icon).

## 2. Đưa lên mạng (bắt buộc HTTPS)

Trình duyệt chỉ cho cài app và bật offline trên **HTTPS** (hoặc `localhost`). Tải nguyên `.output/public` lên Netlify, Cloudflare Pages, GitHub Pages, Firebase Hosting, Vercel, hoặc nginx/Caddy của đơn vị. Định tuyến dùng hash nên **không cần cấu hình rewrite**.

- Đặt ở thư mục con (ví dụ `https://example.com/morse/`): build với `NUXT_APP_BASE_URL=/morse/ npm run generate`, và đặt `start_url`/`scope` trong `pwa.manifest` tương ứng.
- Máy chủ nên trả `sw.js` và `index.html` với `Cache-Control: no-cache`.
- **Lần mở đầu tiên cần có mạng**; từ đó dùng hoàn toàn offline. Có bản mới: ứng dụng hiện thông báo “Có bản mới” và người dùng bấm tải lại.

Chạy thử như thật trên máy: `npm run generate && npm run serve:static` → http://localhost:8080.

## 3. Cài vào máy người dùng

- **iPhone/iPad:** Safari → Chia sẻ → “Thêm vào Màn hình chính”.
- **Android (Chrome):** nút “Cài đặt” trên thanh thông báo của app, hoặc menu ⋮ → “Cài đặt ứng dụng”.
- **Windows/macOS (Chrome, Edge):** biểu tượng cài đặt trên thanh địa chỉ.

> iPhone/iPad: Safari có thể xóa dữ liệu của trang web **chưa cài** nếu 7 ngày không dùng. Hãy cài vào màn hình chính và bật đồng bộ hoặc xuất sao lưu định kỳ.

## 4. Máy chủ đồng bộ

```bash
node backend/sync-server/server.mjs --port 8080 --static .output/public --data /duong/dan/du-lieu
```

Lưu mỗi “mã đồng bộ” thành một tệp JSON; sao lưu = sao chép thư mục dữ liệu. Phải chạy sau HTTPS (nginx/Caddy). Người dùng: **Cài đặt → Đồng bộ và sao lưu** → nhập địa chỉ máy chủ và mã. Bản này chưa có tài khoản/vai trò; để dùng cho cả đơn vị xem `docs/LO-TRINH.md`.

## 5. Cập nhật phiên bản

Build lại và thay nội dung thư mục trên máy chủ. Workbox đổi tên cache theo nội dung nên thiết bị người dùng tự nhận bản mới ở lần mở có mạng kế tiếp.
