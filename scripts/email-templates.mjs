// Sinh mẫu thư tiếng Việt cho Supabase Auth (Authentication → Emails → Templates).
//   node scripts/email-templates.mjs
// Kết quả: supabase/email-templates/*.html + README.md (tiêu đề thư, chỗ dán).
// Thư dùng bảng + style inline để hiển thị đúng trên Gmail, Outlook, điện thoại.
import fs from 'node:fs'
import path from 'node:path'

const C = { bg: '#FBF6EC', card: '#FFFFFF', border: '#EADFCB', text: '#2A211B', muted: '#7A6E63', primary: '#B11A2E', soft: '#FBEDEE' }
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif"

// "MORSE" bằng chấm–gạch, giống trang đăng nhập.
const signal = '-- --- .-. ... .'.split('').map(c => c === ' '
  ? '<td style="width:10px"></td>'
  : `<td style="padding:0 2px"><div style="width:${c === '-' ? 22 : 8}px;height:8px;border-radius:4px;background:${C.primary};font-size:0;line-height:0">&nbsp;</div></td>`).join('')

const button = (href, label) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px">
  <tr><td bgcolor="${C.primary}" style="border-radius:10px">
    <a href="${href}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:10px">${label}</a>
  </td></tr>
</table>`

const code = token => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px"><tr>
  <td style="background:${C.soft};border:1px dashed ${C.primary};border-radius:12px;padding:16px 28px;font-family:'SFMono-Regular',Consolas,'Courier New',monospace;font-size:30px;font-weight:700;letter-spacing:8px;color:${C.primary}">${token}</td>
</tr></table>`

const fallback = href => `
<p style="margin:16px 0 0;font-size:12px;line-height:18px;color:${C.muted}">Nút không bấm được? Sao chép liên kết này vào trình duyệt:<br>
<a href="${href}" style="color:${C.primary};word-break:break-all">${href}</a></p>`

const note = html => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px"><tr>
  <td style="border-top:1px solid ${C.border};padding-top:16px;font-size:13px;line-height:20px;color:${C.muted}">${html}</td>
</tr></table>`

function layout({ preheader, eyebrow, title, body }) {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${C.bg};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg}">
<tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;font-family:${FONT};color:${C.text}">
    <!-- Thương hiệu -->
    <tr><td style="padding:0 4px 18px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="width:44px;height:44px;background:#FFFFFF;border:1px solid ${C.border};border-radius:12px;text-align:center;vertical-align:middle">
          <img src="{{ .SiteURL }}/icons/morse-logo.png" width="30" height="30" alt="Morse" style="display:inline-block;border:0;vertical-align:middle">
        </td>
        <td style="padding-left:12px;line-height:1">
          <div style="font-size:17px;font-weight:600;letter-spacing:-0.3px;color:${C.text}">Morse</div>
          <div style="margin-top:5px;font-size:10px;font-weight:500;letter-spacing:2px;color:${C.muted}">LUYỆN TÍN HIỆU</div>
        </td>
      </tr></table>
    </td></tr>

    <!-- Thẻ nội dung -->
    <tr><td style="background:${C.card};border:1px solid ${C.border};border-radius:16px;overflow:hidden">
      <div style="height:6px;background:${C.primary};font-size:0;line-height:0;border-radius:16px 16px 0 0">&nbsp;</div>
      <div style="padding:32px 36px 34px">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:22px"><tr>${signal}</tr></table>
        <div style="font-size:12px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:${C.primary}">${eyebrow}</div>
        <h1 style="margin:8px 0 14px;font-size:26px;line-height:32px;font-weight:700;letter-spacing:-0.6px;color:${C.text}">${title}</h1>
        <div style="font-size:15px;line-height:24px;color:${C.text}">${body}</div>
      </div>
    </td></tr>

    <!-- Chân thư -->
    <tr><td style="padding:20px 8px 0;text-align:center;font-size:12px;line-height:18px;color:${C.muted}">
      Thư tự động từ hệ thống <a href="{{ .SiteURL }}" style="color:${C.muted}">Morse · Luyện tín hiệu</a>. Vui lòng không trả lời thư này.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>
`
}

const P = t => `<p style="margin:0 0 12px">${t}</p>`
const URL = '{{ .ConfirmationURL }}'

const templates = [
  {
    file: 'confirm-signup', menu: 'Confirm sign up', subject: 'Xác nhận email để kích hoạt tài khoản Morse',
    preheader: 'Còn một bước nữa: xác nhận email để bắt đầu lưu tiến bộ luyện tập.',
    eyebrow: 'Kích hoạt tài khoản', title: 'Xác nhận địa chỉ email',
    body: P('Chào bạn,') + P('Cảm ơn bạn đã đăng ký Morse. Bấm nút bên dưới để xác nhận <b>{{ .Email }}</b> là email của bạn và hoàn tất đăng ký.')
      + button(URL, 'Xác nhận email') + fallback(URL)
      + note('Sau khi xác nhận, lịch sử luyện tập được lưu theo tài khoản và dùng được trên mọi thiết bị.<br>Nếu bạn không đăng ký Morse, hãy bỏ qua thư này; tài khoản sẽ không được kích hoạt.'),
  },
  {
    file: 'invite-user', menu: 'Invite user', subject: 'Bạn được mời tham gia Morse',
    preheader: 'Nhận lời mời để tạo tài khoản luyện tín hiệu Morse.',
    eyebrow: 'Lời mời', title: 'Bạn được mời tham gia Morse',
    body: P('Chào bạn,') + P('Bạn vừa được mời dùng Morse, ứng dụng luyện thu phát tín hiệu Morse. Bấm nút bên dưới để nhận lời mời và đặt mật khẩu.')
      + button(URL, 'Nhận lời mời') + fallback(URL)
      + note('Nếu bạn không mong đợi lời mời này, hãy bỏ qua thư.'),
  },
  {
    file: 'magic-link', menu: 'Magic link or OTP', subject: 'Liên kết đăng nhập Morse',
    preheader: 'Liên kết đăng nhập một lần vào Morse.',
    eyebrow: 'Đăng nhập', title: 'Đăng nhập vào Morse',
    body: P('Bấm nút bên dưới để đăng nhập. Liên kết chỉ dùng được một lần.')
      + button(URL, 'Đăng nhập') + P('<span style="color:' + C.muted + ';font-size:13px">Hoặc nhập mã:</span>') + code('{{ .Token }}')
      + note('Nếu bạn không yêu cầu đăng nhập, hãy bỏ qua thư này; tài khoản của bạn vẫn an toàn.'),
  },
  {
    file: 'change-email', menu: 'Change email address', subject: 'Xác nhận đổi email tài khoản Morse',
    preheader: 'Xác nhận địa chỉ email mới cho tài khoản Morse.',
    eyebrow: 'Bảo mật tài khoản', title: 'Xác nhận đổi email',
    body: P('Có yêu cầu đổi email đăng nhập Morse:') + `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 4px;font-size:14px">
  <tr><td style="padding:4px 14px 4px 0;color:${C.muted}">Email cũ</td><td style="padding:4px 0">{{ .Email }}</td></tr>
  <tr><td style="padding:4px 14px 4px 0;color:${C.muted}">Email mới</td><td style="padding:4px 0;font-weight:600">{{ .NewEmail }}</td></tr>
</table>` + button(URL, 'Xác nhận email mới') + fallback(URL)
      + note('Nếu bạn không yêu cầu thay đổi này, <b>đừng bấm nút</b> và hãy đổi mật khẩu ngay.'),
  },
  {
    file: 'reset-password', menu: 'Reset password', subject: 'Đặt lại mật khẩu Morse',
    preheader: 'Bấm liên kết để chọn mật khẩu mới cho tài khoản Morse.',
    eyebrow: 'Quên mật khẩu', title: 'Đặt lại mật khẩu',
    body: P('Chào bạn,') + P('Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <b>{{ .Email }}</b>. Bấm nút bên dưới để chọn mật khẩu mới.')
      + button(URL, 'Đặt mật khẩu mới') + fallback(URL)
      + note('Liên kết chỉ dùng được một lần và sẽ hết hạn sau ít phút. Hãy mở trên cùng trình duyệt bạn dùng Morse.<br>Nếu bạn không yêu cầu, hãy bỏ qua thư này; mật khẩu hiện tại vẫn giữ nguyên.'),
  },
  {
    file: 'reauthentication', menu: 'Reauthentication', subject: 'Mã xác minh Morse: {{ .Token }}',
    preheader: 'Mã xác minh cho thao tác quan trọng trên tài khoản Morse.',
    eyebrow: 'Xác minh danh tính', title: 'Mã xác minh của bạn',
    body: P('Nhập mã dưới đây để xác nhận thao tác quan trọng trên tài khoản Morse.') + code('{{ .Token }}')
      + note('Không chia sẻ mã này với bất kỳ ai. Nếu bạn không thực hiện thao tác nào, hãy đổi mật khẩu ngay.'),
  },
]

const out = path.join('supabase', 'email-templates')
fs.mkdirSync(out, { recursive: true })
const rows = []
for (const t of templates) {
  fs.writeFileSync(path.join(out, `${t.file}.html`), layout(t))
  rows.push(`| ${t.menu} | \`${t.subject}\` | \`${t.file}.html\` |`)
}
fs.writeFileSync(path.join(out, 'README.md'), `# Mẫu thư Supabase (tiếng Việt)

Sinh bằng \`node scripts/email-templates.mjs\` (sửa nội dung trong script rồi chạy lại).

Cách dùng: Supabase → **Authentication → Emails → Templates** → chọn từng mục → dán **Subject** và toàn bộ nội dung file \`.html\` vào **Body** (chế độ Source) → **Save**.

| Mục trong Supabase | Subject | File |
|---|---|---|
${rows.join('\n')}

Logo trong thư lấy từ \`{{ .SiteURL }}/icons/morse-logo.png\`, nên **Site URL** (Authentication → URL Configuration) phải là tên miền web thật (https).
`)
console.log(`Đã ghi ${templates.length} mẫu thư vào ${out}/`)
