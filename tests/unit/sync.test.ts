import test from 'node:test'
import assert from 'node:assert/strict'
import { __resetForTests, dirtyRecords, getData, initDB, putData } from '../../app/utils/db'
import { getSyncStatus, setSyncCfg, syncNow } from '../../app/utils/db/sync'

// localStorage tối giản cho môi trường Node
const mem = new Map<string, string>()
;(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) }, removeItem: (k: string) => { mem.delete(k) }, key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size } }

/** Máy chủ giả: last-write-wins + seq tăng dần, đúng giao thức /api/sync. */
function fakeServer() {
  const recs = new Map<string, any>(); let seq = 0; const calls: any[] = []
  ;(globalThis as any).fetch = async (_url: string, init: any) => {
    const b = JSON.parse(init.body); calls.push({ headers: init.headers, body: b }); const mine = new Set<string>()
    for (const r of b.records) { const o = recs.get(r.id); if (!o || r.updatedAt > o.updatedAt) { seq++; recs.set(r.id, { ...r, seq }); mine.add(r.id) } }
    const out = [...recs.values()].filter(r => r.seq > b.since && !mine.has(r.id)).map(({ seq: _s, ...r }) => r)
    return { ok: true, status: 200, json: async () => ({ seq, records: out }) }
  }
  return { recs, calls, add: (r: any) => { seq++; recs.set(r.id, { ...r, seq }) } }
}

test.beforeEach(async () => { mem.clear(); __resetForTests(); await initDB() })

test('chưa cấu hình máy chủ: trạng thái "off", dữ liệu vẫn nằm chờ', async () => {
  putData('a', 'pref', 1)
  assert.equal(await syncNow(), false); assert.equal(getSyncStatus().state, 'off'); assert.equal(dirtyRecords().length, 1)
})
test('đồng bộ: đẩy bản ghi chờ, kéo bản ghi mới, xóa cờ chờ', async () => {
  const srv = fakeServer(); srv.add({ id: 's:remote', type: 'session', data: { n: 1 }, updatedAt: 50, deleted: false })
  setSyncCfg({ url: 'https://morse.example.com/', code: 'matkhau-dai-123' })
  await new Promise(r => setTimeout(r, 80))          // setSyncCfg tự kích hoạt một lần đồng bộ
  putData('s:local', 'session', { n: 2 })
  assert.equal(await syncNow(), true)
  assert.ok(srv.recs.has('s:local')); assert.deepEqual(getData('s:remote', null), { n: 1 })
  assert.equal(dirtyRecords().length, 0); assert.equal(getSyncStatus().state, 'ok')
  assert.equal(srv.calls.at(-1).headers['X-Sync-Code'], 'matkhau-dai-123')
})
test('lỗi mạng: giữ nguyên bản ghi chờ và báo lỗi', async () => {
  setSyncCfg({ url: 'https://x.test', code: 'abcdefgh1234' }); await new Promise(r => setTimeout(r, 80))
  ;(globalThis as any).fetch = async () => { throw new Error('mất kết nối') }
  putData('b', 'pref', 1)
  assert.equal(await syncNow(), false)
  assert.equal(getSyncStatus().state, 'error'); assert.equal(dirtyRecords().length, 1)
})
test('máy chủ từ chối mã: báo lỗi rõ ràng', async () => {
  setSyncCfg({ url: 'https://x.test', code: 'abcdefgh1234' }); await new Promise(r => setTimeout(r, 80))
  ;(globalThis as any).fetch = async () => ({ ok: false, status: 401, json: async () => ({}) })
  assert.equal(await syncNow(), false); assert.match(getSyncStatus().error, /Mã đồng bộ bị từ chối/)
})
