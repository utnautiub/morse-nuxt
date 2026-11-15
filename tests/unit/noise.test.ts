import test from 'node:test'
import assert from 'node:assert/strict'
import { fillRadioNoise, RADIO_NOISE } from '../../app/utils/audio/noise'

const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
const make = (seed: number, rate = 8000) => { const a = new Float32Array(rate * RADIO_NOISE.seconds); fillRadioNoise(a, rate, seeded(seed)); return a }
const bin = (a: Float32Array, rate: number, hz: number) => { // năng lượng tại một tần số bằng Goertzel
  const w = 2 * Math.PI * hz / rate, c = 2 * Math.cos(w); let s1 = 0, s2 = 0
  for (let i = 0; i < 32768; i++) { const s0 = a[i]! + c * s1 - s2; s2 = s1; s1 = s0 }
  return s1 * s1 + s2 * s2 - c * s1 * s2
}
/** Trung bình 13 tần số quanh hz để bớt dao động ngẫu nhiên của một ô phổ. */
const band = (a: Float32Array, rate: number, hz: number) => { let t = 0; for (let k = -6; k <= 6; k++) t += bin(a, rate, hz + k * 13); return t / 13 }
test('nhiễu tự sinh: hữu hạn, đỉnh đúng mức, có năng lượng, tái lập được với cùng hạt giống', () => {
  const a = make(1), b = make(1), c = make(2)
  let peak = 0, rms = 0
  for (const v of a) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); rms += v * v }
  assert.ok(Math.abs(peak - RADIO_NOISE.peak) < 1e-6)
  assert.ok(Math.sqrt(rms / a.length) > 0.05)
  assert.deepEqual(a.slice(0, 100), b.slice(0, 100)); assert.notDeepEqual(a.slice(0, 100), c.slice(0, 100))
})
test('phổ nằm trong băng thông máy thu: 1 kHz mạnh hơn hẳn 6 kHz, 300 Hz mạnh hơn 50 Hz', () => {
  const rate = 16000, a = make(3, rate)
  assert.ok(band(a, rate, 1000) > 3 * band(a, rate, 6000), 'cắt cao')
  assert.ok(band(a, rate, 300) > 1.5 * band(a, rate, 50), 'cắt thấp')
})
test('vòng lặp liền mạch: bước nhảy giữa mẫu cuối và mẫu đầu không lớn hơn bước nhảy thông thường', () => {
  const a = make(4); let maxStep = 0
  for (let i = 1; i < a.length; i++) maxStep = Math.max(maxStep, Math.abs(a[i]! - a[i - 1]!))
  assert.ok(Math.abs(a[0]! - a.at(-1)!) <= maxStep * 1.05)
})
