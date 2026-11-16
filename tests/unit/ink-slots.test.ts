import test from 'node:test'
import assert from 'node:assert/strict'
import { buildInkSlots, bodyGroups, heardCount, nextSlot, typedFromGrades } from '../../app/utils/ink/slots'

test('có đầu điện: = mở, + kết, ký tự thân đánh số theo nhóm', () => {
  const s = buildInkSlots('= AB C7 +', true)
  assert.deepEqual(s.map(x => x.kind), ['open', 'body', 'body', 'body', 'body', 'close'])
  assert.deepEqual(s.map(x => x.ch).join(''), '=ABC7+')
  assert.deepEqual(s.filter(x => x.kind === 'body').map(x => [x.group, x.pos, x.body]), [[0, 0, 0], [0, 1, 1], [1, 0, 2], [1, 1, 3]])
  assert.deepEqual(s.map(x => x.src), [0, 2, 3, 5, 6, 8])
})
test('không đầu điện: mọi ký tự là thân, dấu = thật trong thân không bị coi là khung', () => {
  const s = buildInkSlots('AB = CD', false)
  assert.ok(s.every(x => x.kind === 'body'))
  assert.equal(s.length, 5)
  assert.equal(bodyGroups(s).length, 3)
})
test('một token duy nhất "+" không bị nhận nhầm là ô kết', () => {
  const s = buildInkSlots('+', true)
  assert.equal(s[0]!.kind, 'body')
})
test('heardCount: chỉ tính ký tự đã phát xong', () => {
  const chars = [{ e: 0.5 }, { e: 1.2 }, { e: 2 }]
  assert.equal(heardCount(chars, 0), 0)
  assert.equal(heardCount(chars, 0.5), 1)
  assert.equal(heardCount(chars, 1.9), 2)
  assert.equal(heardCount(chars, 99), 3)
})
test('nextSlot: ô đầu tiên chưa xong', () => {
  assert.equal(nextSlot([true, true, false, true]), 2)
  assert.equal(nextSlot([true, true]), -1)
  assert.equal(nextSlot([]), -1)
})
test('typedFromGrades: đúng giữ ký tự, sai lấy chữ AI hoặc ?, trống bỏ', () => {
  const s = buildInkSlots('= AB CD +', true)
  const typed = typedFromGrades(s, ['ok', 'bad', 'blank', 'bad'], [undefined, 'X', undefined, 'D'])
  assert.equal(typed, 'AX ?')
})

import { flyTransform } from '../../app/utils/ink/fly'
test('flyTransform: tịnh tiến tâm tới tâm và co theo cạnh nhỏ hơn', () => {
  const r = flyTransform({ left: 0, top: 0, width: 200, height: 200 }, { left: 300, top: 100, width: 40, height: 60 })
  assert.equal(r.scale, 0.2)
  assert.equal(r.dx, 220)
  assert.equal(r.dy, 30)
})
