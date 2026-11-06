import test from 'node:test'
import assert from 'node:assert/strict'
import { MORSE } from '../../app/utils/morse/code'
import { analyzeKeying, type KeyMark } from '../../app/utils/morse/keying'
import { detectTone, extractKeyMarks } from '../../app/utils/morse/audio-keying'

/** Dãy nhấn/nhả lý tưởng cho văn bản, bắt đầu sau `lead` ms. */
function keyText(text: string, unit = 80, lead = 300, ta = 3): KeyMark[] {
  const out: KeyMark[] = []
  let t = lead
  text.split(/\s+/).filter(Boolean).forEach((w, wi) => [...w].forEach((ch, ci) => [...MORSE[ch]!].forEach((sym, si) => {
    if (out.length) t += (si > 0 ? 1 : ci > 0 ? 3 : 7) * unit
    const d = (sym === '.' ? 1 : ta) * unit
    out.push({ down: t, up: t + d }); t += d
  })))
  return out
}
function rng(seed: number) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296 }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())

interface Synth { sr?: number; hz?: number; amp?: number; noise?: number; fade?: boolean; seed?: number; tail?: number; riseMs?: number }
/** Âm thanh tổng hợp: sóng sin khóa bằng phím có cạnh cosin, cộng nhiễu trắng, tùy chọn pha-đinh chậm. */
function synth(marks: KeyMark[], o: Synth = {}): Float32Array {
  const sr = o.sr ?? 44100, hz = o.hz ?? 700, amp = o.amp ?? 0.5, noise = o.noise ?? 0, rise = (o.riseMs ?? 5) / 1000
  const total = ((marks.at(-1)?.up ?? 0) + (o.tail ?? 600)) / 1000
  const x = new Float32Array(Math.floor(total * sr))
  const r = rng(o.seed ?? 1), phase = r() * 2 * Math.PI
  for (let i = 0; i < x.length; i++) {
    const t = i / sr
    let env = 0
    for (const m of marks) {
      const a = m.down / 1000, b = m.up / 1000
      if (t < a - rise || t > b + rise) continue
      const up = Math.min(1, Math.max(0, (t - a) / rise + 0.5)), down = Math.min(1, Math.max(0, (b - t) / rise + 0.5))
      env = Math.max(env, Math.min(0.5 - 0.5 * Math.cos(Math.PI * up), 0.5 - 0.5 * Math.cos(Math.PI * down)))
    }
    const fade = o.fade ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(2 * Math.PI * t / 9)) : 1
    x[i] = amp * fade * env * Math.sin(2 * Math.PI * hz * t + phase) + noise * gauss(r)
  }
  return x
}
const TEXT = 'CQ DE VN1ABC K'

test('dò đúng tần số âm trong nhiễu', () => {
  const t = detectTone(synth(keyText(TEXT), { hz: 612, noise: 0.15 }), 44100)
  assert.ok(Math.abs(t.hz - 612) <= 2, `hz=${t.hz}`)
  assert.ok(t.strength > 10)
})

test('tệp sạch: thời điểm nhấn/nhả lệch dưới 5 ms và giải mã đúng', () => {
  const truth = keyText(TEXT)
  const res = extractKeyMarks(synth(truth), 44100)
  assert.equal(res.quality, 'tot')
  assert.equal(res.marks.length, truth.length)
  res.marks.forEach((m, i) => {
    assert.ok(Math.abs(m.down - truth[i]!.down) < 5, `down ${i}: ${m.down} vs ${truth[i]!.down}`)
    assert.ok(Math.abs((m.up - m.down) - (truth[i]!.up - truth[i]!.down)) < 5, `dur ${i}`)
  })
  assert.equal(analyzeKeying(res.marks).decoded, TEXT)
})

test('nhiễu trắng đáng kể vẫn giải mã đúng', () => {
  const res = extractKeyMarks(synth(keyText(TEXT), { noise: 0.2, seed: 5 }), 44100)
  assert.equal(analyzeKeying(res.marks).decoded, TEXT)
  assert.ok(res.quality === 'tot' || res.quality === 'trung_binh')
})

test('các tần số lấy mẫu khác nhau (8k, 22,05k, 48k)', () => {
  for (const sr of [8000, 22050, 48000]) {
    const res = extractKeyMarks(synth(keyText(TEXT), { sr, hz: 600, noise: 0.1 }), sr)
    assert.equal(analyzeKeying(res.marks).decoded, TEXT, `sr=${sr}`)
    assert.ok(Math.abs(res.toneHz - 600) <= 2)
  }
})

test('tốc độ nhanh (đơn vị 45 ms) vẫn đọc đúng', () => {
  const res = extractKeyMarks(synth(keyText(TEXT, 45), { sr: 22050, noise: 0.1, riseMs: 3 }), 22050)
  assert.equal(analyzeKeying(res.marks).decoded, TEXT)
})

test('pha-đinh chậm (mức tín hiệu đổi 3 lần) vẫn đọc đúng', () => {
  const res = extractKeyMarks(synth(keyText('CQ CQ CQ DE VN1ABC VN1ABC K', 80), { fade: true, noise: 0.05, sr: 22050 }), 22050)
  assert.equal(analyzeKeying(res.marks).decoded, 'CQ CQ CQ DE VN1ABC VN1ABC K')
})

test('lỗi nhịp trong âm thanh được phát hiện: tà quá ngắn bị gắn méo tà', () => {
  const res = extractKeyMarks(synth(keyText('ANANAN', 80, 300, 1.9)), 44100)
  const a = analyzeKeying(res.marks)
  assert.ok(a.issues.some(i => i.kind === 'meo_ta' && i.dir === 'ngan'))
})

test('chỉ có nhiễu: không có tín hiệu, không có dấu nhấn', () => {
  const r = rng(3)
  const noise = new Float32Array(44100 * 5).map(() => 0.2 * gauss(r))
  const res = extractKeyMarks(noise, 44100)
  assert.equal(res.quality, 'khong_co_tin_hieu')
  assert.equal(res.marks.length, 0)
})

test('nhập tần số thủ công và tệp quá ngắn / tần số lấy mẫu thấp', () => {
  const res = extractKeyMarks(synth(keyText('EEE')), 44100, { toneHz: 700 })
  assert.equal(res.marks.length, 3)
  assert.equal(extractKeyMarks(new Float32Array(100), 44100).marks.length, 0)
  assert.equal(extractKeyMarks(new Float32Array(10000), 1000).quality, 'khong_co_tin_hieu')
})

test('giới hạn thời lượng phân tích kèm cảnh báo', () => {
  const res = extractKeyMarks(synth(keyText(TEXT)), 44100, { maxSeconds: 2 })
  assert.ok(res.analyzedSec <= 2.01)
  assert.ok(res.warnings.some(w => w.includes('giây đầu')))
})

/** Bộ tạo âm thanh nhanh cho tệp dài: chỉ ghi các mẫu quanh từng dấu nhấn thay vì quét mọi dấu cho mọi mẫu. */
function synthFast(marks: KeyMark[], sr: number, hz: number, noise: number, seed: number): Float32Array {
  const x = new Float32Array(Math.floor(((marks.at(-1)?.up ?? 0) + 600) / 1000 * sr))
  const r = rng(seed), rise = 0.005, w = 2 * Math.PI * hz / sr
  if (noise > 0) for (let i = 0; i < x.length; i++) x[i] = noise * gauss(r)
  for (const m of marks) {
    const a = m.down / 1000, b = m.up / 1000
    const i0 = Math.max(0, Math.floor((a - rise) * sr)), i1 = Math.min(x.length - 1, Math.ceil((b + rise) * sr))
    for (let i = i0; i <= i1; i++) {
      const t = i / sr
      const up = Math.min(1, Math.max(0, (t - a) / rise + 0.5)), down = Math.min(1, Math.max(0, (b - t) / rise + 0.5))
      x[i] = x[i]! + 0.5 * Math.min(0.5 - 0.5 * Math.cos(Math.PI * up), 0.5 - 0.5 * Math.cos(Math.PI * down)) * Math.sin(w * i)
    }
  }
  return x
}

test('tệp dài 30 phút: bộ giải mặc định phân tích trọn vẹn và vẫn đọc đúng', () => {
  const unit = 80, base = 'CQ DE VN1ABC K'
  const line = keyText(base, unit, 0)
  const lineMs = line.at(-1)!.up + 7 * unit
  const reps = Math.floor((29.8 * 60 * 1000) / lineMs)
  const marks: KeyMark[] = []
  for (let k = 0; k < reps; k++) for (const m of line) marks.push({ down: m.down + k * lineMs + 300, up: m.up + k * lineMs + 300 })
  const sr = 11025 // đúng mức trang âm thanh dùng khi giải mã
  const x = synthFast(marks, sr, 650, 0.15, 11)
  assert.ok(x.length / sr > 29 * 60)

  const t0 = Date.now()
  const res = extractKeyMarks(x, sr)
  const t1 = Date.now()
  const a = analyzeKeying(res.marks)
  const t2 = Date.now()
  console.log(`# 30 phút: ${marks.length} dấu nhấn, tách tín hiệu ${t1 - t0} ms, chấm điểm ${t2 - t1} ms`)

  assert.equal(res.warnings.filter(w => w.includes('giây đầu')).length, 0, 'không bị cắt khi chưa vượt 30 phút')
  assert.ok(Math.abs(res.analyzedSec - x.length / sr) < 0.01)
  assert.equal(res.marks.length, marks.length)
  assert.equal(a.decoded, Array(reps).fill(base).join(' '))
  assert.ok(a.score! >= 95, `score=${a.score}`)
  assert.ok(Math.abs(res.toneHz - 650) <= 2)
})

test('tệp vượt 30 phút bị cắt ở mốc 30 phút kèm cảnh báo', () => {
  const sr = 8000, unit = 80
  const line = keyText('CQ DE VN1ABC K', unit, 0)
  const lineMs = line.at(-1)!.up + 7 * unit
  const reps = Math.floor((31 * 60 * 1000) / lineMs)
  const marks: KeyMark[] = []
  for (let k = 0; k < reps; k++) for (const m of line) marks.push({ down: m.down + k * lineMs + 300, up: m.up + k * lineMs + 300 })
  const res = extractKeyMarks(synthFast(marks, sr, 700, 0.1, 5), sr)
  assert.ok(res.analyzedSec <= 1800.01 && res.analyzedSec > 1799)
  assert.ok(res.warnings.some(w => w.includes('giây đầu')))
})

interface Weights { dot: number; ta: number; inner: number; char: number; word: number }
/** Người phát có tỷ lệ riêng (ms), không nhất thiết theo chuẩn 1-3-7 so với tích. */
function keyWeighted(text: string, w: Weights, lead = 300): KeyMark[] {
  const out: KeyMark[] = []
  let t = lead
  text.split(/\s+/).filter(Boolean).forEach(word => [...word].forEach((ch, ci) => [...MORSE[ch]!].forEach((sym, si) => {
    if (out.length) t += si > 0 ? w.inner : ci > 0 ? w.char : w.word
    const d = sym === '.' ? w.dot : w.ta
    out.push({ down: t, up: t + d }); t += d
  })))
  return out
}
const RANDOM_LETTERS = 'XZMGE BLJVF TEEET PQRS 1234 K=K AB5CD'

test('tích ngắn, khoảng nghỉ trong chữ dài (kiểu tệp bị đọc thành TEEET TEEET…): đọc đúng từ âm thanh', () => {
  const truth = keyWeighted(RANDOM_LETTERS, { dot: 50, ta: 150, inner: 100, char: 300, word: 700 })
  const res = extractKeyMarks(synth(truth, { sr: 11025, noise: 0.1, riseMs: 20 }), 11025)
  const a = analyzeKeying(res.marks)
  assert.equal(a.decoded, RANDOM_LETTERS)
  assert.equal(a.metrics.gapModel, 'cluster')
})

test('pha-đinh sâu (mức tín hiệu lên xuống khoảng 8 dB) cộng nhiễu vẫn tách đủ tín hiệu', () => {
  const truth = keyWeighted(RANDOM_LETTERS, { dot: 70, ta: 210, inner: 70, char: 210, word: 490 })
  const res = extractKeyMarks(synth(truth, { sr: 11025, noise: 0.2, fade: true, riseMs: 10 }), 11025)
  assert.equal(analyzeKeying(res.marks).decoded, RANDOM_LETTERS)
})

test('cạnh tín hiệu rất mềm (60 ms) với tích ngắn (40 ms): độ dài tích không bị đo ngắn đi', () => {
  const truth = keyWeighted(RANDOM_LETTERS, { dot: 40, ta: 120, inner: 90, char: 270, word: 630 })
  const res = extractKeyMarks(synth(truth, { sr: 11025, noise: 0.05, riseMs: 60 }), 11025)
  assert.equal(res.marks.length, truth.length)
  const dotErr = truth.map((m, i) => ({ m, i })).filter(({ m }) => m.up - m.down < 60).map(({ m, i }) => (res.marks[i]!.up - res.marks[i]!.down) - (m.up - m.down))
  const mean = dotErr.reduce((a, b) => a + b, 0) / dotErr.length
  assert.ok(Math.abs(mean) < 6, `lệch trung bình ${mean} ms`)
  assert.equal(analyzeKeying(res.marks).decoded, RANDOM_LETTERS)
})
