import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveWeights, charTable, confusions, dailySeries, streakInfo, weakChars, weakFocusChars, weightedGroups, buildSession } from '../../app/utils/stats'
import type { Session } from '../../app/types'

const now = Date.now(), day = 864e5
const sess = (per: Session['per'], ago = 0, extra: Partial<Session> = {}): Session =>
  ({ ts: now - ago, mode: 'koch', n: 100, acc: 0.7, per, conf: {}, correct: 0, wrong: 0, missed: 0, ...extra })
const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`)

test('luyện thích ứng: ký tự yếu chiếm phần lớn, tổng xác suất = 1', () => {
  const pool = ['Q', 'J', 'K', 'M', 'S', 'X']
  const table = charTable([sess({ Q: [10, 5], J: [10, 6], K: [10, 9], M: [10, 10], S: [10, 10] })])
  const w = adaptiveWeights(pool, table), W = Object.fromEntries(w.map(x => [x.c, x]))
  near(w.reduce((t, x) => t + x.w, 0), 1)
  assert.ok(W.Q!.w > W.J!.w && W.J!.w > W.K!.w)
  assert.equal(W.K!.w, W.M!.w)
  assert.ok(W.X!.state === 'new' && W.X!.w > W.K!.w)
  assert.deepEqual(weakChars(table, { minN: 3 }), ['Q', 'J'])
  const g = weightedGroups(400, w).join('')
  const share = (g.split('Q').length + g.split('J').length - 2) / g.length
  assert.ok(share > 0.6, `ký tự yếu chỉ chiếm ${share}`)
})
test('luyện thích ứng: tỷ lệ giảm dần khi tiến bộ', () => {
  const pool = ['Q', 'J', 'K', 'X'], base = [sess({ Q: [10, 5], J: [10, 6], K: [10, 9] })]
  const q = (list: Session[]) => adaptiveWeights(pool, charTable(list)).find(x => x.c === 'Q')!.w
  const q0 = q(base), q1 = q([sess({ Q: [10, 9], J: [10, 9] }), ...base]), q2 = q([sess({ Q: [30, 30], J: [30, 30] }), ...base])
  assert.ok(q1 < q0 && q2 < q1)
})
test('luyện thích ứng: ký tự có retrievability dưới 85% được tăng trọng số dù accuracy cao', () => {
  const pool = ['Q', 'K', 'M']
  const table = charTable([sess({ Q: [20, 19], K: [20, 19], M: [20, 19] })])
  const base = adaptiveWeights(pool, table)
  const memory = { Q: { character: 'Q', stability: 1, difficulty: 5, lastReviewAt: 1, avgLatencyMs: 300, optimalWpm: 15, reviews: 10, retrievability: 0.7 } }
  const scheduled = adaptiveWeights(pool, table, memory)
  assert.ok(scheduled.find(item => item.c === 'Q')!.w > base.find(item => item.c === 'Q')!.w)
  assert.equal(scheduled.find(item => item.c === 'Q')!.state, 'weak')
})
test('chuỗi ngày luyện và chuỗi dài nhất', () => {
  const at = (...d: number[]) => d.map(i => sess({}, i * day))
  assert.equal(streakInfo(at(0, 1, 2, 4)).current, 3); assert.equal(streakInfo(at(0, 1, 2, 4)).best, 3)
  assert.equal(streakInfo(at(1, 2)).current, 2)       // hôm nay chưa luyện vẫn giữ chuỗi hôm qua
  assert.equal(streakInfo(at(3)).current, 0)
})
test('thống kê theo ngày: trung bình có trọng số', () => {
  const ds = dailySeries([sess({}, 0, { n: 10, acc: 0.8, cpm: 75, sec: 120 }), sess({}, 0, { n: 10, acc: 1, cpm: 100, sec: 60 })], 7)
  near(ds[6]!.acc!, 0.9); assert.equal(ds[6]!.cpm, 87.5); near(ds[6]!.min, 3); assert.equal(ds[5]!.acc, null)
})
test('các cặp hay nhầm được cộng dồn', () => {
  const c = confusions([sess({}, 0, { conf: { H: { S: 3 } } }), sess({}, 1000, { conf: { H: { S: 2 }, Q: { O: 1 } } })])
  assert.deepEqual(c[0], ['H→S', 5])
})
test('dựng session: điền mặc định và tự tính số ký tự', () => {
  const s = buildSession({ mode: 'practice', per: { A: [4, 3], B: [6, 6] }, correct: 9 })
  assert.equal(s.n, 10); near(s.acc, 0.9); assert.equal(s.wrong, 0); assert.ok(s.ts > 0)
})


test('nhóm ôn Morse: giữ ký tự yếu đủ mẫu và vẫn đưa mẫu ít vào kiểm tra thêm', () => {
  const table = {
    G: { n: 5, ok: 2.65, raw: 5, rawOk: 2, acc: 0.53 },
    K: { n: 1, ok: 0, raw: 1, rawOk: 0, acc: 0 },
    W: { n: 1, ok: 0, raw: 1, rawOk: 0, acc: 0 },
    A: { n: 4, ok: 4, raw: 4, rawOk: 4, acc: 1 },
  }
  assert.deepEqual(weakChars(table, { minN: 2, below: 0.9 }), ['G'])
  assert.deepEqual(weakFocusChars(table, { below: 0.9 }), ['G', 'K', 'W'])
})
