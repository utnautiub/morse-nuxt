import test from 'node:test'
import assert from 'node:assert/strict'
import { MORSE } from '../../app/utils/morse/code'
import { analyzeKeying } from '../../app/utils/morse/keying'
import { ISSUE_SHORT, LANES, clock, issueTone, layoutReview, reviewGeometry } from '../../app/utils/morse/timeline-layout'

function keyText(text: string, tweak: Record<string, number> = {}) {
  const out: { down: number; up: number }[] = []
  let t = 800, gi = 0, mi = 0
  text.split(' ').forEach(w => [...w].forEach((ch, ci) => [...MORSE[ch]!].forEach((sym, si) => {
    if (out.length) { t += tweak['g' + gi] ?? (si > 0 ? 60 : ci > 0 ? 180 : 420); gi++ }
    const d = tweak['m' + mi] ?? (sym === '.' ? 60 : 180)
    out.push({ down: t, up: t + d }); t += d; mi++
  })))
  return out
}
const ALL: [number, number] = [-1e9, 1e9]

test('đồng hồ định dạng phút:giây', () => {
  assert.equal(clock(0), '0:00')
  assert.equal(clock(65_400), '1:05')
  assert.equal(clock(-5), '0:00')
})

test('hình học: bài ngắn giữ tỷ lệ 0,25 px/ms, bài dài được nén', () => {
  const a = analyzeKeying(keyText('CQ DE'))
  const short = reviewGeometry(a, 20_000, 800)
  assert.equal(short.pxPerMs, 0.25)
  assert.ok(short.width >= 900)
  assert.equal(reviewGeometry(a, 200_000, 800).pxPerMs, 0.12)
  const long = reviewGeometry(a, 1_800_000, 800)
  assert.equal(long.pxPerMs, 0.06)
  assert.ok(long.width < 120_000)
})

test('bỏ đoạn im lặng dài ở đầu nhưng chừa lề 400 ms', () => {
  const a = analyzeKeying(keyText('CQ'))
  assert.equal(reviewGeometry(a, 5000, 60_000).viewStart, 59_600)
  assert.equal(reviewGeometry(a, 5000, 100).viewStart, -150)
})

test('bố cục: mỗi tín hiệu một ô, đường sóng đi qua mọi tín hiệu, chữ giải mã nằm đúng số chữ', () => {
  const a = analyzeKeying(keyText('CQ DE VN1ABC K'))
  const g = reviewGeometry(a, a.marks.at(-1)!.endMs, a.marks[0]!.startMs)
  const L = layoutReview(a, g, ALL, null)
  assert.equal(L.marks.length, a.marks.length)
  assert.equal(L.letters.length, a.chars.length)
  assert.equal(L.letters.map(l => l.text).join(''), a.decoded.replace(/ /g, ''))
  assert.equal(L.labels.length, 0)
  assert.equal(L.cursorX, null)
  assert.ok(L.wave.startsWith(`M0 ${LANES.low}`))
  assert.equal((L.wave.match(/L/g) ?? []).length, a.marks.length * 4 + 1)
})

test('nhãn lỗi: đúng loại, đúng chỗ, và không chồng nhau trong cùng một hàng', () => {
  const a = analyzeKeying(keyText('CQ DE VN1ABC K', { g3: 70, m2: 105, m6: 170, g11: 150, m13: 90 }), { expectedText: 'CQ DE VN1ABC K' })
  assert.ok(a.issues.length >= 4)
  const g = reviewGeometry(a, a.marks.at(-1)!.endMs, a.marks[0]!.startMs)
  const L = layoutReview(a, g, ALL, null)
  assert.equal(L.labels.length, a.issues.length)
  for (const row of [0, 1] as const) {
    const sameRow = L.labels.filter(l => l.row === row).sort((p, q) => p.x - q.x)
    for (let i = 1; i < sameRow.length; i++) assert.ok(sameRow[i]!.x >= sameRow[i - 1]!.x + sameRow[i - 1]!.w, `nhãn chồng nhau ở hàng ${row}`)
  }
  L.labels.forEach(l => assert.ok(Object.values(ISSUE_SHORT).includes(l.text)))
  assert.ok(L.bands.length >= 1)
})

test('nhãn lửng lơ có màu cảnh báo, các lỗi còn lại màu lỗi', () => {
  assert.equal(issueTone('mo_ho'), 'warn')
  for (const k of ['dinh', 'roi', 'meo_tich', 'meo_ta', 'nham'] as const) assert.equal(issueTone(k), 'err')
})

test('chỉ vẽ phần nhìn thấy và con trỏ đặt đúng vị trí', () => {
  const a = analyzeKeying(keyText('CQ DE VN1ABC PSE K CQ DE VN1ABC PSE K'))
  const g = reviewGeometry(a, a.marks.at(-1)!.endMs, a.marks[0]!.startMs)
  const full = layoutReview(a, g, ALL, 4000)
  const part = layoutReview(a, g, [a.marks[0]!.startMs, a.marks[0]!.startMs + 3000], null)
  assert.ok(part.marks.length < full.marks.length && part.marks.length > 0)
  assert.equal(full.cursorX, Math.round((4000 - g.viewStart) * g.pxPerMs * 10) / 10)
})

test('bài bị nén quá nhỏ thì ẩn chữ giải mã để khỏi chồng chữ', () => {
  const a = analyzeKeying(keyText('CQ DE VN1ABC K'))
  const g = { ...reviewGeometry(a, a.marks.at(-1)!.endMs, a.marks[0]!.startMs), pxPerMs: 0.06 }
  assert.equal(layoutReview(a, g, ALL, null).letters.length, 0)
})
