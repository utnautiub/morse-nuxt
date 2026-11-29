# Triển khai hệ thống tài khoản (Vercel + Supabase + Resend)

Tài liệu cho cán bộ kỹ thuật. Làm lần lượt; mỗi bước có cách kiểm tra.

## Kiến trúc

```
Trình duyệt (PWA, vẫn luyện được khi mất mạng)
 ├─ Supabase trực tiếp (khóa anon, được RLS bảo vệ)
 │    · đăng nhập tài khoản đơn vị
 │    · đồng bộ dữ liệu luyện tập (hàm SQL sync_records)
 │    · gửi trạng thái "đang học gì" (bảng presence, 20 giây/lần)
 │    · đọc danh sách, số liệu cho cán bộ (RLS lọc theo đơn vị)
 │    · nhận bài kiểm tra ngay lập tức (Realtime) + hỏi lại 30 giây/lần
 └─ Server Nuxt trên Vercel (/api/*, khóa service role)
      · đăng ký người dùng tự do, đổi mật khẩu
      · tạo tài khoản / nhập Excel / khóa / đặt lại mật khẩu
      · giao bài kiểm tra, phát đề, CHẤM LẠI bài nộp
      · nhật ký thao tác
```

Đáp án đề kiểm tra nằm trong bảng `exam_keys` mà trình duyệt không đọc được; điểm do server tính.

## 1. Tạo dự án Supabase (5 phút)

1. Vào https://supabase.com → **New project**. Region: **Southeast Asia (Singapore)**. Đặt mật khẩu database mạnh và cất ở nơi an toàn (không ghi vào tài liệu hay mã nguồn).
2. **SQL Editor → New query** → dán toàn bộ `supabase/schema.sql` → **Run**. Chạy lại nhiều lần vẫn an toàn. **Mỗi lần cập nhật phiên bản mới, chạy lại file này** để thêm cột/bảng mới (ví dụ cột chỉ tiêu luyện tập `units.target`).
3. **Project Settings → API**: chép `Project URL`, khóa `anon`/`publishable` và khóa `service_role`/`secret`.

Kiểm tra: **Table Editor** có các bảng `units`, `profiles`, `user_records`, `presence`, `exams`, `exam_keys`, `exam_assignments`, `audit_log`; tất cả đều có nhãn RLS enabled.

## 2. Cấu hình đăng nhập (Authentication)

**Authentication → URL Configuration**
- Site URL: `https://<tên-miền-vercel>`
- Redirect URLs: thêm `https://<tên-miền-vercel>/**` (và `http://localhost:3000/**` khi phát triển).

**Authentication → Sign In / Providers → Email**
- Bật *Email provider*, bật *Confirm email* (người dùng tự do phải xác nhận email).

**Authentication → Rate Limits**
- Tài khoản đơn vị đăng nhập thẳng từ trình duyệt (mỗi máy một IP). Nếu cả đơn vị dùng chung một đường Internet (chung IP), nâng *sign-ups and sign-ins* lên khoảng **300 / 5 phút** để cả đại đội đăng nhập cùng lúc không bị chặn.

## 3. Gửi email bằng Resend (xác nhận tài khoản, quên mật khẩu)

SMTP mặc định của Supabase chỉ gửi vài thư mỗi giờ, không đủ dùng thật.

1. Tạo tài khoản https://resend.com → **Domains → Add domain** → thêm các bản ghi DNS Resend yêu cầu và chờ *Verified*.
   *Không có tên miền riêng thì Resend chỉ gửi được tới email của chính chủ tài khoản Resend. Dùng tạm để demo được, nhưng triển khai thật cần tên miền.*
2. **API Keys → Create** (quyền *Sending access*).
3. Supabase → **Authentication → Emails → SMTP Settings** → bật *Custom SMTP*:

| Trường | Giá trị |
|---|---|
| Sender email | `no-reply@<tên-miền-đã-xác-minh>` |
| Sender name | `Morse` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | API key vừa tạo |

4. **Authentication → Emails → Templates**: dán 6 mẫu thư tiếng Việt trong `supabase/email-templates/` (tiêu đề và chỗ dán xem `supabase/email-templates/README.md`).

Kiểm tra: đăng ký thử một người dùng tự do; thư xác nhận đến trong khoảng 1 phút; xem trạng thái gửi ở **Resend → Emails**.

## 4. Biến môi trường trên Vercel

> Máy chủ API chạy ở **Singapore** (`vercel.json` → `"regions": ["sin1"]`), cùng khu vực với Supabase, để mỗi thao tác không phải đi vòng qua Mỹ. Nếu tạo dự án Supabase ở khu vực khác, đổi mã khu vực này cho khớp.

**Vercel → Project → Settings → Environment Variables** (Production và Preview):

| Tên | Giá trị |
|---|---|
| `NUXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NUXT_PUBLIC_SUPABASE_ANON_KEY` | khóa anon / publishable |
| `NUXT_SUPABASE_SERVICE_ROLE_KEY` | khóa service_role / secret (**giữ kín**) |
| `NUXT_PUBLIC_ACCOUNT_EMAIL_DOMAIN` | chỉ tên miền, không có `@`, vd. `tk.<tên-miền-của-bạn>` (phải giống hệt `.env`; **không đổi sau khi đã tạo tài khoản**) |

Sau đó **Redeploy**. Kiểm tra: mở trang web, góc trên có nút **Đăng nhập**.

> Khi chạy trên máy: sao chép `.env.example` thành `.env`, điền 4 giá trị trên rồi chạy `npm run dev`.

## 5. Tạo tài khoản quản trị đầu tiên

Trên máy có mã nguồn và file `.env`:

```bash
node scripts/supabase-admin.mjs create-admin quantri "Họ tên quản trị"
```

Lệnh in ra mật khẩu tạm; lần đăng nhập đầu sẽ bắt đổi mật khẩu.

## 6. Phân cấp quản lý, dựng đơn vị và tài khoản

| Cấp | Việc làm trên hệ thống |
|---|---|
| **Tiểu đoàn** (vai trò *quản trị*) | Lập đại đội, cấp tài khoản cán bộ đại đội; xem so sánh các đại đội, kết quả kiểm tra, nhật ký toàn hệ thống. Không phải quản lý từng học viên. |
| **Đại đội** | Lập / đổi tên / xóa trung đội của mình; cấp tài khoản cán bộ trung đội và học viên (kể cả nhập Excel); khóa, đặt lại mật khẩu; đặt chỉ tiêu luyện tập; giao, đóng, mở lại bài kiểm tra; xem nhật ký của mình và cán bộ trung đội thuộc quyền. |
| **Trung đội** | Theo dõi trực tiếp học viên; đặt chỉ tiêu luyện tập; xuất báo cáo; giao bài, giao thêm, cho làm lại, đóng / mở lại / xóa bài; quản lý tài khoản học viên; xem nhật ký của mình. |

1. Tài khoản tiểu đoàn → **Quản lý → Đơn vị & tài khoản** → thêm **Đại đội**, rồi **Thêm tài khoản** cán bộ đại đội.
2. Cán bộ đại đội đăng nhập → **Đơn vị & tài khoản** → thêm các **Trung đội**, tạo tài khoản cán bộ trung đội.
3. Học viên: cán bộ đại đội hoặc trung đội chọn **Nhập từ Excel → Tải file mẫu**, chỉ cần điền **họ và tên** (đại đội chọn thêm **đơn vị** trong danh sách thả xuống), chọn file, xem trước rồi bấm **Tạo**. Tên đăng nhập (Nguyễn Văn An → `annv`) và mật khẩu được tạo tự động; file kết quả tự tải về.
4. Lỡ mất file mật khẩu: **Mật khẩu chưa đổi** để xem lại, tải Excel hoặc **in phiếu phát** từng học viên; tài khoản nào không còn mật khẩu lưu thì bấm **Cấp mật khẩu mới**. Mật khẩu tạm được lưu mã hóa và tự xóa khi học viên đổi mật khẩu ở lần đăng nhập đầu.
5. Cán bộ trung đội vào **Theo dõi** → **Đặt chỉ tiêu luyện tập** (phút/ngày, độ chính xác tối thiểu, lời nhắn). Học viên thấy chỉ tiêu và tiến độ ở trang **Tài khoản** và **Tiến bộ**; bảng theo dõi chấm đạt / chưa đạt từng ngày. **Xuất báo cáo** để nộp số liệu lên cấp trên.

## 7. Dữ liệu mẫu cho buổi trình diễn (không dùng cho hệ thống thật)

```bash
node scripts/supabase-admin.mjs seed-demo
```

Lệnh tạo *Đại đội 1 (demo)* với 2 trung đội, 3 cán bộ và 12 học viên có lịch sử luyện 14 ngày. Mật khẩu chung `demo12345`:
- `demo.daidoi`: cán bộ đại đội
- `demo.td1`, `demo.td2`: cán bộ trung đội
- `demo.hv1` … `demo.hv12`: học viên (hv1–6 thuộc Trung đội 1)

Kịch bản demo gợi ý: máy A đăng nhập `demo.td1` mở **Quản lý**; máy B đăng nhập `demo.hv1` vào *Luyện Koch*. Máy A thấy hv1 chuyển sang 🟢 "Đang luyện". Máy A bấm **Giao kiểm tra**, máy B hiện ngay hộp thoại; hv1 làm bài, nộp; điểm hiện trên máy A.

### Dữ liệu luyện tập mẫu cho học viên đang có

Khi đã có danh sách học viên thật nhưng họ chưa kịp luyện (trước buổi trình diễn):

```bash
node scripts/supabase-admin.mjs seed-week 14   # 14 ngày luyện mẫu + 1 bài kiểm tra đã chấm / trung đội
node scripts/supabase-admin.mjs unseed-week    # xóa sạch dữ liệu mẫu, giữ nguyên dữ liệu thật
```

Mỗi học viên một kiểu (đều / thất thường / lười / chưa luyện), tiến bộ dần, có ký tự hay sai, giờ luyện sáng–trưa–tối. Bản ghi mẫu có mã `demo:` (học viên luyện thật thì lịch sử thật nằm riêng); bài kiểm tra mẫu ghi trong `scripts/.demo-seed.json`. Chạy lại `seed-week` sẽ thay dữ liệu mẫu cũ. **Khi trình bày, nói rõ đây là dữ liệu mẫu**, và chạy `unseed-week` trước khi đưa vào dùng thật.

## 8. Kiểm thử

```bash
npm test          # kiểm thử đơn vị (gồm đồng bộ theo tài khoản, thang điểm)
npm run test:sql  # chạy schema.sql trên Postgres nhúng và kiểm tra 34 quy tắc phân quyền RLS
```

## Vận hành

- **Sao lưu:** gói Free của Supabase không có sao lưu tự động hằng ngày để khôi phục. Định kỳ (hằng tuần) chạy `pg_dump` bằng chuỗi kết nối ở *Project Settings → Database*, hoặc xuất các bảng bằng *Table Editor → Export*.
- **Dự án bị tạm dừng:** dự án Free không có truy cập trong 7 ngày sẽ bị tạm dừng; vào Dashboard bấm *Restore*. Trước các buổi quan trọng nên mở ứng dụng một lần.
- **Giới hạn gói Free:** 500 MB database (mỗi học viên khoảng vài trăm KB/năm), 200 kết nối realtime đồng thời (vượt thì học viên vẫn nhận bài qua cơ chế hỏi lại 30 giây).
- **Máy dùng chung:** khi đăng xuất, ứng dụng gửi nốt dữ liệu rồi xóa dữ liệu cá nhân khỏi máy. Học viên luôn phải đăng xuất sau khi học trên máy chung.
- **Đổi khóa service role** nếu nghi bị lộ: Supabase → *Project Settings → API* → tạo khóa mới, cập nhật trên Vercel, redeploy.
