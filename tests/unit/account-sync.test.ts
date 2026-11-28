import test from 'node:test'
import assert from 'node:assert/strict'
import { __resetForTests, clearAllLocal, dirtyRecords, getData, hasLocalData, initDB, markAllDirty, putData, applyRemote } from '../../app/utils/db'
import { getSyncStatus, resetSyncCursor, setSyncTransport, syncNow, type SyncTransport } from '../../app/utils/db/sync'
import { gradeOf, scoreFromAcc } from '../../app/config/grading'
import { normalizeUsername, USERNAME_RE } from '../../app/types/account'

const mem = new Map<string, string>()
;(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) }, removeItem: (k: string) => { mem.delete(k) }, key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size } }
;(globalThis as any).navigator ??= { onLine: true }

/** Mô phỏng hàm SQL sync_records: bản updatedAt lớn hơn thắng, seq tăng dần, không trả lại bản vừa gửi. */
function fakeAccount() {
  const recs = new Map<string, any>(); let seq = 0; const calls: { n: number; since: number; pull: boolean }[] = []
  const t: SyncTransport = async (records, since, pull) => {
    calls.push({ n: records.length, since, pull })
    const mine = new Set<string>()
    for (const r of records) { const o = recs.get(r.id); if (!o || r.updatedAt > o.updatedAt) { seq++; recs.set(r.id, { ...r, seq }); mine.add(r.id) } }
    const out = pull ? [...recs.values()].filter(r => r.seq > since && !mine.has(r.id)).map(({ seq: _s, ...r }) => r) : []
    return { seq, records: out }
  }
  return { t, recs, calls }
}

test.beforeEach(async () => { mem.clear(); __resetForTests(); await initDB(); setSyncTransport(null); resetSyncCursor() })

test('đồng bộ theo tài khoản: đẩy bản ghi chờ và kéo bản ghi của tài khoản', async () => {
  const acc = fakeAccount()
  acc.recs.set('s:remote', { id: 's:remote', type: 'session', data: { n: 2 }, updatedAt: 10, deleted: false, seq: 1 })
  putData('settings', 'pref', { gpm: 5 })
  setSyncTransport(acc.t)
  assert.equal(await syncNow(), true)
  assert.equal(getSyncStatus().state, 'ok')
  assert.equal(dirtyRecords().length, 0)
  assert.ok(acc.recs.has('settings'))
  assert.deepEqual(getData('s:remote', null), { n: 2 })
})

test('nhiều bản ghi được chia lô, chỉ lô cuối kéo dữ liệu', async () => {
  const acc = fakeAccount()
  for (let i = 0; i < 650; i++) putData(`s:${i}`, 'session', { i })
  setSyncTransport(acc.t)
  assert.equal(await syncNow(), true)
  assert.deepEqual(acc.calls.map(c => [c.n, c.pull]), [[300, false], [300, false], [50, true]])
  assert.equal(acc.recs.size, 650)
  assert.equal(dirtyRecords().length, 0)
})

test('máy dùng chung: xóa dữ liệu cục bộ, đánh dấu lại toàn bộ khi gộp vào tài khoản', async () => {
  putData('a', 'pref', 1); putData('b', 'session', { n: 1 })
  applyRemote([{ id: 'c', type: 'pref', data: 3, updatedAt: Date.now() + 5, deleted: false }])
  assert.equal(hasLocalData(), true)
  assert.equal(dirtyRecords().length, 2)
  assert.equal(markAllDirty(), 3)
  assert.equal(dirtyRecords().length, 3)
  await clearAllLocal()
  assert.equal(hasLocalData(), false)
  assert.equal(getData('a', 'mặc định'), 'mặc định')
})

test('thang điểm 10 và xếp loại', () => {
  assert.equal(scoreFromAcc(0.8), 8)
  assert.equal(scoreFromAcc(0.6667), 6.7)
  assert.equal(gradeOf(8).id, 'gioi')
  assert.equal(gradeOf(7.9).id, 'kha')
  assert.equal(gradeOf(6.5).id, 'kha')
  assert.equal(gradeOf(5).id, 'dat')
  assert.equal(gradeOf(4.9).id, 'khong-dat')
})

test('chuẩn hóa tên đăng nhập tiếng Việt', () => {
  assert.equal(normalizeUsername(' Nguyễn Văn Đức '), 'nguyen.van.duc')
  assert.ok(USERNAME_RE.test(normalizeUsername('Trần B')))
  assert.ok(!USERNAME_RE.test('ab'))
  assert.ok(!USERNAME_RE.test('a b c'))
})
