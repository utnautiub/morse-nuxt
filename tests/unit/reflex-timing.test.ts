import test from 'node:test'
import assert from 'node:assert/strict'
import { characterCadenceSeconds } from '../../app/utils/morse/reflex-timing'

test('15 chữ/phút: khoảng nghỉ giữa hai ký tự là 3 đơn vị', () => {
  assert.equal(Math.round(characterCadenceSeconds('E', 15) * 1000), 990)
  assert.equal(Math.round(characterCadenceSeconds('Y', 15) * 1000), 990)
})

test('khoảng nghỉ không phụ thuộc độ dài ký tự', () => {
  assert.equal(characterCadenceSeconds('A', 15), characterCadenceSeconds('M', 15))
})

test('tăng tốc độ làm giảm khoảng nghỉ giữa hai ký tự', () => {
  assert.ok(characterCadenceSeconds('A', 30) < characterCadenceSeconds('A', 15))
})
