import test from 'node:test'
import assert from 'node:assert/strict'
import { alignGroups, alignStats, buildTimeline, gradeGroups, GROUPS, groupChars, KOCH, MORSE, mergeAlign, normalizeKochFocusCharacters, patternOf } from '../../app/utils/morse'
import { frame, generate, headerLine, KINDS } from '../../app/utils/messages'

const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`)

test('căn chỉnh bài thu: đúng / sai / bỏ sót / nhầm', () => {
  const r = alignStats('ABCDE FGHIJ', 'ABXDE FGHI')
  assert.equal(r.correct, 8); assert.equal(r.wrong, 1); assert.equal(r.missed, 1)
  assert.deepEqual(r.per.C, [1, 0]); assert.equal(r.conf.C!.X, 1)
  assert.equal(alignStats('QQQQQ', 'QQQQQ').acc, 1)
})
test('căn theo nhóm (bài thi nhập theo ô) và gộp hai phần', () => {
  const r = alignGroups(['ABCDE', 'FGHIJ'], ['ABCDE', 'FGX'])
  assert.equal(r.correct, 7); assert.equal(r.wrong, 1); assert.equal(r.missed, 2)
  const m = mergeAlign([r, alignGroups(['12345'], ['12345'])])
  assert.equal(m.n, 15); assert.equal(m.correct, 12)
})
test('chấm điểm: số nhóm đúng hoàn toàn / tổng × 10', () => {
  const g = gradeGroups(['AAAAA', 'BBBBB', 'CCCCC', 'DDDDD'], ['AAAAA', 'BBBBB', 'CCCCC', 'DDDDX'])
  assert.equal(g.exact, 3); assert.equal(g.score, 7.5)
})
test('thời gian phát: chấm 66ms ở 75 ký tự/phút; nghỉ ký tự 3 và nhóm 7 đơn vị', () => {
  const u = 0.066
  near(buildTimeline('E', { cpm: 75 }).events[0]!.d, u)
  let tl = buildTimeline('EE', { cpm: 75 }); near(tl.events[1]!.s - tl.events[0]!.d, 3 * u)
  tl = buildTimeline('E E', { cpm: 75 }); near(tl.events[1]!.s - tl.events[0]!.s - tl.events[0]!.d, 7 * u)
})
test('Farnsworth: giãn riêng ký tự và nhóm', () => {
  const u = 0.066
  let tl = buildTimeline('EE', { cpm: 75, charSpace: 4 }); near(tl.events[1]!.s - tl.events[0]!.d, 12 * u)
  tl = buildTimeline('E E', { cpm: 75, charSpace: 1, wordSpace: 5 }); near(tl.events[1]!.s - tl.events[0]!.s - tl.events[0]!.d, 35 * u)
})
test('số tắt rút ngắn chữ số', () => {
  assert.ok(buildTimeline('0123456789', { cpm: 75, abbrev: true }).total < buildTimeline('0123456789', { cpm: 75 }).total)
})
test('số tắt chỉ tác động chữ số, không làm đổi mã chữ cái', () => {
  assert.equal(patternOf('0', true), '-')
  assert.equal(patternOf('5', true), '.')
  assert.equal(patternOf('A', true), MORSE.A)
  assert.equal(patternOf('5', false), MORSE['5'])
  assert.ok(buildTimeline('A5', { cpm: 75, abbrev: true }).total < buildTimeline('A5', { cpm: 75, abbrev: false }).total)
})
test('khung bản điện mở đầu "=" và kết thúc "+"', () => {
  assert.equal(frame('AAAAA', { header: true, nr: '123', kind: 'letters' }), '= AAAAA +')
  assert.equal(frame('AAAAA', { header: false }), 'AAAAA')
})
test('mọi loại bản điện đều sinh được và mã hóa được thành Morse', () => {
  for (const k of KINDS) {
    const text = generate(k.id, k.def); assert.ok(text.length > 0, k.id)
    const tl = buildTimeline(text, { cpm: 100 })
    assert.equal(tl.chars.length, text.replace(/ /g, '').length, `${k.id}: có ký tự không mã hóa được`)
  }
})
test('nhóm ký tự học: mọi ký tự đều có mã; Koch có 40 ký tự', () => {
  for (const g of GROUPS) for (const c of groupChars(g)) assert.ok(MORSE[c], `${g.id}: thiếu mã của ${c}`)
  assert.equal(KOCH.length, 40); assert.ok(KOCH.every(c => MORSE[c]))
})

test('chuẩn hóa ký tự cho bài luyện Koch tùy chỉnh', () => {
  assert.deepEqual(normalizeKochFocusCharacters('sh'), ['S', 'H'])
  assert.deepEqual(normalizeKochFocusCharacters('S-H-S'), ['S', 'H'])
  assert.deepEqual(normalizeKochFocusCharacters(['SH', 'KM']), ['S', 'H'])
  assert.deepEqual(normalizeKochFocusCharacters('🙂'), [])
})


test('thời lượng bản điện 30 nhóm khớp phần mềm cũ ở 15 chữ/phút', () => {
  const body = 'XAFRO WXNRX EZPMO GKOWJ JRMNJ WKXZQ KUPKS XOHVX FUDTF OVONK TSDVA DBHQA BGSIY FWZIM HXVUX PLPES KTUWS ETIXY SCYTX FXWQJ XHOVM VOQCX WSBXL XILJP RZJKP URFNX BLIDT YXSOS HONWX ZVHOL'
  const legacy = buildTimeline(`= ${body} +`, { cpm: 15, charSpace: 1, wordSpace: 1, groupSize: 5, groupSpaceUnits: 11.9 })
  assert.equal(Math.round(legacy.total), 671) // 11:11, tương thích cách hiển thị của phần mềm cũ
  const normal = buildTimeline(`= ${body} +`, { cpm: 15, charSpace: 1, wordSpace: 1 })
  assert.ok(legacy.total > normal.total + 45)
})

test('khoảng nghỉ quanh "=" và "+" hiệu chỉnh được bằng frameGapUnits, mặc định 7 đơn vị', () => {
  const gap = (tl: ReturnType<typeof buildTimeline>, i: number) => tl.events[i + 1]!.s - tl.events[i]!.s - tl.events[i]!.d
  const u = 0.066
  // "=" gồm 5 phần tử → phần tử cuối có chỉ số 4; ký tự kế tiếp bắt đầu ở chỉ số 5.
  const def = buildTimeline('= EEEEE +', { cpm: 75, groupSize: 5, groupSpaceUnits: 11.9 })
  near(gap(def, 4), 7 * u)
  const cal = buildTimeline('= EEEEE +', { cpm: 75, groupSize: 5, groupSpaceUnits: 11.9, frameGapUnits: 12 })
  near(gap(cal, 4), 12 * u)
  // khoảng nghỉ giữa hai nhóm không bị ảnh hưởng
  const two = buildTimeline('= EEEEE EEEEE +', { cpm: 75, groupSize: 5, groupSpaceUnits: 11.9, frameGapUnits: 12 })
  near(gap(two, 9), 11.9 * u)
})
test('dòng đầu điện cho phiếu nhập thi chuẩn', () => {
  assert.equal(headerLine({ nr: '1735', groups: 50 }), 'MSG ENG NR 01735 50 =')
  assert.equal(headerLine({ nr: '12345', groups: 50, digits: true }), 'MSG % NR 12345 50 =')
})
