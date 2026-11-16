import test from 'node:test'
import assert from 'node:assert/strict'
import { audibleTime, edgeTime, outputDelay, risePoints, scheduleMark } from '../../app/utils/audio'

type Ev = { kind: 'set' | 'ramp'; v: number; t: number }
const fake = () => { const ev: Ev[] = []; return { ev, p: { setValueAtTime: (v: number, t: number) => { ev.push({ kind: 'set', v, t }) }, linearRampToValueAtTime: (v: number, t: number) => { ev.push({ kind: 'ramp', v, t }) } } as unknown as AudioParam } }

test('mép raised-cosine: đơn điệu, kết thúc đúng 1 và xuất phát từ 0', () => {
  const pts = risePoints(6)
  assert.equal(pts.length, 6)
  assert.ok(Math.abs(pts.at(-1)!.v - 1) < 1e-12 && Math.abs(pts.at(-1)!.t - 1) < 1e-12)
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i]!.v > pts[i - 1]!.v && pts[i]!.t > pts[i - 1]!.t)
  assert.ok(Math.abs(pts[2]!.v - 0.5) < 1e-12) // giữa mép = 0,5
})
test('thời gian mép: tối thiểu 1 ms, tối đa 20 ms và không quá 45% độ dài dấu', () => {
  assert.equal(edgeTime(0.005, 1), 0.005)
  assert.equal(edgeTime(0.1, 1), 0.02)
  assert.ok(Math.abs(edgeTime(0.005, 0.004) - 0.0018) < 1e-12)
  assert.equal(edgeTime(0, 1), 0.001)
})
test('một dấu: lịch thời gian tăng dần, chạm mức tín hiệu, hạ về 0 đúng lúc kết thúc', () => {
  for (const dur of [0.012, 0.066, 0.2]) {
    const { ev, p } = fake(); const s = 1, f = 1 + dur, level = 0.4
    scheduleMark(p, s, f, level, 0.005)
    for (let i = 1; i < ev.length; i++) assert.ok(ev[i]!.t >= ev[i - 1]!.t - 1e-12, `thời gian lùi ở ${i}`)
    assert.equal(ev[0]!.v, 0); assert.equal(ev[0]!.t, s)
    assert.ok(ev.some(e => Math.abs(e.v - level) < 1e-12))
    const last = ev.at(-1)!; assert.equal(last.v, 0); assert.ok(Math.abs(last.t - f) < 1e-9, `kết thúc ${last.t} ≠ ${f}`)
    // đối xứng: thời điểm biên độ đạt 50% cách mép đầu bằng cách mép cuối
    const half = ev.filter(e => e.kind === 'ramp' && Math.abs(e.v - level * 0.5) < 1e-9)
    assert.equal(half.length, 2); assert.ok(Math.abs((half[0]!.t - s) - (f - half[1]!.t)) < 1e-9)
  }
})
test('độ trễ ra loa: cộng baseLatency + outputLatency, chặn 0,5 s, thiếu thì 0', () => {
  assert.equal(outputDelay({ currentTime: 0 }), 0)
  assert.ok(Math.abs(outputDelay({ currentTime: 0, baseLatency: 0.01, outputLatency: 0.04 }) - 0.05) < 1e-12)
  assert.equal(outputDelay({ currentTime: 0, outputLatency: 9 }), 0.5)
  assert.equal(outputDelay({ currentTime: 0, baseLatency: NaN, outputLatency: -1 }), 0)
  assert.ok(Math.abs(audibleTime({ currentTime: 10, outputLatency: 0.08 }, 9) - 0.92) < 1e-12)
})
