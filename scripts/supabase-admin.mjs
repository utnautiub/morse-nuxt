// Công cụ quản trị Supabase chạy trên máy cán bộ kỹ thuật (cần service role key trong .env).
//
//   node scripts/supabase-admin.mjs create-admin <tên-đăng-nhập> "<Họ tên>" [mật-khẩu]
//       Tạo tài khoản quản trị đầu tiên (chỉ cần làm một lần).
//
//   node scripts/supabase-admin.mjs seed-demo
//       Tạo dữ liệu mẫu cho buổi trình diễn: 1 đại đội, 2 trung đội, cán bộ và 12 học viên
//       kèm lịch sử luyện tập 14 ngày. Mật khẩu chung: demo12345. KHÔNG chạy trên hệ thống thật.
//
// Biến môi trường: NUXT_PUBLIC_SUPABASE_URL, NUXT_SUPABASE_SERVICE_ROLE_KEY, NUXT_PUBLIC_ACCOUNT_EMAIL_DOMAIN (tùy chọn).
import fs from 'node:fs'
import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

if (fs.existsSync('.env')) process.loadEnvFile('.env')
const url = process.env.NUXT_PUBLIC_SUPABASE_URL
const key = process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY
const domain = process.env.NUXT_PUBLIC_ACCOUNT_EMAIL_DOMAIN || 'tk.example.com'
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domain)) { console.error(`NUXT_PUBLIC_ACCOUNT_EMAIL_DOMAIN phải là tên miền (vd. tk.tenmien.vn), không phải địa chỉ email. Hiện là: "${domain}"`); process.exit(1) }
if (!url || !key) { console.error('Thiếu NUXT_PUBLIC_SUPABASE_URL hoặc NUXT_SUPABASE_SERVICE_ROLE_KEY (đặt trong .env).'); process.exit(1) }
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

async function createUser({ username, full_name, rank = '', role, unit_id = null, password, mustChange = true }) {
  const { data: existing } = await sb.from('profiles').select('id').eq('username', username).maybeSingle()
  if (existing) { console.log(`  · ${username} đã có, bỏ qua`); return existing.id }
  const { data, error } = await sb.auth.admin.createUser({ email: `${username}@${domain}`, password, email_confirm: true, app_metadata: { kind: 'unit' } })
  if (error) throw new Error(`${username}: ${error.message}`)
  const { error: pErr } = await sb.from('profiles').insert({ id: data.user.id, username, full_name, rank, role, unit_id, must_change_password: mustChange })
  if (pErr) { await sb.auth.admin.deleteUser(data.user.id); throw new Error(`${username}: ${pErr.message}`) }
  console.log(`  + ${username} (${role})`)
  return data.user.id
}
async function unit(name, kind, parent_id = null) {
  const q = sb.from('units').select('id').eq('name', name).eq('kind', kind)
  const { data: found } = await (parent_id ? q.eq('parent_id', parent_id) : q.is('parent_id', null)).maybeSingle()
  if (found) return found.id
  const { data, error } = await sb.from('units').insert({ name, kind, parent_id }).select('id').single()
  if (error) throw new Error(error.message)
  return data.id
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), DIGITS = '0123456789'.split('')
const HARD = ['H', 'S', '5', '4', 'V', 'B', '6', 'Y', 'Q', 'P', 'J', '1']
function fakeSession(ts, skill, weakSet) {
  const per = {}, conf = {}
  let n = 0, correct = 0
  const chars = [...LETTERS, ...DIGITS]
  for (let i = 0; i < 60; i++) {
    const c = chars[Math.floor(Math.random() * chars.length)]
    const p = weakSet.has(c) ? skill - 0.25 : skill
    const ok = Math.random() < p
    per[c] ||= [0, 0]; per[c][0]++; n++
    if (ok) { per[c][1]++; correct++ } else { const g = chars[Math.floor(Math.random() * chars.length)]; (conf[c] ||= {})[g] = ((conf[c] || {})[g] || 0) + 1 }
  }
  const modes = ['koch', 'adaptive', 'speed', 'exam-basic', 'farnsworth']
  const mode = modes[Math.floor(Math.random() * modes.length)]
  return { ts, mode, cpm: 15 + Math.round(skill * 20), groups: 12, sec: 240 + Math.round(Math.random() * 600), n, correct, wrong: n - correct, missed: 0, acc: correct / n, per, conf, profile: 'clean' }
}

const [cmd, ...args] = process.argv.slice(2)
if (cmd === 'create-admin') {
  const [username, fullName, pw] = args
  if (!username || !fullName) { console.error('Cách dùng: create-admin <tên-đăng-nhập> "<Họ tên>" [mật-khẩu]'); process.exit(1) }
  const password = pw || crypto.randomBytes(9).toString('base64url')
  await createUser({ username, full_name: fullName, role: 'admin', password, mustChange: !pw })
  console.log(`\nĐăng nhập bằng: ${username} / ${password}`)
} else if (cmd === 'seed-demo') {
  const PW = 'demo12345'
  console.log('Tạo đơn vị…')
  const c1 = await unit('Đại đội 1 (demo)', 'company')
  const p1 = await unit('Trung đội 1', 'platoon', c1)
  const p2 = await unit('Trung đội 2', 'platoon', c1)
  console.log('Tạo tài khoản…')
  await createUser({ username: 'demo.daidoi', full_name: 'Cán bộ Đại đội 1', rank: 'Thượng úy', role: 'company', unit_id: c1, password: PW, mustChange: false })
  await createUser({ username: 'demo.td1', full_name: 'Cán bộ Trung đội 1', rank: 'Trung úy', role: 'platoon', unit_id: p1, password: PW, mustChange: false })
  await createUser({ username: 'demo.td2', full_name: 'Cán bộ Trung đội 2', rank: 'Trung úy', role: 'platoon', unit_id: p2, password: PW, mustChange: false })
  const names = ['Nguyễn Văn An', 'Trần Minh Bảo', 'Lê Quốc Cường', 'Phạm Đức Dũng', 'Hoàng Văn Em', 'Vũ Thành Giang', 'Đặng Hữu Hải', 'Bùi Văn Khánh', 'Đỗ Minh Long', 'Ngô Quang Nam', 'Dương Văn Phúc', 'Lý Thanh Quân']
  const students = []
  for (const [i, full_name] of names.entries()) {
    const id = await createUser({ username: `demo.hv${i + 1}`, full_name, rank: i % 3 ? 'Binh nhì' : 'Binh nhất', role: 'student', unit_id: i < 6 ? p1 : p2, password: PW, mustChange: false })
    students.push(id)
  }
  console.log('Tạo lịch sử luyện tập 14 ngày…')
  for (const uid of students) {
    const skill = 0.7 + Math.random() * 0.25
    const weak = new Set(HARD.sort(() => Math.random() - 0.5).slice(0, 3))
    const rows = []
    for (let d = 13; d >= 0; d--) {
      if (Math.random() < 0.25) continue
      for (let k = 0; k < 1 + Math.floor(Math.random() * 3); k++) {
        const ts = Date.now() - d * 864e5 - Math.floor(Math.random() * 6 * 3600e3)
        const id = `s:${ts}:${Math.random().toString(36).slice(2, 6)}`
        rows.push({ user_id: uid, id, type: 'session', data: fakeSession(ts, Math.min(0.98, skill + (13 - d) * 0.006), weak), updated_at: ts, deleted: false })
      }
    }
    const { error } = await sb.from('user_records').upsert(rows)
    if (error) throw new Error(error.message)
  }
  console.log(`\nXong. Mật khẩu mọi tài khoản demo: ${PW}`)
  console.log('  Đại đội: demo.daidoi · Trung đội: demo.td1, demo.td2 · Học viên: demo.hv1 … demo.hv12')
} else {
  console.log('Lệnh: create-admin | seed-demo (xem đầu tệp)')
}
