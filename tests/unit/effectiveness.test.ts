import test from 'node:test'
import assert from 'node:assert/strict'
import type { Session } from '../../app/types'
import { buildEffectReport, effectForCoach, normalCdf, sessionsToCsv, twoProportionP } from '../../app/utils/stats'

const mk = (ts: number, per: Record<string, [number, number]>, extra: Partial<Session> = {}): Session => {
  const n = Object.values(per).reduce((t, e) => t + e[0], 0), correct = Object.values(per).reduce((t, e) => t + e[1], 0)
  return { ts, mode: 'practice', cpm: 60, n, correct, wrong: n - correct, missed: 0, acc: n ? correct / n : 0, per, conf: {}, ...extra }
}
const DAY = 864e5
/** 6 bài đầu: Q,H yếu (50%), các ký tự E,T,A,N,M ổn (90%). 6 bài sau: yếu lên theo `weakAfter`, đối chứng lên theo `ctrlAfter`. */
const series = (weakAfter: number, ctrlAfter: number): Session[] => [
  ...Array.from({ length: 6 }, (_, i) => mk(i * DAY, { Q: [4, 2], H: [4, 2], E: [10, 9], T: [10, 9], A: [10, 9], N: [10, 9], M: [10, 9] }, { cpm: 50 })),
  ...Array.from({ length: 6 }, (_, i) => mk((10 + i) * DAY, { Q: [4, Math.round(4 * weakAfter)], H: [4, Math.round(4 * weakAfter)], E: [10, Math.round(10 * ctrlAfter)], T: [10, Math.round(10 * ctrlAfter)], A: [10, Math.round(10 * ctrlAfter)], N: [10, Math.round(10 * ctrlAfter)], M: [10, Math.round(10 * ctrlAfter)] }, { cpm: 70 })),
]
test('phân phối chuẩn và kiểm tra hai tỷ lệ', () => {
  assert.ok(Math.abs(normalCdf(0) - 0.5) < 1e-6); assert.ok(Math.abs(normalCdf(1.96) - 0.975) < 1e-3); assert.ok(Math.abs(normalCdf(-1.96) - 0.025) < 1e-3)
  assert.ok(Math.abs(twoProportionP(50, 100, 50, 100) - 1) < 1e-6)
  assert.ok(twoProportionP(50, 100, 80, 100) < 0.001)
  assert.equal(twoProportionP(0, 0, 3, 5), 1)
})
test('ký tự yếu khá lên nhiều hơn nhóm đối chứng → "improved", hiệu quả ròng trừ tiến bộ chung', () => {
  const r = buildEffectReport(series(1, 1))
  assert.equal(r.ready, true); assert.equal(r.verdict, 'improved')
  assert.deepEqual(r.weak.map(w => w.ch).sort(), ['H', 'Q'])
  assert.ok(Math.abs(r.weakDeltaPp! - 50) < 1e-9)           // 50% → 100%
  assert.ok(Math.abs(r.controlDeltaPp! - 10) < 1e-9)        // 90% → 100%
  assert.ok(Math.abs(r.didPp! - 40) < 1e-9)
  assert.equal(r.hasControl, true); assert.equal(r.cpmBefore, 50); assert.equal(r.cpmAfter, 70)
})
test('mọi ký tự cùng khá lên như nhau: tiến bộ ròng gần 0, không kết luận là biện pháp có tác dụng', () => {
  const r = buildEffectReport(series(0.75, 0.9))   // yếu +25pp nhưng đối chứng 90%→90%; kiểm tra phép trừ
  assert.ok(Math.abs(r.didPp! - 25) < 1e-9)
  const flat = buildEffectReport(series(0.5, 0.9))
  assert.equal(flat.ready, true); assert.ok(Math.abs(flat.didPp!) < 1e-9); assert.notEqual(flat.verdict, 'improved')
})
test('ký tự yếu tệ đi → "declined"', () => {
  assert.equal(buildEffectReport(series(0, 0.9)).verdict, 'declined')
})
test('thiếu dữ liệu: nói rõ lý do, không bịa kết quả', () => {
  const few = buildEffectReport(series(1, 1).slice(0, 5)); assert.equal(few.ready, false); assert.match(few.reason!, /ít nhất/)
  const strong = Array.from({ length: 10 }, (_, i) => mk(i * DAY, { E: [10, 10], T: [10, 10] }))
  const r = buildEffectReport(strong); assert.equal(r.ready, false); assert.match(r.reason!, /chưa có ký tự nào yếu/)
  assert.equal(effectForCoach(r), null)
})
test('tóm tắt cho huấn luyện viên AI không chứa dữ liệu định danh', () => {
  const c = effectForCoach(buildEffectReport(series(1, 1)))!
  assert.equal(c.verdict, 'improved'); assert.equal(c.netEffectPp, 40)
  assert.ok(!/@|email|name/i.test(JSON.stringify(c)))
})
test('CSV: tiêu đề, thoát dấu phẩy/ngoặc kép, sắp theo thời gian', () => {
  const csv = sessionsToCsv([mk(2 * DAY, { A: [1, 1] }, { mode: 'a,"b"' }), mk(DAY, { A: [1, 0] })], 'HV01')
  const lines = csv.trim().split('\n')
  assert.match(lines[0]!, /^anon_id,time_iso,mode/); assert.equal(lines.length, 3)
  assert.match(lines[1]!, /^HV01,1970-01-02/); assert.ok(lines[2]!.includes('"a,""b"""'))
})
