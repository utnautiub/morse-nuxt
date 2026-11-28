# Mẫu thư Supabase (tiếng Việt)

Sinh bằng `node scripts/email-templates.mjs` (sửa nội dung trong script rồi chạy lại).

Cách dùng: Supabase → **Authentication → Emails → Templates** → chọn từng mục → dán **Subject** và toàn bộ nội dung file `.html` vào **Body** (chế độ Source) → **Save**.

| Mục trong Supabase | Subject | File |
|---|---|---|
| Confirm sign up | `Xác nhận email để kích hoạt tài khoản Morse` | `confirm-signup.html` |
| Invite user | `Bạn được mời tham gia Morse` | `invite-user.html` |
| Magic link or OTP | `Liên kết đăng nhập Morse` | `magic-link.html` |
| Change email address | `Xác nhận đổi email tài khoản Morse` | `change-email.html` |
| Reset password | `Đặt lại mật khẩu Morse` | `reset-password.html` |
| Reauthentication | `Mã xác minh Morse: {{ .Token }}` | `reauthentication.html` |

Logo trong thư lấy từ `{{ .SiteURL }}/icons/morse-logo.png`, nên **Site URL** (Authentication → URL Configuration) phải là tên miền web thật (https).
