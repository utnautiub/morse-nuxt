# Vercel, PWA cache và màn hình trắng — v34

## Nguyên nhân khả dĩ đã sửa

Trong `nuxt.config.ts`, root shell `/` từng được thêm vào Workbox precache với `revision: null`. `null` nói với Workbox rằng URL này đã có version trong URL và không cần revision riêng. Nhưng `/` là URL ổn định, nội dung HTML thay đổi giữa các deploy. Kết quả có thể là HTML cũ còn trong precache trong khi các chunk JS có hash cũ đã bị dọn, khiến ứng dụng không khởi động và chỉ hết khi hard refresh.

v34 đặt revision theo `VERCEL_GIT_COMMIT_SHA` (hoặc `GITHUB_SHA`), fallback sang build timestamp. Mỗi deployment vì vậy có revision mới cho shell `/`, buộc Workbox tải shell mới và giữ quan hệ đúng giữa HTML cùng các chunk.

`vercel.json` thêm header no-cache cho `/`, `/sw.js` và manifest, đồng thời cho phép Service Worker scope ở `/`. Các asset có hash trong tên vẫn được Vercel cache theo cơ chế mặc định.

## Deploy khuyến nghị

1. Chép thay đổi từ `nuxt.config.ts`, `vercel.json` và ghi chú này vào repository hiện dùng. Không ghi đè `package-lock.json` đã có trong repository.
2. Commit rồi push lên GitHub; đợi deployment mới trên Vercel thành công. Giữ Framework Preset là Nuxt, Build Command `npm run build`; không dùng `npm run generate` nếu cần các API AI ở `server/api`.
3. Sau deployment đầu tiên có bản sửa, hãy xóa Service Worker lỗi cũ một lần trên máy thử: Chrome DevTools → Application → Service Workers → Unregister; Application → Storage → Clear site data. Việc này sẽ làm mất cache offline tại máy thử; chỉ thực hiện một lần khi đang online. Đóng/mở lại website khi có mạng để cài Service Worker mới.
4. Mở Cài đặt → Ứng dụng và ngoại tuyến → “Chuẩn bị dùng ngoại tuyến”, chờ xác nhận cache xong.
5. Thử tắt mạng, tải lại website, mở một vài trang, luyện mã Morse/phát âm thanh và lưu tiến độ. AI và đồng bộ máy chủ vẫn cần Internet.

## Kiểm tra nếu còn trắng màn hình

- Mở DevTools → Console và Network; xem có lỗi `Failed to fetch dynamically imported module`, `ChunkLoadError`, lỗi 404 của `/_nuxt/*.js`, hoặc lỗi IndexedDB.
- Trong Network, kiểm tra `/sw.js` trả 200 và có `Cache-Control: no-cache, no-store, must-revalidate`.
- Trong Application → Service Workers kiểm tra worker đang `activated` và không có registration cũ trên path/domain khác.
- Trong Vercel Deployments, xác nhận domain production trỏ đúng deployment mới nhất. Vercel build cache khác với cache Service Worker của từng trình duyệt; chỉ clear build cache khi log build chứng minh output được tái sử dụng sai.

## Giới hạn

Đây là sửa nguyên nhân cache có khả năng cao dựa trên source; vẫn phải kiểm thử trên production domain thật. Không thể xác nhận toàn bộ khả năng offline chỉ từ một production build. Người dùng phải mở ứng dụng khi có mạng trước để Workbox tải precache lần đầu.
