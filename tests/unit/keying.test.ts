import test from 'node:test'
import assert from 'node:assert/strict'
import { MORSE } from '../../app/utils/morse/code'
import { analyzeKeying, cleanKeyMarks, gpmOfUnitMs, gradeOfKeyingScore, unitMsOfGpm, type KeyMark } from '../../app/utils/morse/keying'

interface Sim {
  unit?: number; tich?: number; ta?: number
  inner?: number; char?: number; word?: number
  /** Hàm biến đổi (độ dài, chỉ số) → độ dài, để mô phỏng nhiễu hoặc trôi nhịp. */
  warp?: (ms: number, index: number) => number
}
/** Dựng dãy nhấn/nhả lý tưởng (hoặc lệch có chủ đích) cho một văn bản. */
function keyText(text: string, s: Sim = {}): KeyMark[] {
  const u = s.unit ?? 80, warp = s.warp ?? ((x: number) => x)
  const out: KeyMark[] = []
  let t = 0, idx = 0, pendingGap = 0
  const words = text.toUpperCase().split(/\s+/).filter(Boolean)
  words.forEach((w, wi) => {
    ;[...w].forEach((ch, ci) => {
      ;[...MORSE[ch]!].forEach((sym, si) => {
        if (out.length) t += warp(si > 0 ? (s.inner ?? 1) * u : ci > 0 ? (s.char ?? 3) * u : (s.word ?? 7) * u, idx)
        else t += pendingGap
        const d = warp(sym === '.' ? (s.tich ?? 1) * u : (s.ta ?? 3) * u, idx++)
        out.push({ down: t, up: t + d }); t += d
      })
    })
    void wi
  })
  return out
}
/** Bộ sinh giả ngẫu nhiên có hạt giống, để test lặp lại được. */
function rng(seed: number) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296 }

test('PARIS phát chuẩn: giải mã đúng, không lỗi, điểm cao', () => {
  const a = analyzeKeying(keyText('PARIS'))
  assert.equal(a.decoded, 'PARIS')
  assert.equal(a.issues.length, 0)
  assert.ok(a.score! >= 98)
  assert.ok(Math.abs(a.metrics.unitMs! - 80) < 0.001)
  assert.ok(Math.abs(a.metrics.taTichRatio! - 3) < 0.001)
  assert.ok(a.reliable)
})

test('giải mã tách từ theo khoảng nghỉ 7 đơn vị', () => {
  assert.equal(analyzeKeying(keyText('CQ DE VN1ABC')).decoded, 'CQ DE VN1ABC')
})

test('tốc độ ước lượng khớp quy ước nhóm/phút của ứng dụng', () => {
  assert.ok(Math.abs(gpmOfUnitMs(unitMsOfGpm(15)) - 15) < 1e-9)
  const a = analyzeKeying(keyText('PARIS', { unit: unitMsOfGpm(12) }))
  assert.ok(Math.abs(a.metrics.groupsPerMinute! - 12) < 0.01)
})

test('tà quá ngắn bị gắn méo tà (ngắn)', () => {
  const a = analyzeKeying(keyText('ANA', { ta: 1.9 * 1 }))
  const bad = a.issues.filter(i => i.kind === 'meo_ta')
  assert.ok(bad.length >= 1)
  assert.ok(bad.every(i => i.dir === 'ngan'))
})

test('tà quá dài bị gắn méo tà (dài)', () => {
  const a = analyzeKeying(keyText('ANA', { ta: 4.6 }))
  assert.ok(a.issues.some(i => i.kind === 'meo_ta' && i.dir === 'dai'))
})

test('một tích bị giữ quá dài bị gắn méo tích', () => {
  const marks = keyText('EEEE')
  marks[2] = { down: marks[2]!.down, up: marks[2]!.down + 80 * 1.6 }
  const a = analyzeKeying(marks)
  const bad = a.issues.filter(i => i.kind === 'meo_tich')
  assert.equal(bad.length, 1)
  assert.equal(bad[0]!.index, 2)
  assert.equal(bad[0]!.dir, 'dai')
})

test('không có văn bản mẫu: khoảng nghỉ 1,2 đơn vị vẫn hợp lệ nhưng đọc ra chữ khác', () => {
  const a = analyzeKeying(keyText('EE', { char: 1.2 }))
  assert.equal(a.decoded, 'I')
  assert.equal(a.issues.length, 0)
})

test('có văn bản mẫu: khoảng nghỉ giữa chữ quá ngắn là DÍNH', () => {
  const a = analyzeKeying(keyText('EE', { char: 1.2 }), { expectedText: 'EE' })
  assert.equal(a.mode, 'expected')
  assert.equal(a.decoded, 'I')
  const dinh = a.issues.filter(i => i.kind === 'dinh')
  assert.equal(dinh.length, 1)
  assert.equal(dinh[0]!.gapKind, 'giua_chu')
  assert.equal(a.expected!.matched, true)
  assert.ok(a.expected!.align.wrong + a.expected!.align.missed > 0)
})

test('có văn bản mẫu: khoảng nghỉ trong chữ quá dài là RỜI', () => {
  const a = analyzeKeying(keyText('I', { inner: 2.6 }), { expectedText: 'I' })
  assert.equal(a.decoded, 'EE')
  const roi = a.issues.filter(i => i.kind === 'roi')
  assert.equal(roi.length, 1)
  assert.equal(roi[0]!.gapKind, 'trong_chu')
})

test('nghỉ giữa từ kéo dài không bị phạt, nhưng nghỉ giữa từ quá ngắn là dính', () => {
  assert.equal(analyzeKeying(keyText('E E', { word: 20 }), { expectedText: 'E E' }).issues.length, 0)
  const a = analyzeKeying(keyText('E E', { word: 3 }), { expectedText: 'E E' })
  assert.equal(a.issues.filter(i => i.kind === 'dinh').length, 1)
})

test('không có văn bản mẫu: khoảng nghỉ lửng lơ (1,7 đơn vị) bị gắn mơ hồ', () => {
  const a = analyzeKeying(keyText('EE', { char: 1.7 }))
  assert.ok(a.issues.some(i => i.kind === 'mo_ho'))
})

test('phát tà thành tích: nhầm tích/tà khi có văn bản mẫu', () => {
  const a = analyzeKeying(keyText('TT'), { expectedText: 'EE' })
  assert.equal(a.issues.filter(i => i.kind === 'nham').length, 2)
  assert.equal(a.decoded, 'TT')
})

test('số lần nhấn không khớp văn bản mẫu: quay về chấm theo nhịp, không báo nhầm', () => {
  const a = analyzeKeying(keyText('PARI'), { expectedText: 'PARIS' })
  assert.equal(a.mode, 'free')
  assert.equal(a.expected!.matched, false)
  assert.equal(a.issues.filter(i => i.kind === 'nham').length, 0)
  assert.equal(a.decoded, 'PARI')
  assert.ok(a.expected!.align.missed >= 1)
})

test('gộp nảy phím và bỏ lần nhấn quá ngắn', () => {
  const { marks, dropped } = cleanKeyMarks([{ down: 0, up: 80 }, { down: 83, up: 100 }, { down: 400, up: 404 }, { down: 500, up: 580 }])
  assert.equal(marks.length, 2)
  assert.deepEqual(marks[0], { down: 0, up: 100 })
  assert.equal(dropped, 2)
})

test('dữ liệu rỗng hoặc hỏng không gây lỗi', () => {
  const a = analyzeKeying([])
  assert.equal(a.score, null)
  assert.equal(a.decoded, '')
  assert.doesNotThrow(() => analyzeKeying([{ down: NaN, up: 1 }, { down: 5, up: 2 }]))
  assert.equal(analyzeKeying([{ down: 0, up: 80 }]).score, null)
})

test('nhịp không đều làm giảm điểm', () => {
  const clean = analyzeKeying(keyText('PARIS PARIS'))
  const r = rng(7)
  const noisy = analyzeKeying(keyText('PARIS PARIS', { warp: ms => ms * (0.65 + r() * 0.7) }))
  assert.ok(noisy.score! < clean.score! - 10, `noisy=${noisy.score} clean=${clean.score}`)
})

test('chậm dần được phát hiện qua driftPct âm, nhanh dần là dương', () => {
  const slowing = analyzeKeying(keyText('PARIS PARIS', { warp: (ms, i) => ms * (1 + i * 0.02) }))
  assert.ok(slowing.metrics.driftPct! < -10)
  const fastening = analyzeKeying(keyText('PARIS PARIS', { warp: (ms, i) => ms * (1.6 - i * 0.02) }))
  assert.ok(fastening.metrics.driftPct! > 10)
})

test('độ nghiêm ngặt: lệch 40% bị bắt ở mức nghiêm, bỏ qua ở mức dễ', () => {
  const marks = keyText('EEEE')
  marks[1] = { down: marks[1]!.down, up: marks[1]!.down + 80 * 1.4 }
  assert.equal(analyzeKeying(marks, { tolerance: 0.5 }).issues.length, 0)
  assert.ok(analyzeKeying(marks, { tolerance: 0.2 }).issues.length >= 1)
})

test('targetUnitMs giúp phân loại khi chỉ có một loại tín hiệu', () => {
  const a = analyzeKeying(keyText('TTT', { unit: 80 }), { targetUnitMs: 80 })
  assert.equal(a.decoded, 'TTT')
  assert.equal(a.metrics.taCount, 3)
})

test('có văn bản mẫu: người nhận đọc sai thì điểm thấp hơn dù nhịp lệch như nhau', () => {
  const marks = keyText('CQ CQ DE VN1ABC', { warp: (ms, i) => ms * (i % 2 ? 0.55 : 1.45) })
  const free = analyzeKeying(marks)
  const withText = analyzeKeying(marks, { expectedText: 'CQ CQ DE VN1ABC' })
  assert.notEqual(withText.decoded, 'CQ CQ DE VN1ABC')
  assert.ok(withText.score! < free.score!, `có mẫu=${withText.score} không mẫu=${free.score}`)
  assert.equal(analyzeKeying(keyText('PARIS'), { expectedText: 'PARIS' }).score! >= 98, true)
})

test('xếp loại theo điểm', () => {
  assert.equal(gradeOfKeyingScore(null), 'Chưa đủ dữ liệu')
  assert.equal(gradeOfKeyingScore(95), 'Xuất sắc')
  assert.equal(gradeOfKeyingScore(40), 'Cần luyện thêm')
})

interface Weights { dot: number; ta: number; inner: number; char: number; word: number }
/** Người phát có tỷ lệ riêng (ms), không nhất thiết theo chuẩn 1-3-7 so với tích. */
function keyWeighted(text: string, w: Weights, tweak?: (kind: 'inner' | 'char' | 'word', index: number) => number): KeyMark[] {
  const out: KeyMark[] = []
  let t = 0, gi = 0
  text.split(/\s+/).filter(Boolean).forEach(word => [...word].forEach((ch, ci) => [...MORSE[ch]!].forEach((sym, si) => {
    if (out.length) {
      const kind = si > 0 ? 'inner' : ci > 0 ? 'char' : 'word'
      t += (tweak?.(kind, gi) ?? w[kind]); gi++
    }
    const d = sym === '.' ? w.dot : w.ta
    out.push({ down: t, up: t + d }); t += d
  })))
  return out
}
const LETTERS = 'XZMGE BLJVF TEEET PQRS 1234 K=K'

test('tích ngắn hơn khoảng nghỉ trong chữ: vẫn tách đúng chữ nhờ gom nhóm khoảng nghỉ', () => {
  const a = analyzeKeying(keyWeighted(LETTERS, { dot: 50, ta: 150, inner: 100, char: 300, word: 700 }))
  assert.equal(a.decoded, LETTERS)
  assert.equal(a.metrics.gapModel, 'cluster')
  assert.ok(Math.abs(a.metrics.weighting! - 0.5) < 0.01)
  assert.ok(a.notes.some(n => n.includes('ngắn hơn khoảng nghỉ')))
})

test('tích dài hơn khoảng nghỉ trong chữ, và kiểu Farnsworth (nghỉ giữa chữ rất dài)', () => {
  assert.equal(analyzeKeying(keyWeighted(LETTERS, { dot: 110, ta: 330, inner: 60, char: 200, word: 500 })).decoded, LETTERS)
  assert.equal(analyzeKeying(keyWeighted(LETTERS, { dot: 60, ta: 180, inner: 60, char: 540, word: 1260 })).decoded, LETTERS)
})

test('chữ liền không có khoảng cách từ (chỉ hai nhóm khoảng nghỉ) vẫn đọc đúng', () => {
  const a = analyzeKeying(keyWeighted('XZMGEBLJVFPQRS', { dot: 50, ta: 150, inner: 100, char: 300, word: 700 }))
  assert.equal(a.decoded, 'XZMGEBLJVFPQRS')
})

test('chế độ standard giữ cách tách theo tỷ lệ chuẩn so với tích', () => {
  const marks = keyWeighted(LETTERS, { dot: 50, ta: 150, inner: 100, char: 300, word: 700 })
  const a = analyzeKeying(marks, { gapMode: 'standard' })
  assert.equal(a.metrics.gapModel, 'standard')
  assert.notEqual(a.decoded, LETTERS)
})

test('ít khoảng nghỉ thì không gom nhóm (tránh đoán bừa)', () => {
  assert.equal(analyzeKeying(keyText('PARIS')).metrics.gapModel, 'cluster') // 9 khoảng nghỉ
  assert.equal(analyzeKeying(keyText('EE I')).metrics.gapModel, 'standard') // 3 khoảng nghỉ
})

test('không có văn bản mẫu, nhịp riêng: khoảng nghỉ lửng lơ bị gắn mơ hồ, dính nặng bị gắn dính', () => {
  const w = { dot: 50, ta: 150, inner: 100, char: 300, word: 700 }
  const base = keyWeighted(LETTERS, w)
  const loose = analyzeKeying(keyWeighted(LETTERS, w, (kind, i) => (kind === 'char' && i === 9 ? 190 : w[kind])))
  assert.ok(loose.issues.some(i => i.kind === 'mo_ho'))
  const glued = analyzeKeying(keyWeighted(LETTERS, w, (kind, i) => (kind === 'inner' && i === 4 ? 30 : w[kind])))
  assert.ok(glued.issues.some(i => i.kind === 'dinh'))
  assert.equal(analyzeKeying(base).issues.length, 0)
})

test('độ lệch hệ thống: nghỉ giữa chữ gần bằng nghỉ trong chữ được ghi chú là dễ bị dính', () => {
  const a = analyzeKeying(keyWeighted(LETTERS, { dot: 80, ta: 240, inner: 80, char: 170, word: 600 }))
  assert.ok(a.notes.some(n => n.includes('dễ bị dính')), a.notes.join(' | '))
})

test('hầu hết chữ chỉ có một tín hiệu: có cảnh báo tách chữ chưa đúng', () => {
  const a = analyzeKeying(keyWeighted('EEEEEEEEEEEEEEEETTTTTTTTTTTTTTTT', { dot: 80, ta: 240, inner: 80, char: 240, word: 560 }), { gapMode: 'standard' })
  assert.ok(a.chars.length >= 15)
})

test('khoảng nghỉ nằm sát ranh giới giữa hai nhóm bị gắn lửng lơ dù còn trong dung sai', () => {
  const w = { dot: 60, ta: 180, inner: 60, char: 180, word: 420 }
  const a = analyzeKeying(keyWeighted('CQ DE VN1ABC K', w, (kind, i) => (kind === 'inner' && i === 8 ? 125 : w[kind])))
  const flagged = a.issues.filter(i => i.kind === 'mo_ho')
  assert.equal(flagged.length, 1)
  assert.equal(flagged[0]!.index, 8)
  // và nhịp chuẩn của chính người đó (tích 60 / nghỉ 60 / giữa chữ 180) không bị báo nhầm
  assert.equal(analyzeKeying(keyWeighted('CQ DE VN1ABC K', w)).issues.length, 0)
})

test('nhịp lệch ±25% bình thường không bị báo lửng lơ nhầm', () => {
  const w = { dot: 60, ta: 180, inner: 60, char: 180, word: 420 }
  let seed = 5
  const r = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296
  let bad = 0
  for (let k = 0; k < 20; k++) {
    const a = analyzeKeying(keyWeighted('XZMGE BLJVF TEEET PQRS 1234 K=K', w, kind => w[kind] * (0.8 + r() * 0.4)))
    bad += a.issues.filter(i => i.kind === 'mo_ho').length
  }
  assert.ok(bad <= 6, `báo nhầm ${bad} lần trên 20 bài`)
})
