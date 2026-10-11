# Máy chủ đơn vị (bản nháp đã kiểm thử API)

Tài khoản (quản trị / giáo viên / học viên), lớp, giao bài thi, chấm điểm phía máy chủ, tiến bộ lớp, CSV, sao lưu, đồng bộ theo tài khoản. Không cần cài gói nào (Node 18+).

```bash
npm run generate                                # tạo .output/public (ứng dụng Nuxt dạng tĩnh)
node backend/unit-server/server.mjs --org "Tên đơn vị" --port 8080 --static .output/public
node backend/unit-server/test-api.mjs           # 41 kiểm tra API
```

Lần đầu, tạo quản trị viên (ứng dụng Nuxt chưa có màn hình này, xem docs/LO-TRINH.md):

```bash
curl -X POST localhost:8080/api/setup -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"mat-khau-dai-8+","name":"Quản trị"}'
```

Biến môi trường: `PORT`, `DATA_DIR`, `STATIC_DIR`, `ORG_NAME`, `REQUIRE_LOGIN=0|1`, `CORS_ORIGIN`, `TRUST_PROXY=1` (khi đứng sau nginx/Caddy để lấy đúng IP khi chặn dò mật khẩu).

Dữ liệu nằm trong `DATA_DIR` (`store.json`, `sync/<id>.json`, `secret.key` — **giữ kín `secret.key`**, mất nó thì mọi người phải đăng nhập lại). Sao lưu: tải `GET /api/admin/backup` hoặc sao chép thư mục dữ liệu.

Thư mục `deploy/` chứa Dockerfile, docker-compose và Caddyfile (HTTPS tự động) — **chưa chạy thử**.
