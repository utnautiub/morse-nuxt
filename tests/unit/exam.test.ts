import test from 'node:test'
import assert from 'node:assert/strict'
import { makeExamSequence, scoreExamResponses } from '../../app/utils/stats/exam'

test('đề thi tạo đúng số lượng và chỉ lấy ký tự trong bộ đã chọn', () => {
  assert.deepEqual(makeExamSequence(['A', 'B'], 4, () => 0), ['A', 'A', 'A', 'A'])
  assert.deepEqual(makeExamSequence(['A', 'B'], 3, () => 0.99), ['B', 'B', 'B'])
  assert.deepEqual(makeExamSequence([], 5), [])
  assert.deepEqual(makeExamSequence(['1'], 0), [])
})

test('chấm bài thi theo từng ô, cộng dồn lỗi nhầm và bỏ trống', () => {
  const score = scoreExamResponses([
    { target: 'A', answer: 'A' },
    { target: 'A', answer: 'N' },
    { target: 'B', answer: '' },
    { target: '2', answer: '2' },
  ])
  assert.equal(score.n, 4)
  assert.equal(score.correct, 2)
  assert.equal(score.wrong, 1)
  assert.equal(score.missed, 1)
  assert.equal(score.acc, 0.5)
  assert.deepEqual(score.per.A, [2, 1])
  assert.equal(score.conf.A?.N, 1)
})
