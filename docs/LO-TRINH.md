# Lộ trình: dùng cho cả đơn vị

## Hiện trạng (thành thật)

| Phần | Trạng thái |
|---|---|
| Ứng dụng cho **cá nhân** (luyện, tự kiểm tra, thống kê, offline, PWA) | Đã viết bằng Nuxt; logic đã có test, giao diện Vue **chưa được chạy thử** (xem `README.md`, mục “Trạng thái kiểm thử”) |
| Đồng bộ nhiều thiết bị của một người bằng **mã đồng bộ** (`backend/sync-server`) | Máy chủ đã kiểm thử; phía ứng dụng (`utils/db/sync.ts`) có test với máy chủ giả |
| `backend/unit-server`: **tài khoản, vai trò, lớp, giao bài thi, chấm điểm phía máy chủ, tiến bộ lớp, CSV, sao lưu** | API đã viết và kiểm thử (`node backend/unit-server/test-api.mjs`, 41 điều kiện đạt) |
| Giao diện đăng nhập, trang học viên / giáo viên / quản trị trong ứng dụng | **Chưa làm** |
| Docker + HTTPS (`backend/unit-server/deploy/`) | Bản nháp, **chưa chạy thử** |

## Việc cần làm, theo thứ tự

1. **`app/stores/auth.ts`** (Pinia): lưu `{ url, token, user }`, hàm `api(method, path, body)` gửi `Authorization: Bearer`, xử lý 401, nhớ người dùng để mở app offline khi đã đăng nhập.
2. **Đồng bộ theo tài khoản**: trong `app/utils/db/sync.ts`, khi đã đăng nhập thì gửi `Authorization: Bearer` thay cho `X-Sync-Code` (giao thức `POST /api/sync` giữ nguyên).
3. **Đăng nhập**: trang `/login` + middleware (`app/middleware/auth.global.ts`) khi `GET /api/info` trả `requireLogin: true`; đổi mật khẩu; thẻ “Tài khoản” trong Cài đặt.
4. **Học viên — “Bài thi được giao”**: trang `pages/assigned/index.vue` + `pages/assigned/[id].vue`, dùng lại `components/exam/*`. Nộp bài = `putData('sub:<attemptId>', 'submission', { examId, attemptId, startedAt, submittedAt, usedSec, typed })`; đồng bộ nền tự gửi; máy chủ chấm và trả lại session `s:ex:<attemptId>` hiện trong “Tiến bộ”. Bài “bảo mật” gọi `POST /api/exams/:id/start` khi có mạng.
5. **Giáo viên**: `pages/teacher/classes.vue`, `exams.vue`, `results.vue` (lớp, tiến bộ cả lớp, giao bài, bảng điểm, chi tiết bài làm, CSV).
6. **Quản trị**: `pages/admin/users.vue` (tạo, nhập hàng loạt, khóa, đặt lại mật khẩu, sao lưu).
7. **Triển khai**: chạy thử Docker/Caddy, hướng dẫn mạng nội bộ không có tên miền công khai.
8. **e2e** (Playwright): học viên làm bài khi offline → có mạng → giáo viên thấy điểm.

## API của `backend/unit-server`

Tất cả trả JSON; lỗi có dạng `{ "error": "thông báo tiếng Việt" }`. Xác thực bằng `Authorization: Bearer <token>`.

| Phương thức, đường dẫn | Ai dùng | Việc |
|---|---|---|
| `GET /api/info` | không cần đăng nhập | Tên đơn vị, có bắt buộc đăng nhập không, có cần thiết lập lần đầu không |
| `POST /api/setup` | lần đầu | Tạo quản trị viên đầu tiên |
| `POST /api/login` · `GET /api/me` · `POST /api/me/password` | mọi người | Đăng nhập, thông tin mình, đổi mật khẩu |
| `GET/POST /api/users` · `POST /api/users/import` · `PATCH/DELETE /api/users/:id` | quản trị (giáo viên: xem/nhập học viên) | Tài khoản |
| `GET/POST /api/classes` · `PATCH/DELETE /api/classes/:id` · `GET /api/classes/:id/progress` | giáo viên, quản trị | Lớp và tiến bộ cả lớp |
| `GET/POST /api/exams` · `PATCH/DELETE /api/exams/:id` | giáo viên giao; học viên xem bài của mình | Bài thi được giao |
| `POST /api/exams/:id/start` | học viên | Bắt đầu lượt thi “bảo mật” |
| `GET /api/exams/:id/results` · `…/results.csv` · `GET /api/attempts/:id` | giáo viên | Bảng điểm, CSV (UTF-8 BOM), chi tiết bài làm |
| `POST /api/sync` | đã đăng nhập | Đồng bộ dữ liệu cá nhân; bản ghi `submission` được chấm tại máy chủ |
| `GET /api/admin/backup` | quản trị | Tải toàn bộ dữ liệu |

## Quyết định thiết kế (đã cài đặt ở máy chủ)

- **Nộp bài đi qua đồng bộ** nên học viên làm bài khi mất mạng vẫn nộp được; máy chủ chấm lại, **không tin điểm do máy học viên báo**; học viên không thể tự ghi điểm thi; nộp lặp hoặc vượt số lượt bị bỏ qua.
- **Bài “bảo mật”** chỉ gửi bản điện khi bấm bắt đầu (cần mạng). Bài thường gửi sẵn bản điện để làm hoàn toàn offline, **đổi lại người rành kỹ thuật có thể đọc đáp án trong bộ nhớ máy**.
- **Muộn** tính theo giờ nộp trên máy học viên; bài quan trọng nên dùng “bảo mật”.
- **Bảo mật cơ bản**: mật khẩu băm scrypt; token HMAC-SHA256 hạn 30 ngày (đổi mật khẩu hoặc khóa tài khoản làm token hết hiệu lực); khóa đăng nhập 10 phút sau 8 lần sai; không mở CORS mặc định; tiêu đề bảo mật và CSP.
- **Lưu trữ**: tệp JSON ghi nguyên tử, đủ cho vài trăm tài khoản; lớn hơn nên chuyển SQLite/PostgreSQL.
- **Chưa có**: quên mật khẩu qua email, SSO/LDAP, nhật ký thao tác.
