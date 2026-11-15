import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTimeline } from '../../app/utils/morse'
import { cleanCell, gradeStandardExam, makeStandardExam, standardPlayText, standardTiming, STANDARD_EXAM } from '../../app/utils/stats'

const seeded = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }

test('bài thi chuẩn: 2 mẫu chữ → 50 nhóm chữ → 2 mẫu số → 50 nhóm số', () => {
  const ex = makeStandardExam(75, seeded())
  assert.deepEqual(ex.phases.map(p => p.id), ['sample-letters', 'letters', 'sample-digits', 'digits'])
  assert.equal(ex.phases[0]!.messages.length, 2); assert.equal(ex.phases[2]!.messages.length, 2)
  for (const p of ex.phases.filter(p => p.official)) { assert.equal(p.messages.length, 1); assert.equal(p.messages[0]!.length, 50) }
  for (const p of ex.phases) for (const m of p.messages) for (const g of m) assert.match(g, p.digits ? /^[0-9]{5}$/ : /^[A-Z]{5}$/)
  assert.match(ex.nr, /^\d{5}$/)
})
test('nội dung phát có đầu điện "= … +" và thời gian theo chuẩn, không phụ thuộc cài đặt cá nhân', () => {
  const g = ['ABCDE', 'FGHIJ']
  assert.equal(standardPlayText(g), '= ABCDE FGHIJ +')
  const t75 = buildTimeline(standardPlayText(g), standardTiming(75, false)).total
  const t40 = buildTimeline(standardPlayText(g), standardTiming(40, false)).total
  assert.ok(t40 > t75 * 1.7)
  const abbr = buildTimeline('= 01234 56789 +', standardTiming(75, true)).total
  const full = buildTimeline('= 01234 56789 +', { ...standardTiming(75, true), abbrev: false }).total
  assert.ok(abbr < full, 'phần số dùng số tắt')
})
test('chấm bài thi chuẩn theo nhóm: điểm = nhóm đúng / tổng × 10, trung bình hai phần', () => {
  const answer = { letters: ['AAAAA', 'BBBBB', 'CCCCC', 'DDDDD'], digits: ['11111', '22222', '33333', '44444'] }
  const typed = { letters: ['AAAAA', 'BBBBB', 'CCCCC', 'DDDDX'], digits: ['11111', '22222', '33333', '44444'] }
  const g = gradeStandardExam(answer, typed)
  assert.equal(g.letters.score, 7.5); assert.equal(g.digits.score, 10); assert.equal(g.average, 8.8)
  assert.equal(g.align.n, 40); assert.equal(g.align.wrong, 1); assert.equal(g.align.correct, 39)
  const empty = gradeStandardExam(answer, { letters: [], digits: [] })
  assert.equal(empty.average, 0); assert.equal(empty.align.missed, 40)
})
test('làm sạch ô nhập', () => {
  assert.equal(cleanCell('ab1c-dEfg', false), 'ABCDE'); assert.equal(cleanCell('a1b2c3d4e5f6', true), '12345'); assert.equal(cleanCell('', true), '')
  assert.equal(STANDARD_EXAM.officialGroups, 50)
})
