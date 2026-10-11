// Máy chủ đơn vị cho "Huấn luyện thu tín hiệu báo Morse": tài khoản, lớp, giao bài thi, chấm điểm, đồng bộ.
// Chỉ dùng thư viện có sẵn của Node 18+ (không cần npm install).
//   node server/server.mjs [--port 8080] [--data ./data] [--static ..] [--org "Tên đơn vị"]
// Biến môi trường tương đương: PORT, DATA_DIR, STATIC_DIR, ORG_NAME, REQUIRE_LOGIN=1|0, CORS_ORIGIN, TRUST_PROXY=1
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const CFG = {
  port: Number(arg('port', process.env.PORT || 8080)), data: path.resolve(arg('data', process.env.DATA_DIR || path.join(HERE, 'data'))),
  stat: path.resolve(arg('static', process.env.STATIC_DIR || path.join(HERE, '..'))), org: arg('org', process.env.ORG_NAME || 'Đơn vị'),
  requireLogin: (process.env.REQUIRE_LOGIN ?? '1') !== '0', cors: process.env.CORS_ORIGIN || '', proxy: process.env.TRUST_PROXY === '1',
};
const VERSION = '2.0.0';
fs.mkdirSync(path.join(CFG.data, 'sync'), { recursive: true });

// ---------- lưu trữ ----------
const FILE = path.join(CFG.data, 'store.json');
let db = { users: {}, classes: {}, exams: {}, attempts: {}, createdAt: Date.now() };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
let saveT = null;
const atomic = (f, o) => { fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => atomic(FILE, db), 250); };
const SYNC = new Map(), syncT = new Map();
function userStore(uid) {
  if (!SYNC.has(uid)) { let s = { seq: 0, records: {} }; try { s = JSON.parse(fs.readFileSync(path.join(CFG.data, 'sync', uid + '.json'), 'utf8')); } catch {} SYNC.set(uid, s); }
  return SYNC.get(uid);
}
function saveUserStore(uid) { clearTimeout(syncT.get(uid)); syncT.set(uid, setTimeout(() => atomic(path.join(CFG.data, 'sync', uid + '.json'), userStore(uid)), 250)); }
process.on('SIGTERM', () => { atomic(FILE, db); for (const [u, s] of SYNC) atomic(path.join(CFG.data, 'sync', u + '.json'), s); process.exit(0); });
process.on('SIGINT', () => process.emit('SIGTERM'));

let SECRET; const SF = path.join(CFG.data, 'secret.key');
try { SECRET = fs.readFileSync(SF); } catch { SECRET = crypto.randomBytes(32); fs.writeFileSync(SF, SECRET, { mode: 0o600 }); }

// ---------- tiện ích ----------
const rid = () => crypto.randomBytes(8).toString('hex');
const now = () => Date.now();
const b64 = (b) => Buffer.from(b).toString('base64url');
function hashPw(pw) { const salt = crypto.randomBytes(16); const h = crypto.scryptSync(pw, salt, 32); return 's1$' + salt.toString('hex') + '$' + h.toString('hex'); }
function checkPw(pw, stored) { const [, s, h] = (stored || '').split('$'); if (!s) return false; const x = crypto.scryptSync(pw, Buffer.from(s, 'hex'), 32); return crypto.timingSafeEqual(x, Buffer.from(h, 'hex')); }
function signToken(u) { const p = b64(JSON.stringify({ u: u.id, v: u.tv || 0, e: now() + 30 * 864e5 })); return p + '.' + crypto.createHmac('sha256', SECRET).update(p).digest('base64url'); }
function readToken(t) {
  const [p, sig] = (t || '').split('.'); if (!p || !sig) return null;
  const ok = crypto.createHmac('sha256', SECRET).update(p).digest('base64url'); if (sig.length !== ok.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(ok))) return null;
  try { const d = JSON.parse(Buffer.from(p, 'base64url')); if (d.e < now()) return null; const u = db.users[d.u]; return u && !u.disabled && (u.tv || 0) === d.v ? u : null; } catch { return null; }
}
const pub = (u) => ({ id: u.id, username: u.username, name: u.name, role: u.role, disabled: !!u.disabled, classIds: Object.values(db.classes).filter(c => c.studentIds.includes(u.id) || c.teacherIds.includes(u.id)).map(c => c.id) });
class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (m) => new HttpError(400, m), forbid = (m = 'Bạn không có quyền thực hiện thao tác này') => new HttpError(403, m), nf = (m = 'Không tìm thấy') => new HttpError(404, m);
const isStaff = (u) => u.role === 'admin' || u.role === 'teacher';
const myClasses = (u) => Object.values(db.classes).filter(c => u.role === 'admin' || c.teacherIds.includes(u.id) || c.studentIds.includes(u.id));
const teachClasses = (u) => Object.values(db.classes).filter(c => u.role === 'admin' || c.teacherIds.includes(u.id));
const canTeach = (u, classId) => u.role === 'admin' || (db.classes[classId] && db.classes[classId].teacherIds.includes(u.id));
const cleanUsername = (s) => String(s || '').trim().toLowerCase();
const okUsername = (s) => /^[a-z0-9._-]{3,32}$/.test(s);
const genPw = () => Array.from(crypto.randomBytes(8), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

// ---------- chấm điểm (khớp với ứng dụng: theo từng nhóm, vị trí ký tự) ----------
function gradeSet(answer, typed) {
  const per = {}, conf = {}; let correct = 0, wrong = 0, missed = 0, extra = 0, n = 0, exact = 0;
  answer.forEach((g, i) => {
    const t = String((typed || [])[i] || '').toUpperCase().replace(/\s+/g, ''); if (t === g) exact++;
    for (let k = 0; k < g.length; k++) {
      const c = g[k], got = t[k]; n++; const e = per[c] || (per[c] = [0, 0]); e[0]++;
      if (!got) missed++; else if (got === c) { correct++; e[1]++; } else { wrong++; const q = conf[c] || (conf[c] = {}); q[got] = (q[got] || 0) + 1; }
    }
    if (t.length > g.length) extra += t.length - g.length;
  });
  return { per, conf, correct, wrong, missed, extra, n, exact, groups: answer.length, score: answer.length ? Math.round(exact / answer.length * 100) / 10 : 0 };
}
function gradeExam(exam, typed) {
  const L = gradeSet(exam.bank.letters, typed.letters), D = gradeSet(exam.bank.digits, typed.digits);
  const per = {}; for (const g of [L, D]) for (const [c, [a, b]] of Object.entries(g.per)) { const e = per[c] || (per[c] = [0, 0]); e[0] += a; e[1] += b; }
  const conf = {}; for (const g of [L, D]) for (const [c, o] of Object.entries(g.conf)) { const q = conf[c] || (conf[c] = {}); for (const [x, k] of Object.entries(o)) q[x] = (q[x] || 0) + k; }
  const n = L.n + D.n, correct = L.correct + D.correct;
  return { sL: L.score, sD: D.score, avg: Math.round((L.score + D.score) * 50) / 100, exactL: L.exact, exactD: D.exact, groups: L.groups, n, correct, wrong: L.wrong + D.wrong, missed: L.missed + D.missed, extra: L.extra + D.extra, acc: n ? correct / n : 0, per, conf };
}
const randGroups = (n, alpha) => Array.from({ length: n }, () => Array.from({ length: 5 }, () => alpha[crypto.randomInt(alpha.length)]).join(''));
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', DIG = '0123456789';
const limitFor = (n) => Math.max(300, n * 36);
const MIN_GPM = { basic: 5, advanced: 12, custom: 5 };

// ---------- bài thi: nộp bài qua đồng bộ ----------
function handleSubmission(user, rec) {
  const d = rec.data || {}; const exam = db.exams[d.examId]; if (!exam || !d.attemptId) return;
  if (!myClasses(user).some(c => c.id === exam.classId && c.studentIds.includes(user.id))) return;
  const key = d.attemptId; if (db.attempts[key] && db.attempts[key].graded) return;                // nộp lặp: bỏ qua
  const mine = Object.values(db.attempts).filter(a => a.examId === exam.id && a.userId === user.id && a.graded);
  if (mine.length >= (exam.attempts || 1)) return;
  const started = db.attempts[key];                                                                  // bài "bảo mật" phải đã bắt đầu qua mạng
  if (exam.secure && !started) return;
  const typed = { letters: (d.typed && d.typed.letters) || [], digits: (d.typed && d.typed.digits) || [] };
  const g = gradeExam(exam, typed); const submittedAt = Math.min(Number(d.submittedAt) || now(), now() + 6e4);
  const startedAt = started ? started.startedAt : Number(d.startedAt) || submittedAt;
  const att = { id: key, examId: exam.id, userId: user.id, startedAt, submittedAt, receivedAt: now(), usedSec: Math.max(0, Math.min(Number(d.usedSec) || 0, exam.limitSec + 60)), cpm: exam.gpm * 5,
    late: submittedAt > exam.closesAt, early: startedAt < exam.opensAt - 6e4, typed, graded: true, ...g };
  db.attempts[key] = att; save();
  const st = userStore(user.id), sid = 's:ex:' + key; st.seq++;
  st.records[sid] = { id: sid, type: 'session', deleted: false, updatedAt: now(), seq: st.seq, data: { ts: submittedAt, mode: 'exam-assigned', examId: exam.id, title: exam.title, cpm: att.cpm, groups: g.groups * 2, n: g.n, correct: g.correct, wrong: g.wrong, missed: g.missed, extra: g.extra, acc: g.acc, sec: att.usedSec, per: g.per, conf: g.conf, profile: exam.profile, sL: g.sL, sD: g.sD, avg: g.avg, official: true, late: att.late } };
  saveUserStore(user.id);
}

// ---------- thống kê tiến bộ của học viên (dùng cho giáo viên) ----------
const DAY = 864e5, dkey = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
function studentProgress(uid) {
  const sess = Object.values(userStore(uid).records).filter(r => r.type === 'session' && !r.deleted).map(r => r.data).sort((a, b) => b.ts - a.ts);
  const w7 = sess.filter(s => s.ts > now() - 7 * DAY), days = new Set(sess.map(s => dkey(s.ts)));
  let streak = 0, d = new Date(); if (!days.has(dkey(d))) d = new Date(d - DAY); while (days.has(dkey(d))) { streak++; d = new Date(d - DAY); }
  const n7 = w7.reduce((t, s) => t + (s.n || 0), 0), ok7 = w7.reduce((t, s) => t + (s.acc || 0) * (s.n || 0), 0);
  const chars = {}; for (const s of sess.filter(s => s.ts > now() - 45 * DAY)) for (const [c, [n, ok]] of Object.entries(s.per || {})) { const e = chars[c] || (chars[c] = [0, 0]); e[0] += n; e[1] += ok; }
  const weak = Object.entries(chars).filter(([, [n]]) => n >= 5).map(([c, [n, ok]]) => [c, ok / n]).filter(x => x[1] < 0.9).sort((a, b) => a[1] - b[1]).slice(0, 4);
  return { sessions7: w7.length, minutes7: Math.round(w7.reduce((t, s) => t + (s.sec || 0), 0) / 60), acc7: n7 ? ok7 / n7 : null, streak, total: sess.length, last: sess[0] ? sess[0].ts : null,
    bestCpm: Math.max(0, ...sess.filter(s => s.mode !== 'quiz' && s.cpm && s.acc >= 0.9 && s.ts > now() - 30 * DAY).map(s => s.cpm)), weak };
}

// ---------- tuyến API ----------
const routes = [];
const R = (method, pattern, roles, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), roles, fn });
const loginFails = new Map();

R('GET', '/api/info', null, async () => ({ org: CFG.org, requireLogin: CFG.requireLogin, needsSetup: Object.keys(db.users).length === 0, version: VERSION, now: now() }));
R('POST', '/api/setup', null, async ({ body }) => {
  if (Object.keys(db.users).length) throw new HttpError(409, 'Hệ thống đã được thiết lập');
  const username = cleanUsername(body.username); if (!okUsername(username)) throw bad('Tên đăng nhập 3–32 ký tự: chữ thường, số, . _ -'); if (String(body.password || '').length < 8) throw bad('Mật khẩu tối thiểu 8 ký tự');
  const u = { id: rid(), username, name: String(body.name || 'Quản trị viên').slice(0, 80), role: 'admin', pw: hashPw(body.password), tv: 0, createdAt: now() }; db.users[u.id] = u; save();
  return { token: signToken(u), user: pub(u) };
});
R('POST', '/api/login', null, async ({ body, ip }) => {
  const username = cleanUsername(body.username), key = ip + '|' + username, f = loginFails.get(key) || { n: 0, t: now() };
  if (now() - f.t > 600000) { f.n = 0; f.t = now(); }
  if (f.n >= 8) throw new HttpError(429, 'Đăng nhập sai quá nhiều lần. Thử lại sau 10 phút.');
  const u = Object.values(db.users).find(x => x.username === username);
  if (!u || u.disabled || !checkPw(String(body.password || ''), u.pw)) { f.n++; loginFails.set(key, f); throw new HttpError(401, 'Sai tên đăng nhập hoặc mật khẩu'); }
  loginFails.delete(key); return { token: signToken(u), user: pub(u) };
});
R('GET', '/api/me', ['*'], async ({ user }) => ({ user: pub(user), now: now() }));
R('POST', '/api/me/password', ['*'], async ({ user, body }) => {
  if (!checkPw(String(body.old || ''), user.pw)) throw bad('Mật khẩu hiện tại không đúng'); if (String(body.password || '').length < 8) throw bad('Mật khẩu mới tối thiểu 8 ký tự');
  user.pw = hashPw(body.password); user.tv = (user.tv || 0) + 1; save(); return { token: signToken(user) };
});

// người dùng
R('GET', '/api/users', ['admin', 'teacher'], async ({ user }) => Object.values(db.users).filter(u => user.role === 'admin' || u.role === 'student').map(u => user.role === 'admin' ? pub(u) : { id: u.id, name: u.name, username: u.username, role: u.role }).sort((a, b) => a.name.localeCompare(b.name, 'vi')));
function mkUser({ name, username, role, password }) {
  username = cleanUsername(username); if (!okUsername(username)) throw bad(`Tên đăng nhập “${username}” không hợp lệ (3–32 ký tự a-z, 0-9, . _ -)`);
  if (Object.values(db.users).some(u => u.username === username)) throw bad(`Tên đăng nhập “${username}” đã tồn tại`);
  if (!['admin', 'teacher', 'student'].includes(role)) throw bad('Vai trò không hợp lệ');
  const pw = password || genPw(); if (pw.length < 8) throw bad('Mật khẩu tối thiểu 8 ký tự');
  const u = { id: rid(), username, name: String(name || username).trim().slice(0, 80), role, pw: hashPw(pw), tv: 0, createdAt: now() }; db.users[u.id] = u; return { u, pw };
}
R('POST', '/api/users', ['admin'], async ({ body }) => { const { u, pw } = mkUser(body); save(); return { user: pub(u), password: pw }; });
R('POST', '/api/users/import', ['admin', 'teacher'], async ({ user, body }) => {
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 1000) : []; const out = [], errors = [];
  let cls = body.classId ? db.classes[body.classId] : null; if (cls && !canTeach(user, cls.id)) throw forbid();
  for (const r of rows) {
    try { const { u, pw } = mkUser({ name: r.name, username: r.username, role: 'student', password: r.password }); out.push({ name: u.name, username: u.username, password: pw }); if (cls) cls.studentIds.push(u.id); }
    catch (e) { errors.push({ username: r.username, error: e.message }); }
  }
  save(); return { created: out, errors };
});
R('PATCH', '/api/users/:id', ['admin'], async ({ params, body, user }) => {
  const u = db.users[params.id]; if (!u) throw nf();
  if (body.name != null) u.name = String(body.name).slice(0, 80);
  if (body.role && ['admin', 'teacher', 'student'].includes(body.role)) { if (u.id === user.id && body.role !== 'admin') throw bad('Không thể tự hạ quyền quản trị của chính mình'); u.role = body.role; }
  if (body.disabled != null) { if (u.id === user.id) throw bad('Không thể tự khóa tài khoản của mình'); u.disabled = !!body.disabled; u.tv = (u.tv || 0) + 1; }
  let pw = null; if (body.resetPassword) { pw = body.password || genPw(); if (pw.length < 8) throw bad('Mật khẩu tối thiểu 8 ký tự'); u.pw = hashPw(pw); u.tv = (u.tv || 0) + 1; }
  save(); return { user: pub(u), password: pw };
});
R('DELETE', '/api/users/:id', ['admin'], async ({ params, user }) => {
  if (params.id === user.id) throw bad('Không thể xóa chính mình'); if (!db.users[params.id]) throw nf();
  delete db.users[params.id]; for (const c of Object.values(db.classes)) { c.studentIds = c.studentIds.filter(x => x !== params.id); c.teacherIds = c.teacherIds.filter(x => x !== params.id); }
  try { fs.unlinkSync(path.join(CFG.data, 'sync', params.id + '.json')); } catch {} SYNC.delete(params.id); save(); return { ok: true };
});

// lớp
const classOut = (c, user) => ({ id: c.id, name: c.name, teacherIds: c.teacherIds, studentIds: c.studentIds, students: c.studentIds.map(i => db.users[i]).filter(Boolean).map(u => ({ id: u.id, name: u.name, username: u.username, disabled: !!u.disabled })),
  teachers: c.teacherIds.map(i => db.users[i]).filter(Boolean).map(u => ({ id: u.id, name: u.name })), mine: canTeach(user, c.id) });
R('GET', '/api/classes', ['*'], async ({ user }) => myClasses(user).map(c => classOut(c, user)));
R('POST', '/api/classes', ['admin', 'teacher'], async ({ user, body }) => {
  const name = String(body.name || '').trim().slice(0, 80); if (!name) throw bad('Nhập tên lớp');
  const c = { id: rid(), name, teacherIds: [...new Set([...(user.role === 'teacher' ? [user.id] : []), ...(user.role === 'admin' ? (body.teacherIds || []) : [])])].filter(i => db.users[i]), studentIds: (body.studentIds || []).filter(i => db.users[i] && db.users[i].role === 'student'), createdAt: now() };
  db.classes[c.id] = c; save(); return classOut(c, user);
});
R('PATCH', '/api/classes/:id', ['admin', 'teacher'], async ({ user, params, body }) => {
  const c = db.classes[params.id]; if (!c) throw nf(); if (!canTeach(user, c.id)) throw forbid();
  if (body.name != null) c.name = String(body.name).trim().slice(0, 80) || c.name;
  if (Array.isArray(body.studentIds)) c.studentIds = [...new Set(body.studentIds)].filter(i => db.users[i] && db.users[i].role === 'student');
  if (Array.isArray(body.teacherIds) && user.role === 'admin') c.teacherIds = [...new Set(body.teacherIds)].filter(i => db.users[i] && db.users[i].role !== 'student');
  save(); return classOut(c, user);
});
R('DELETE', '/api/classes/:id', ['admin', 'teacher'], async ({ user, params }) => {
  const c = db.classes[params.id]; if (!c) throw nf(); if (!canTeach(user, c.id)) throw forbid();
  if (Object.values(db.exams).some(e => e.classId === c.id)) throw bad('Lớp đã có bài thi được giao, không thể xóa'); delete db.classes[c.id]; save(); return { ok: true };
});
R('GET', '/api/classes/:id/progress', ['admin', 'teacher'], async ({ user, params }) => {
  const c = db.classes[params.id]; if (!c) throw nf(); if (!canTeach(user, c.id)) throw forbid();
  return c.studentIds.map(i => db.users[i]).filter(Boolean).map(u => ({ id: u.id, name: u.name, username: u.username, ...studentProgress(u.id) }));
});

// bài thi
const examPublic = (e, user) => {
  const o = { id: e.id, title: e.title, classId: e.classId, className: (db.classes[e.classId] || {}).name, mode: e.mode, gpm: e.gpm, cpm: e.gpm * 5, count: e.count, limitSec: e.limitSec, profile: e.profile, opensAt: e.opensAt, closesAt: e.closesAt, secure: !!e.secure, attempts: e.attempts || 1, createdAt: e.createdAt };
  if (user.role === 'student') {
    if (!e.secure) o.bank = e.bank;
    const mine = Object.values(db.attempts).filter(a => a.examId === e.id && a.userId === user.id);
    o.my = mine.filter(a => a.graded).map(a => ({ id: a.id, sL: a.sL, sD: a.sD, avg: a.avg, acc: a.acc, submittedAt: a.submittedAt, late: a.late }));
    o.started = mine.filter(a => !a.graded).map(a => a.id);
  } else {
    const at = Object.values(db.attempts).filter(a => a.examId === e.id && a.graded); const cl = db.classes[e.classId];
    o.submitted = new Set(at.map(a => a.userId)).size; o.total = cl ? cl.studentIds.length : 0; o.canEdit = canTeach(user, e.classId); o.avg = at.length ? Math.round(at.reduce((t, a) => t + a.avg, 0) / at.length * 100) / 100 : null;
  }
  return o;
};
R('GET', '/api/exams', ['*'], async ({ user }) => {
  const ids = new Set(myClasses(user).map(c => c.id));
  return Object.values(db.exams).filter(e => ids.has(e.classId)).sort((a, b) => b.createdAt - a.createdAt).map(e => examPublic(e, user));
});
R('POST', '/api/exams', ['admin', 'teacher'], async ({ user, body }) => {
  const c = db.classes[body.classId]; if (!c) throw bad('Chọn lớp'); if (!canTeach(user, c.id)) throw forbid();
  const mode = ['basic', 'advanced', 'custom'].includes(body.mode) ? body.mode : 'basic';
  const gpm = Math.round(Number(body.gpm) || 8); if (gpm < MIN_GPM[mode] || gpm > 50) throw bad(`Tốc độ phải từ ${MIN_GPM[mode] * 5} đến 250 ký tự/phút${mode === 'advanced' ? ' (mức nâng cao tối thiểu 60)' : ''}`);
  let bank = body.bank, count = Math.round(Number(body.count) || 20);
  if (bank) { const l = (bank.letters || []).map(x => String(x).toUpperCase()), d = (bank.digits || []).map(String); if (!l.length || l.length !== d.length || l.some(x => !/^[A-Z]+$/.test(x)) || d.some(x => !/^[0-9]+$/.test(x))) throw bad('Bản điện tự soạn: số nhóm chữ và số phải bằng nhau, chữ chỉ A–Z, số chỉ 0–9'); bank = { letters: l, digits: d }; count = l.length; }
  else { if (count < 1 || count > 100) throw bad('Số nhóm từ 1 đến 100'); bank = { letters: randGroups(count, LET), digits: randGroups(count, DIG) }; }
  const opensAt = Number(body.opensAt) || now(), closesAt = Number(body.closesAt) || opensAt + 7 * DAY; if (closesAt <= opensAt) throw bad('Thời điểm đóng phải sau thời điểm mở');
  const e = { id: rid(), title: String(body.title || 'Bài thi Morse').trim().slice(0, 120), classId: c.id, mode, gpm, count, bank, limitSec: Math.round(Number(body.limitSec) || limitFor(count)), profile: ['clean', 'light', 'medium', 'heavy', 'fading', 'weak', 'drift', 'qrm', 'qrn', 'nearfar', 'mixed'].includes(body.profile) ? body.profile : (mode === 'advanced' ? 'mixed' : 'clean'),
    opensAt, closesAt, secure: !!body.secure, attempts: Math.min(5, Math.max(1, Math.round(Number(body.attempts) || 1))), createdBy: user.id, createdAt: now() };
  db.exams[e.id] = e; save(); return examPublic(e, user);
});
R('PATCH', '/api/exams/:id', ['admin', 'teacher'], async ({ user, params, body }) => {
  const e = db.exams[params.id]; if (!e) throw nf(); if (!canTeach(user, e.classId)) throw forbid();
  if (body.title != null) e.title = String(body.title).slice(0, 120); if (body.opensAt) e.opensAt = Number(body.opensAt); if (body.closesAt) e.closesAt = Number(body.closesAt);
  if (e.closesAt <= e.opensAt) throw bad('Thời điểm đóng phải sau thời điểm mở'); if (body.attempts) e.attempts = Math.min(5, Math.max(1, Math.round(Number(body.attempts)))); save(); return examPublic(e, user);
});
R('DELETE', '/api/exams/:id', ['admin', 'teacher'], async ({ user, params }) => {
  const e = db.exams[params.id]; if (!e) throw nf(); if (!canTeach(user, e.classId)) throw forbid();
  for (const [k, a] of Object.entries(db.attempts)) if (a.examId === e.id) delete db.attempts[k]; delete db.exams[e.id]; save(); return { ok: true };
});
R('POST', '/api/exams/:id/start', ['student'], async ({ user, params, body }) => {
  const e = db.exams[params.id]; if (!e) throw nf(); if (!myClasses(user).some(c => c.id === e.classId && c.studentIds.includes(user.id))) throw forbid('Bài thi không dành cho bạn');
  const t = now(); if (t < e.opensAt) throw bad('Bài thi chưa mở'); if (t > e.closesAt) throw bad('Bài thi đã đóng');
  const mine = Object.values(db.attempts).filter(a => a.examId === e.id && a.userId === user.id);
  const aid = String(body.attemptId || ''); if (!/^[a-z0-9-]{6,40}$/.test(aid)) throw bad('Mã lượt thi không hợp lệ');
  if (!db.attempts[aid]) { if (mine.length >= (e.attempts || 1)) throw bad('Bạn đã hết số lần làm bài'); db.attempts[aid] = { id: aid, examId: e.id, userId: user.id, startedAt: t, graded: false }; save(); }
  else if (db.attempts[aid].userId !== user.id) throw forbid();
  return { bank: e.bank, limitSec: e.limitSec, startedAt: db.attempts[aid].startedAt, now: t };
});
R('GET', '/api/exams/:id/results', ['admin', 'teacher'], async ({ user, params }) => {
  const e = db.exams[params.id]; if (!e) throw nf(); if (!canTeach(user, e.classId)) throw forbid(); const c = db.classes[e.classId];
  const rows = c.studentIds.map(i => db.users[i]).filter(Boolean).map(u => {
    const at = Object.values(db.attempts).filter(a => a.examId === e.id && a.userId === u.id && a.graded).sort((a, b) => b.avg - a.avg || a.submittedAt - b.submittedAt);
    const a = at[0]; return { userId: u.id, name: u.name, username: u.username, status: a ? (a.late ? 'late' : 'done') : (Object.values(db.attempts).some(x => x.examId === e.id && x.userId === u.id) ? 'started' : 'none'), tries: at.length,
      attempt: a ? { id: a.id, sL: a.sL, sD: a.sD, avg: a.avg, acc: a.acc, correct: a.correct, wrong: a.wrong, missed: a.missed, usedSec: a.usedSec, submittedAt: a.submittedAt, receivedAt: a.receivedAt, late: a.late } : null };
  });
  return { exam: examPublic(e, user), rows };
});
R('GET', '/api/attempts/:id', ['admin', 'teacher'], async ({ user, params }) => {
  const a = db.attempts[params.id]; if (!a || !a.graded) throw nf(); const e = db.exams[a.examId]; if (!e || !canTeach(user, e.classId)) throw forbid(); const u = db.users[a.userId];
  return { attempt: a, bank: e.bank, student: u ? { name: u.name, username: u.username } : null, title: e.title };
});
const csvCell = (v) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
R('GET', '/api/exams/:id/results.csv', ['admin', 'teacher'], async ({ user, params }) => {
  const e = db.exams[params.id]; if (!e) throw nf(); if (!canTeach(user, e.classId)) throw forbid(); const c = db.classes[e.classId];
  const head = ['Họ tên', 'Tên đăng nhập', 'Trạng thái', 'Điểm chữ', 'Điểm số', 'Điểm TB', 'Chính xác %', 'Đúng', 'Sai', 'Bỏ sót', 'Thời gian nhập (giây)', 'Nộp lúc'], lines = [head.join(',')];
  for (const id of c.studentIds) { const u = db.users[id]; if (!u) continue; const a = Object.values(db.attempts).filter(x => x.examId === e.id && x.userId === id && x.graded).sort((x, y) => y.avg - x.avg)[0];
    lines.push([u.name, u.username, a ? (a.late ? 'Nộp muộn' : 'Đã nộp') : 'Chưa nộp', a?.sL, a?.sD, a?.avg, a ? (a.acc * 100).toFixed(1) : '', a?.correct, a?.wrong, a?.missed, a?.usedSec, a ? new Date(a.submittedAt).toISOString() : ''].map(csvCell).join(',')); }
  return { __raw: '\ufeff' + lines.join('\r\n'), type: 'text/csv; charset=utf-8', name: 'ket-qua-' + e.id + '.csv' };
});
R('GET', '/api/admin/backup', ['admin'], async () => { const syncs = {}; const ids = new Set([...fs.readdirSync(path.join(CFG.data, 'sync')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)), ...SYNC.keys()]); for (const id of ids) syncs[id] = userStore(id); return { __raw: JSON.stringify({ app: 'morse-unit', version: VERSION, at: now(), db, sync: syncs }), type: 'application/json', name: 'morse-backup-' + new Date().toISOString().slice(0, 10) + '.json' }; });

// đồng bộ dữ liệu cá nhân (offline-first)
R('POST', '/api/sync', ['*'], async ({ user, body }) => {
  const st = userStore(user.id); const incoming = Array.isArray(body.records) ? body.records.slice(0, 5000) : []; const mine = new Set();
  for (const r of incoming) {
    if (!r || typeof r.id !== 'string' || typeof r.updatedAt !== 'number' || r.id.length > 120) continue;
    if (r.type === 'session' && r.id.startsWith('s:ex:')) continue;                                  // điểm thi chỉ do máy chủ ghi
    const old = st.records[r.id];
    if (!old || r.updatedAt > old.updatedAt) { st.seq++; st.records[r.id] = { id: r.id, type: r.type, data: r.data, updatedAt: r.updatedAt, deleted: !!r.deleted, seq: st.seq }; mine.add(r.id); if (r.type === 'submission' && !r.deleted && user.role === 'student') handleSubmission(user, r); }
  }
  if (mine.size) saveUserStore(user.id);
  const since = Number(body.since) || 0;
  return { seq: st.seq, now: now(), records: Object.values(st.records).filter(r => r.seq > since && !(mine.has(r.id) && !r.id.startsWith('s:ex:'))).map(({ seq, ...r }) => r) };
});

// ---------- HTTP ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/markdown; charset=utf-8' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'" };
const corsH = () => CFG.cors ? { 'Access-Control-Allow-Origin': CFG.cors, 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS', Vary: 'Origin' } : {};
const send = (res, code, obj, h = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC, ...corsH(), ...h }); res.end(JSON.stringify(obj)); };
const readBody = (req) => new Promise((ok, no) => { let n = 0; const c = []; req.on('data', d => { n += d.length; if (n > 8e6) { no(new HttpError(413, 'Dữ liệu quá lớn')); req.destroy(); } else c.push(d); }); req.on('end', () => { try { ok(c.length ? JSON.parse(Buffer.concat(c).toString()) : {}); } catch { no(bad('JSON không hợp lệ')); } }); req.on('error', no); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const ip = (CFG.proxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
  try {
    if (req.method === 'OPTIONS') { res.writeHead(204, { ...corsH(), ...SEC }); return res.end(); }
    if (url.pathname === '/healthz') return send(res, 200, { ok: true, version: VERSION });
    if (url.pathname.startsWith('/api/')) {
      const route = routes.map(r => ({ r, m: r.re.exec(url.pathname) })).find(x => x.m && x.r.method === req.method);
      if (!route) throw nf('API không tồn tại');
      let user = null; const auth = String(req.headers.authorization || '');
      if (route.r.roles) { user = readToken(auth.replace(/^Bearer /, '')); if (!user) throw new HttpError(401, 'Cần đăng nhập'); if (!route.r.roles.includes('*') && !route.r.roles.includes(user.role)) throw forbid(); }
      const body = req.method === 'GET' || req.method === 'DELETE' ? {} : await readBody(req);
      const out = await route.r.fn({ user, body, params: route.m.groups || {}, ip, query: url.searchParams });
      if (out && out.__raw !== undefined) { res.writeHead(200, { 'Content-Type': out.type, 'Content-Disposition': `attachment; filename="${out.name}"`, 'Cache-Control': 'no-store', ...SEC, ...corsH() }); return res.end(out.__raw); }
      return send(res, 200, out);
    }
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    const fp = path.join(CFG.stat, p); if (!fp.startsWith(CFG.stat) || fp.includes(path.sep + 'server' + path.sep) || fp.includes('store.json')) { res.writeHead(403, SEC); return res.end(); }
    fs.readFile(fp, (err, data) => {
      if (err) { res.writeHead(404, SEC); return res.end('Not found'); }
      const h = { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', ...SEC };
      if (/(^|\/)(sw\.js|index\.html|manifest\.webmanifest)$/.test(p)) h['Cache-Control'] = 'no-cache'; else h['Cache-Control'] = 'public, max-age=86400';
      res.writeHead(200, h); res.end(data);
    });
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.code, { error: e.message });
    console.error(e); send(res, 500, { error: 'Lỗi máy chủ' });
  }
});
server.listen(CFG.port, () => console.log(`Morse server ${VERSION} · ${CFG.org} · http://localhost:${CFG.port}\n  ứng dụng: ${CFG.stat}\n  dữ liệu : ${CFG.data}\n  bắt buộc đăng nhập: ${CFG.requireLogin}`));
