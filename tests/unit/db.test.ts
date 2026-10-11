import test from 'node:test'
import assert from 'node:assert/strict'
import { __resetForTests, applyRemote, dirtyRecords, getData, importRecords, initDB, listType, markClean, putData, removeData, subscribe } from '../../app/utils/db'

test.beforeEach(async () => { __resetForTests(); await initDB() })

test('ghi bản ghi: đọc lại được và được đánh dấu chờ đồng bộ', () => {
  putData('settings', 'pref', { gpm: 20 })
  assert.deepEqual(getData('settings', null), { gpm: 20 })
  assert.equal(dirtyRecords().length, 1)
  assert.equal(getData('khong-co', 'mac-dinh'), 'mac-dinh')
})
test('markClean chỉ xóa cờ khi bản ghi chưa bị sửa tiếp trong lúc gửi', () => {
  const r1 = putData('a', 'pref', 1, 100)
  putData('a', 'pref', 2, 200)                       // sửa tiếp khi đang gửi bản cũ
  markClean([{ id: 'a', updatedAt: r1.updatedAt }])
  assert.equal(dirtyRecords().length, 1)
  markClean([{ id: 'a', updatedAt: 200 }]); assert.equal(dirtyRecords().length, 0)
})
test('xóa là đánh dấu xóa (lan sang thiết bị khác)', () => {
  putData('s:1', 'session', { x: 1 }); removeData('s:1')
  assert.equal(listType('session').length, 0)
  assert.equal(dirtyRecords().find(r => r.id === 's:1')?.deleted, true)
})
test('bản từ máy chủ: bản mới hơn thắng, bản cũ hơn bị bỏ qua', () => {
  putData('settings', 'pref', { gpm: 10 }, 500)
  const n = applyRemote([{ id: 'settings', type: 'pref', data: { gpm: 99 }, updatedAt: 400, deleted: false }])
  assert.equal(n, 0); assert.deepEqual(getData('settings', null), { gpm: 10 })
  applyRemote([{ id: 'settings', type: 'pref', data: { gpm: 30 }, updatedAt: 900, deleted: false }])
  assert.deepEqual(getData('settings', null), { gpm: 30 })
})
test('người nghe nhận sự kiện local / remote / clean', () => {
  const ev: string[] = []; const off = subscribe((src, ids) => ev.push(src + ':' + ids.join(',')))
  const r = putData('k', 'pref', 1); markClean([r]); applyRemote([{ id: 'z', type: 'pref', data: 1, updatedAt: 1, deleted: false }]); off()
  assert.deepEqual(ev, ['local:k', 'clean:k', 'remote:z'])
})
test('nhập sao lưu: chỉ nhận bản mới hơn và đánh dấu chờ gửi', () => {
  putData('a', 'pref', 'moi', 300)
  const n = importRecords([{ id: 'a', type: 'pref', data: 'cu', updatedAt: 100, deleted: false }, { id: 'b', type: 'pref', data: 'b', updatedAt: 100, deleted: false }])
  assert.equal(n, 1); assert.equal(getData('a', ''), 'moi'); assert.equal(getData('b', ''), 'b')
})
