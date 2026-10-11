// Kiểm thử API máy chủ đơn vị: node server-unit/test-api.mjs
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), PORT = 8097, BASE = `http://localhost:${PORT}`;
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'morse-unit-'));
const srv = spawn('node', [path.join(HERE, 'server.mjs'), '--port', PORT, '--data', data, '--static', HERE], { stdio: ['ignore', 'pipe', 'inherit'] });
const sleep = (ms) => new Promise(r => setTimeout(r, ms)); await sleep(800);
let pass = 0; const ok = (n, c) => { if (c) pass++; else { console.log('FAIL', n); process.exitCode = 1; } };
const api = async (method, p, body, token) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j }; };
try {
  let r = await api('GET', '/api/info'); ok('info needsSetup', r.j.needsSetup === true);
  r = await api('POST', '/api/setup', { username: 'admin', password: 'matkhau-admin', name: 'QT' }); ok('setup', r.s === 200 && r.j.token); const A = r.j.token;
  ok('setup chỉ một lần', (await api('POST', '/api/setup', { username: 'x1x', password: 'abcdefgh' })).s === 409);
  ok('chưa đăng nhập bị chặn', (await api('GET', '/api/classes')).s === 401);
  r = await api('POST', '/api/users', { name: 'GV Một', username: 'gv1', role: 'teacher' }, A); ok('tạo giáo viên', r.s === 200 && r.j.password.length >= 8); const gvPw = r.j.password;
  r = await api('POST', '/api/login', { username: 'gv1', password: gvPw }); ok('giáo viên đăng nhập', r.s === 200); const T = r.j.token;
  r = await api('POST', '/api/classes', { name: 'Lớp K1' }, T); ok('giáo viên tạo lớp', r.s === 200 && r.j.mine); const cid = r.j.id;
  r = await api('POST', '/api/users/import', { classId: cid, rows: [{ name: 'Học viên A', username: 'hva' }, { name: 'Học viên B', username: 'hvb', password: 'matkhau-b1' }, { name: 'Lỗi', username: 'A' }, { name: 'Trùng', username: 'hva' }] }, T);
  ok('nhập danh sách học viên', r.j.created.length === 2 && r.j.errors.length === 2); const pwA = r.j.created.find(x => x.username === 'hva').password;
  r = await api('GET', '/api/classes', null, T); ok('lớp có 2 học viên', r.j[0].students.length === 2);
  ok('mức nâng cao <60 ký tự/phút bị từ chối', (await api('POST', '/api/exams', { title: 'x', classId: cid, mode: 'advanced', gpm: 8 }, T)).s === 400);
  r = await api('POST', '/api/exams', { title: 'Thi giữa kỳ', classId: cid, mode: 'basic', gpm: 8, count: 5 }, T); ok('giao bài thi', r.s === 200 && !r.j.bank); const E = r.j.id;
  r = await api('POST', '/api/exams', { title: 'Thi bảo mật', classId: cid, mode: 'basic', gpm: 8, count: 5, secure: true }, T); const ES = r.j.id;
  r = await api('POST', '/api/login', { username: 'hva', password: pwA }); ok('học viên đăng nhập', r.s === 200 && r.j.user.role === 'student'); const S = r.j.token;
  ok('học viên không tạo được lớp', (await api('POST', '/api/classes', { name: 'x' }, S)).s === 403);
  ok('học viên không xem được kết quả', (await api('GET', `/api/exams/${E}/results`, null, S)).s === 403);
  r = await api('GET', '/api/exams', null, S); const ex = r.j.find(x => x.id === E), exS = r.j.find(x => x.id === ES);
  ok('học viên thấy bài thi thường kèm bản điện', ex && ex.bank && ex.bank.letters.length === 5); ok('bài bảo mật không lộ bản điện', exS && !exS.bank);
  // --- nộp bài qua đồng bộ (offline-first): 4/5 nhóm chữ đúng, số đúng hết
  const typed = { letters: [...ex.bank.letters.slice(0, 4), 'ZZZZZ'], digits: ex.bank.digits };
  const sub = { id: 'sub:att1abc', type: 'submission', updatedAt: Date.now(), deleted: false, data: { examId: E, attemptId: 'att1abc', startedAt: Date.now() - 6e5, submittedAt: Date.now() - 1000, usedSec: 400, typed } };
  r = await api('POST', '/api/sync', { since: 0, records: [sub] }, S);
  const ses = r.j.records.find(x => x.id === 's:ex:att1abc'); ok('máy chủ chấm và trả về bản ghi điểm', ses && ses.data.sL === 8 && ses.data.sD === 10 && ses.data.avg === 9 && ses.data.official);
  ok('điểm chữ 8.0 (4/5 nhóm)', ses && ses.data.wrong >= 4 && ses.data.cpm === 40);
  r = await api('POST', '/api/sync', { since: 0, records: [{ ...sub, updatedAt: Date.now() }] }, S); const again = (await api('GET', `/api/exams/${E}/results`, null, T)).j; ok('nộp lặp không tạo lượt mới', again.rows.find(x => x.username === 'hva').tries === 1);
  r = await api('POST', '/api/sync', { since: 0, records: [{ id: 's:ex:fake', type: 'session', updatedAt: Date.now(), data: { avg: 10, acc: 1 } }] }, S); ok('học viên không tự ghi điểm thi giả', !r.j.records.some(x => x.id === 's:ex:fake') && !(await api('POST', '/api/sync', { since: 0, records: [] }, S)).j.records.some(x => x.id === 's:ex:fake'));
  const sub2 = { ...sub, id: 'sub:att2abc', data: { ...sub.data, attemptId: 'att2abc' } }; await api('POST', '/api/sync', { since: 0, records: [sub2] }, S);
  r = await api('GET', `/api/exams/${E}/results`, null, T); const row = r.j.rows.find(x => x.username === 'hva');
  ok('chỉ 1 lượt được tính (hết lượt)', row.tries === 1); ok('giáo viên thấy điểm', row.status === 'done' && row.attempt.avg === 9);
  ok('học viên B chưa làm', r.j.rows.find(x => x.username === 'hvb').status === 'none');
  r = await fetch(`${BASE}/api/exams/${E}/results.csv`, { headers: { Authorization: 'Bearer ' + T } }); const buf = Buffer.from(await r.arrayBuffer()), csv = buf.toString('utf8'); ok('CSV có BOM UTF-8 và dòng học viên', buf[0] === 0xef && buf[1] === 0xbb && csv.includes('Học viên A') && csv.includes('Chưa nộp'));
  r = await api('GET', `/api/attempts/${row.attempt.id}`, null, T); ok('giáo viên xem chi tiết bài làm', r.j.attempt.typed.letters[4] === 'ZZZZZ' && r.j.bank.letters.length === 5);
  // --- bài bảo mật: phải bắt đầu qua mạng
  r = await api('POST', '/api/sync', { since: 0, records: [{ id: 'sub:sec1xx', type: 'submission', updatedAt: Date.now(), data: { examId: ES, attemptId: 'sec1xx', typed } }] }, S);
  ok('bài bảo mật: nộp khi chưa start bị bỏ qua', (await api('GET', `/api/exams/${ES}/results`, null, T)).j.rows.find(x => x.username === 'hva').tries === 0);
  r = await api('POST', `/api/exams/${ES}/start`, { attemptId: 'sec2abc' }, S); ok('start trả bản điện', r.s === 200 && r.j.bank.letters.length === 5);
  ok('start lần 2 (hết lượt) bị từ chối', (await api('POST', `/api/exams/${ES}/start`, { attemptId: 'sec3abc' }, S)).s === 400);
  // --- tiến bộ lớp: học viên đồng bộ một lần luyện
  await api('POST', '/api/sync', { since: 0, records: [{ id: 's:' + Date.now() + ':x', type: 'session', updatedAt: Date.now(), data: { ts: Date.now(), mode: 'koch', cpm: 75, n: 50, acc: .72, sec: 600, per: { Q: [10, 4], K: [40, 38] } } }] }, S);
  r = await api('GET', `/api/classes/${cid}/progress`, null, T); const pr = r.j.find(x => x.username === 'hva'); ok('tiến bộ lớp: phút/ký tự yếu/chuỗi', pr.minutes7 >= 10 && pr.weak.some(w => w[0] === 'Q') && pr.streak >= 1);
  // --- tài khoản
  ok('đổi mật khẩu sai mật khẩu cũ', (await api('POST', '/api/me/password', { old: 'sai-mat-khau', password: 'moi-12345678' }, S)).s === 400);
  r = await api('POST', '/api/me/password', { old: pwA, password: 'moi-12345678' }, S); ok('đổi mật khẩu', r.s === 200);
  ok('token cũ hết hiệu lực sau đổi mật khẩu', (await api('GET', '/api/me', null, S)).s === 401);
  ok('đăng nhập mật khẩu mới', (await api('POST', '/api/login', { username: 'hva', password: 'moi-12345678' })).s === 200);
  r = await api('GET', '/api/users', null, T); ok('giáo viên chỉ thấy học viên', r.j.every(u => u.role === 'student'));
  ok('giáo viên không tạo được tài khoản', (await api('POST', '/api/users', { name: 'x', username: 'xyz', role: 'admin' }, T)).s === 403);
  r = await api('PATCH', `/api/users/${(await api('GET', '/api/users', null, A)).j.find(u => u.username === 'hvb').id}`, { disabled: true }, A); ok('quản trị khóa tài khoản', r.s === 200);
  ok('tài khoản bị khóa không đăng nhập được', (await api('POST', '/api/login', { username: 'hvb', password: 'matkhau-b1' })).s === 401);
  for (let i = 0; i < 9; i++) r = await api('POST', '/api/login', { username: 'gv1', password: 'sai-sai-sai' }); ok('chặn dò mật khẩu (429)', r.s === 429);
  r = await fetch(`${BASE}/api/admin/backup`, { headers: { Authorization: 'Bearer ' + A } }); const bk = await r.json(); ok('sao lưu toàn bộ', bk.db && Object.keys(bk.db.users).length === 4 && Object.keys(bk.sync).length >= 1);
  ok('giáo viên không tải được sao lưu', (await fetch(`${BASE}/api/admin/backup`, { headers: { Authorization: 'Bearer ' + T } })).status === 403);
  r = await fetch(BASE + '/store.json'); ok('không lộ tệp dữ liệu qua web', r.status !== 200);
  console.log(`${pass} kiểm tra đạt${process.exitCode ? ' — CÓ LỖI' : ''}`);
} catch (e) { console.error(e); process.exitCode = 1; } finally { srv.kill(); fs.rmSync(data, { recursive: true, force: true }); }
