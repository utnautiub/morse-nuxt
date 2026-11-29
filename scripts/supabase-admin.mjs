// Công cụ quản trị Supabase chạy trên máy cán bộ kỹ thuật (cần service role key trong .env).
//
//   node scripts/supabase-admin.mjs create-admin <tên-đăng-nhập> "<Họ tên>" [mật-khẩu]
//       Tạo tài khoản quản trị đầu tiên (chỉ cần làm một lần).
//
//   node scripts/supabase-admin.mjs seed-demo
//       Tạo dữ liệu mẫu cho buổi trình diễn: 1 đại đội, 2 trung đội, cán bộ và 12 học viên
//       kèm lịch sử luyện tập 14 ngày. Mật khẩu chung: demo12345. KHÔNG chạy trên hệ thống thật.
//
//   node scripts/supabase-admin.mjs seed-week [số-ngày=7]
//       Sinh LỊCH SỬ LUYỆN TẬP MẪU cho các học viên ĐANG CÓ (để trình diễn khi học viên chưa thực sự luyện):
//       mỗi người một kiểu (đều / thất thường / lười / chưa luyện), tiến bộ dần, có ký tự hay sai;
//       kèm 1 bài kiểm tra cơ bản đã chấm cho mỗi trung đội. Chạy lại sẽ THAY dữ liệu mẫu cũ (không nhân đôi).
//       Mọi bản ghi mẫu có mã bắt đầu bằng "demo:"; bài kiểm tra mẫu ghi trong scripts/.demo-seed.json.
//
//   node scripts/supabase-admin.mjs unseed-week
//       Xóa toàn bộ dữ liệu mẫu do seed-week tạo (không đụng dữ liệu thật của học viên).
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
} else if (cmd === 'seed-week' || cmd === 'unseed-week') {
  const STATE = 'scripts/.demo-seed.json'
  const saved = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : { exams: [] }
  // Dọn dữ liệu mẫu cũ (cả khi chạy lại seed-week)
  const { error: e1, count: nRec } = await sb.from('user_records').delete({ count: 'exact' }).like('id', 'demo:%')
  if (e1) throw new Error(e1.message)
  if (saved.exams.length) await sb.from('exams').delete().in('id', saved.exams)
  // trạng thái "lần cuối mở ứng dụng" do dữ liệu mẫu tạo (bị ghi đè ngay khi học viên dùng thật)
  await sb.from('presence').delete().contains('activity', { demo: true })
  console.log(`Đã xóa dữ liệu mẫu cũ: ${nRec ?? 0} buổi luyện, ${saved.exams.length} bài kiểm tra.`)
  if (cmd === 'unseed-week') { fs.rmSync(STATE, { force: true }); process.exit(0) }

  const DAYS = Math.max(1, Math.min(28, Number(args[0]) || 7))
  // Ngẫu nhiên có hạt giống theo từng học viên → chạy lại ra kết quả tương tự
  const rng = (seedStr) => { let h = 2166136261; for (const ch of seedStr) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  const VN = 7 * 3600e3
  const vnNow = new Date(Date.now() + VN)
  const dayStart = (daysAgo) => Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate() - daysAgo) - VN   // 0 giờ (giờ VN)
  const SLOTS = [6.25, 11.5, 19.25, 20.5]   // giờ luyện quen thuộc: sáng sớm, trưa, tối

  const { data: students } = await sb.from('profiles').select('id, username, full_name, unit_id').eq('role', 'student').eq('disabled', false)
  if (!students?.length) { console.log('Chưa có học viên nào.'); process.exit(0) }
  // Phân kiểu: 50% đều, 25% thất thường, 15% lười, 10% chưa luyện
  const order = [...students].sort((x, y) => rng(x.id)() - rng(y.id)())
  const kindOf = new Map(order.map((st, i) => [st.id, i < order.length * 0.5 ? 'deu' : i < order.length * 0.75 ? 'thatthuong' : i < order.length * 0.9 ? 'luoi' : 'nghi']))
  const profileOf = new Map()
  const rows = []
  for (const st of students) {
    const r = rng(st.id)
    const kind = kindOf.get(st.id)
    const base = 0.72 + r() * 0.22                      // trình độ ban đầu
    const gain = 0.006 + r() * 0.014                    // tiến bộ mỗi ngày
    const weak = new Set([...HARD].sort(() => r() - 0.5).slice(0, 2 + Math.floor(r() * 3)))
    profileOf.set(st.id, { kind, base, gain, weak })
    if (kind === 'nghi') continue
    for (let d = DAYS - 1; d >= 0; d--) {
      const practice = kind === 'deu' ? r() < 0.88 : kind === 'thatthuong' ? r() < 0.55 : (d >= DAYS - 3 && r() < 0.6)   // lười: chỉ vài ngày đầu
      if (!practice) continue
      const nSess = kind === 'deu' ? 1 + Math.floor(r() * 2.4) : 1 + Math.floor(r() * 1.4)
      const slots = [...SLOTS].sort(() => r() - 0.5).slice(0, nSess)
      for (const h of slots) {
        const ts = dayStart(d) + h * 3600e3 + Math.floor(r() * 40) * 60e3
        if (ts > Date.now() - 5 * 60e3) continue           // không tạo buổi "tương lai"
        const skill = Math.min(0.985, base + (DAYS - 1 - d) * gain + (r() - 0.5) * 0.06)
        const sess = fakeSession(ts, skill, weak)
        sess.cpm = Math.round(8 + skill * 20 + (r() - 0.5) * 4)        // ~18–28 chữ/phút
        sess.sec = 300 + Math.round(r() * 600)
        sess.mode = ['koch', 'adaptive', 'speed', 'farnsworth', 'adaptive'][Math.floor(r() * 5)]
        sess.demo = true
        rows.push({ user_id: st.id, id: `demo:${ts}:${Math.floor(r() * 1e6).toString(36)}`, type: 'session', data: sess, updated_at: ts, deleted: false })
      }
    }
  }
  for (let i = 0; i < rows.length; i += 400) {
    const { error } = await sb.from('user_records').upsert(rows.slice(i, i + 400))
    if (error) throw new Error(error.message)
  }
  console.log(`Đã tạo ${rows.length} buổi luyện mẫu (${DAYS} ngày) cho ${students.length} học viên.`)
  const lastBy = new Map()
  for (const row of rows) { const end = row.data.ts + row.data.sec * 1000; if (end > (lastBy.get(row.user_id)?.end ?? 0)) lastBy.set(row.user_id, { end, mode: row.data.mode }) }
  const { data: realPres } = await sb.from('presence').select('user_id, updated_at').in('user_id', [...lastBy.keys()])
  const realAt = new Map((realPres || []).map(x => [x.user_id, new Date(x.updated_at).getTime()]))
  const PAGE = { koch: '/train/koch', adaptive: '/train/adaptive', speed: '/train/speed', farnsworth: '/train/farnsworth' }
  const pres = [...lastBy].filter(([uid, v]) => !(realAt.get(uid) > v.end))       // không đè trạng thái thật mới hơn
    .map(([uid, v]) => ({ user_id: uid, page: PAGE[v.mode] || '/learn', label: 'Luyện tập', activity: { demo: true }, idle: false, updated_at: new Date(Math.min(v.end, Date.now() - 6 * 60e3)).toISOString() }))
  if (pres.length) { const { error } = await sb.from('presence').upsert(pres); if (error) throw new Error(error.message) }

  // Bài kiểm tra mẫu: mỗi trung đội 1 bài cơ bản 15 chữ/phút, 3 ngày trước, đã đóng và chấm
  const { data: admin } = await sb.from('profiles').select('id').eq('role', 'admin').limit(1).single()
  const platoonIds = [...new Set(students.map(x => x.unit_id).filter(Boolean))]
  const examIds = []
  const scoreOf = (acc) => Math.round(Math.max(0, Math.min(1, acc)) * 100) / 10
  const gradeId = (sc) => sc >= 8 ? 'gioi' : sc >= 6.5 ? 'kha' : sc >= 5 ? 'dat' : 'khong-dat'
  for (const pid of platoonIds) {
    const { data: cadre } = await sb.from('profiles').select('id').eq('role', 'platoon').eq('unit_id', pid).limit(1).maybeSingle()
    const created = new Date(dayStart(Math.min(3, DAYS - 1)) + 19 * 3600e3)
    const { data: exam, error } = await sb.from('exams').insert({ created_by: cadre?.id ?? admin.id, unit_id: pid, title: 'Kiểm tra cơ bản 15 chữ/phút', mode: 'basic', speed: 15, per_stage: 30, status: 'closed', created_at: created.toISOString() }).select('id').single()
    if (error) throw new Error(error.message)
    examIds.push(exam.id)
    fs.writeFileSync(STATE, JSON.stringify({ exams: examIds, at: new Date().toISOString() }, null, 2))   // ghi ngay để luôn dọn được
    const r = rng(exam.id)
    const letters = Array.from({ length: 30 }, () => LETTERS[Math.floor(r() * LETTERS.length)])
    const digits = Array.from({ length: 30 }, () => DIGITS[Math.floor(r() * DIGITS.length)])
    await sb.from('exam_keys').insert({ exam_id: exam.id, letters: letters.join(''), digits: digits.join('') })
    const asg = []
    for (const st of students.filter(x => x.unit_id === pid)) {
      const pf = profileOf.get(st.id)
      const absent = pf.kind === 'nghi' || (pf.kind === 'luoi' && r() < 0.5)
      if (absent) { asg.push({ exam_id: exam.id, user_id: st.id, status: 'cancelled', blur_count: 0, created_at: created.toISOString() }); continue }
      const skill = Math.min(0.98, pf.base + 3 * pf.gain - 0.04 + (r() - 0.5) * 0.08)
      const per = {}, conf = {}, responses = []
      let correct = 0, missed = 0
      for (const target of [...letters, ...digits]) {
        const p = pf.weak.has(target) ? skill - 0.3 : skill
        per[target] ||= [0, 0]; per[target][0]++
        let answer = target
        if (r() >= p) {
          if (r() < 0.15) { answer = ''; missed++ } else { const pool = DIGITS.includes(target) ? DIGITS : LETTERS; do { answer = pool[Math.floor(r() * pool.length)] } while (answer === target); (conf[target] ||= {})[answer] = ((conf[target] || {})[answer] || 0) + 1 }
        }
        if (answer === target) { per[target][1]++; correct++ }
        responses.push({ answer, responseMs: answer ? 600 + Math.floor(r() * 1800) : null })
      }
      const acc = correct / 60, score = scoreOf(acc)
      const start = new Date(created.getTime() + (3 + Math.floor(r() * 10)) * 60e3)
      const dur = 280 + Math.floor(r() * 140)
      asg.push({ exam_id: exam.id, user_id: st.id, status: 'submitted', score, acc: Math.round(acc * 10000) / 10000, correct, wrong: 60 - correct, n: 60, grade: gradeId(score), per, conf, responses, blur_count: r() < 0.8 ? 0 : 1 + Math.floor(r() * 2), duration_s: dur, created_at: created.toISOString(), started_at: start.toISOString(), submitted_at: new Date(start.getTime() + dur * 1000).toISOString() })
    }
    const { error: aErr } = await sb.from('exam_assignments').insert(asg)
    if (aErr) throw new Error(aErr.message)
  }
  fs.writeFileSync(STATE, JSON.stringify({ exams: examIds, at: new Date().toISOString() }, null, 2))
  const kinds = [...kindOf.values()].reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {})
  console.log(`Đã tạo ${examIds.length} bài kiểm tra mẫu (đã chấm).`)
  console.log(`Kiểu học viên: đều ${kinds.deu || 0} · thất thường ${kinds.thatthuong || 0} · lười ${kinds.luoi || 0} · chưa luyện ${kinds.nghi || 0}`)
  console.log('Xóa dữ liệu mẫu: node scripts/supabase-admin.mjs unseed-week')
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
  console.log('Lệnh: create-admin | seed-demo | seed-week | unseed-week (xem đầu tệp)')
}
