// Kiểm thử schema + RLS của supabase/schema.sql trên PGlite (Postgres WASM), giả lập môi trường Supabase.
import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'

const schemaPath = process.argv[2] || new URL("../../supabase/schema.sql", import.meta.url)
const db = new PGlite()
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('  ✔', name) } else { fail++; console.log('  ✖', name, extra) } }

await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  create publication supabase_realtime;
`)
await db.exec(fs.readFileSync(schemaPath, 'utf8'))
// chạy lại lần 2: phải idempotent
await db.exec(fs.readFileSync(schemaPath, 'utf8'))
console.log('Schema chạy 2 lần không lỗi')

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
const U = { admin: id(1), comp1: id(2), lead1: id(3), s1: id(4), s2: id(5), s3: id(6), s4: id(7), indie: id(8), comp2: id(9) }
const C1 = id(101), C2 = id(102), P1 = id(201), P2 = id(202), P3 = id(203)
await db.exec(`
  insert into public.units (id, name, kind, parent_id) values
    ('${C1}', 'Đại đội 1', 'company', null), ('${C2}', 'Đại đội 2', 'company', null),
    ('${P1}', 'Trung đội 1', 'platoon', '${C1}'), ('${P2}', 'Trung đội 2', 'platoon', '${C1}'), ('${P3}', 'Trung đội 1', 'platoon', '${C2}');
  insert into auth.users (id) select unnest(array['${Object.values(U).join("','")}']::uuid[]);
  insert into public.profiles (id, username, full_name, role, unit_id) values
    ('${U.admin}', 'admin', 'Quản trị', 'admin', null),
    ('${U.comp1}', 'dd1', 'Cán bộ ĐĐ1', 'company', '${C1}'),
    ('${U.comp2}', 'dd2', 'Cán bộ ĐĐ2', 'company', '${C2}'),
    ('${U.lead1}', 'td1', 'Cán bộ TĐ1', 'platoon', '${P1}'),
    ('${U.s1}', 'hv1', 'Học viên 1', 'student', '${P1}'),
    ('${U.s2}', 'hv2', 'Học viên 2', 'student', '${P1}'),
    ('${U.s3}', 'hv3', 'Học viên 3', 'student', '${P2}'),
    ('${U.s4}', 'hv4', 'Học viên 4', 'student', '${P3}'),
    ('${U.indie}', 'tudo', 'Tự do', 'independent', null);
`)

async function as(user, fn) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${user}', false);`)
  try { return await fn() } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`) }
}
const q = async (sql, params) => (await db.query(sql, params)).rows
const names = async () => (await q('select username from public.profiles order by username')).map(r => r.username).join(',')
async function fails(sql, params) { try { await db.query(sql, params); return false } catch { return true } }

console.log('\nXem hồ sơ theo vai trò')
ok('trung đội 1 thấy mình + học viên TĐ1', await as(U.lead1, names) === 'hv1,hv2,td1', await as(U.lead1, names))
ok('đại đội 1 thấy cán bộ TĐ + học viên ĐĐ1, không thấy ĐĐ2', await as(U.comp1, names) === 'dd1,hv1,hv2,hv3,td1', await as(U.comp1, names))
ok('học viên chỉ thấy chính mình', await as(U.s1, names) === 'hv1')
ok('người dùng tự do chỉ thấy chính mình', await as(U.indie, names) === 'tudo')
const adminSees = await as(U.admin, names)
ok('quản trị thấy mọi người trừ người dùng tự do', !adminSees.includes('tudo') && adminSees.includes('hv4'), adminSees)

console.log('\nĐồng bộ dữ liệu luyện tập')
const push = (recs, since = 0, pull = true) => q('select public.sync_records($1::jsonb, $2, $3) as r', [JSON.stringify(recs), since, pull])
const r1 = await as(U.s1, () => push([{ id: 's:1', type: 'session', data: { acc: 0.9, ts: 1 }, updatedAt: 100 }, { id: 'settings', type: 'pref', data: { gpm: 5 }, updatedAt: 100 }]))
ok('học viên đẩy được bản ghi', r1[0].r.seq >= 2 && r1[0].r.records.length === 0, JSON.stringify(r1[0].r))
await as(U.s1, () => push([{ id: 'settings', type: 'pref', data: { gpm: 1 }, updatedAt: 50 }]))
const kept = await as(U.s1, () => q(`select data from public.user_records where id = 'settings'`))
ok('bản cũ hơn không ghi đè bản mới', kept[0].data.gpm === 5)
const pulled = await as(U.s1, () => push([], 0))
ok('kéo lại toàn bộ khi since = 0', pulled[0].r.records.length === 2)
ok('học viên khác không đọc được dữ liệu hv1', (await as(U.s2, () => q('select * from public.user_records'))).length === 0)
ok('cán bộ trung đội đọc được dữ liệu hv1', (await as(U.lead1, () => q(`select * from public.user_records where user_id = '${U.s1}'`))).length === 2)
ok('cán bộ đại đội đọc được dữ liệu hv1', (await as(U.comp1, () => q(`select * from public.user_records where user_id = '${U.s1}'`))).length === 2)
ok('cán bộ ĐĐ2 không đọc được dữ liệu hv1', (await as(U.comp2, () => q(`select * from public.user_records where user_id = '${U.s1}'`))).length === 0)
ok('không ghi được bản ghi cho người khác', await as(U.s1, () => fails(`insert into public.user_records (user_id, id, type, updated_at) values ('${U.s2}', 'x', 'pref', 1)`)))
ok('khách (anon) không gọi được sync_records', await (async () => { await db.exec('set role anon'); const f = await fails(`select public.sync_records('[]'::jsonb, 0, true)`); await db.exec('reset role'); return f })())

console.log('\nHồ sơ: chỉ sửa được tên và cấp bậc của mình')
ok('tự sửa họ tên', !(await as(U.s1, () => fails(`update public.profiles set full_name = 'HV Một' where id = '${U.s1}'`))))
ok('không tự nâng vai trò', await as(U.s1, () => fails(`update public.profiles set role = 'admin' where id = '${U.s1}'`)))
ok('không tự đổi đơn vị', await as(U.s1, () => fails(`update public.profiles set unit_id = '${P2}' where id = '${U.s1}'`)))
const otherName = await as(U.s1, async () => { await db.query(`update public.profiles set full_name = 'hack' where id = '${U.s2}'`); return null })
const s2name = (await q(`select full_name from public.profiles where id = '${U.s2}'`))[0].full_name
ok('không sửa được hồ sơ người khác', s2name === 'Học viên 2', s2name)
ok('không tự tạo hồ sơ', await as(U.s1, () => fails(`insert into public.profiles (id, username) values ('${id(99)}', 'xx')`)))

console.log('\nTrạng thái trực tuyến')
ok('học viên ghi trạng thái của mình', !(await as(U.s1, () => fails(`insert into public.presence (user_id, page, label) values ('${U.s1}', '/train/koch', 'Koch')`))))
ok('không ghi trạng thái cho người khác', await as(U.s1, () => fails(`insert into public.presence (user_id) values ('${U.s2}')`)))
ok('cán bộ trung đội thấy trạng thái', (await as(U.lead1, () => q('select * from public.presence'))).length === 1)
ok('học viên trung đội khác không thấy', (await as(U.s3, () => q('select * from public.presence'))).length === 0)

console.log('\nBài kiểm tra')
const E = id(301)
await db.exec(`
  insert into public.exams (id, created_by, unit_id, title, mode, speed) values ('${E}', '${U.lead1}', '${P1}', 'KT1', 'basic', 15);
  insert into public.exam_keys (exam_id, letters, digits) values ('${E}', 'ABC', '123');
  insert into public.exam_assignments (exam_id, user_id) values ('${E}', '${U.s1}');
`)
ok('học viên được giao thấy bài', (await as(U.s1, () => q('select * from public.exams'))).length === 1)
ok('học viên không được giao không thấy bài', (await as(U.s3, () => q('select * from public.exams'))).length === 0)
ok('học viên KHÔNG đọc được đáp án', await as(U.s1, () => fails('select * from public.exam_keys')))
ok('cán bộ cũng không đọc đáp án trực tiếp', await as(U.lead1, () => fails('select * from public.exam_keys')))
ok('học viên không tự sửa điểm', await as(U.s1, () => fails(`update public.exam_assignments set score = 10 where user_id = '${U.s1}'`)))
ok('cán bộ trung đội thấy bài giao', (await as(U.lead1, () => q('select * from public.exam_assignments'))).length === 1)
ok('đại đội thấy bài của trung đội con', (await as(U.comp1, () => q('select * from public.exams'))).length === 1)
ok('đại đội khác không thấy', (await as(U.comp2, () => q('select * from public.exams'))).length === 0)
ok('nhật ký không đọc được từ trình duyệt', await as(U.admin, () => fails('select * from public.audit_log')))
ok('mật khẩu tạm không đọc được từ trình duyệt (kể cả quản trị)', await as(U.admin, () => fails('select * from public.temp_passwords')))

console.log('\nBảng xếp hạng')
const now = Date.now()
await db.exec(`
  insert into public.user_records (user_id, id, type, data, updated_at) values
    ('${U.s1}', 'lb1', 'session', '{"ts": ${now - 3600e3}, "sec": 600, "n": 100, "acc": 0.95, "cpm": 40}', ${now}),
    ('${U.s2}', 'lb2', 'session', '{"ts": ${now - 3600e3}, "sec": 300, "n": 50, "acc": 0.8, "cpm": 30}', ${now}),
    ('${U.s1}', 'lb-old', 'session', '{"ts": ${now - 40 * 864e5}, "sec": 9999, "n": 1, "acc": 1, "cpm": 99}', ${now - 40 * 864e5}),
    ('${U.indie}', 'lb3', 'session', '{"ts": ${now - 3600e3}, "sec": 120, "n": 20, "acc": 1, "cpm": 20}', ${now});
`)
const lb = (user, scope, unit = null, days = 7) => as(user, () => q('select * from public.leaderboard($1, $2, $3) order by full_name', [scope, unit, days]))
const tdBoard = await lb(U.s1, 'platoon')
ok('học viên xem BXH trung đội mình (2 người)', tdBoard.length === 2, JSON.stringify(tdBoard.map(r => r.full_name)))
ok('BXH tính đúng phút & độ chính xác, bỏ buổi ngoài kỳ', Number(tdBoard[0].minutes) === 10 && Number(tdBoard[0].acc) === 0.95 && Number(tdBoard[0].best_cpm) === 40, JSON.stringify(tdBoard[0]))
ok('đánh dấu "là tôi"', tdBoard.find(r => r.user_id === U.s1)?.is_me === true, JSON.stringify(tdBoard.map(r => [r.full_name, r.is_me])))
ok('học viên xem BXH đại đội (3 người, không có ĐĐ2)', (await lb(U.s1, 'company')).length === 3)
ok('học viên không xem được BXH toàn hệ thống', (await lb(U.s1, 'all')).length === 0)
ok('học viên không xem trung đội khác (bỏ qua p_unit)', (await lb(U.s3, 'platoon', P1)).every(r => r.full_name === 'Học viên 3'))
ok('đại đội 2 không xem được trung đội của ĐĐ1', (await lb(U.comp2, 'platoon', P1)).length === 0)
ok('quản trị xem toàn hệ thống (4 học viên)', (await lb(U.admin, 'all')).length === 4)
ok('học viên không xem BXH người tự học', await as(U.s1, () => fails(`select * from public.leaderboard('independent')`)))
ok('người tự học chưa đồng ý: chỉ thấy chính mình', (await lb(U.indie, 'independent')).length === 1)
ok('người tự học không hiện với người khác khi chưa đồng ý', (await lb(U.admin, 'independent')).length === 0)
await as(U.indie, () => q(`update public.profiles set leaderboard_opt_in = true where id = '${U.indie}'`))
ok('đồng ý hiện tên → có trên BXH', (await lb(U.admin, 'independent')).length === 1)
ok('khách (chưa đăng nhập) không gọi được', await fails(`select * from public.leaderboard('platoon')`))

console.log('\nRàng buộc dữ liệu')
ok('học viên phải có đơn vị', await fails(`insert into public.profiles (id, username, role) values ('${U.s1}', 'zz', 'student')`))
ok('tên đăng nhập sai định dạng bị chặn', await fails(`update public.profiles set username = 'Có Dấu' where id = '${U.s1}'`))

console.log(`\n${pass} đạt, ${fail} lỗi`)
process.exit(fail ? 1 : 0)
