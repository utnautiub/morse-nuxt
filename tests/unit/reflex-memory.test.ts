import test from 'node:test'
import assert from 'node:assert/strict'
import type { ReflexReview, Session } from '../../app/types'
import { buildReflexMemory, calculateRetrievability, gradeReflexReview, reflexLatencyTargetMs } from '../../app/utils/stats/reflex-memory'
import { buildSession } from '../../app/utils/stats/session'

const DAY = 86_400_000
const review = (overrides: Partial<ReflexReview> = {}): ReflexReview => ({
  character: 'K', correct: true, latencyMs: 300, cpm: 15, at: 1_000,
  ...overrides,
})
const session = (reflexReviews?: ReflexReview[]): Session => ({
  ts: 1_000, mode: 'reflex-fixed', n: reflexReviews?.length ?? 0, acc: 1, per: {}, conf: {},
  correct: reflexReviews?.length ?? 0, wrong: 0, missed: 0, reflexReviews,
})

test('grades reaction latency against the current Morse cadence', () => {
  const target = reflexLatencyTargetMs('K', 15)
  assert.equal(gradeReflexReview(review({ latencyMs: target })), 4)
  assert.equal(gradeReflexReview(review({ latencyMs: target * 1.2 })), 3)
  assert.equal(gradeReflexReview(review({ latencyMs: target * 1.6 })), 2)
  assert.equal(gradeReflexReview(review({ correct: false, latencyMs: 100 })), 1)
})

test('retrievability is 90% at one stability interval and decays thereafter', () => {
  const atStability = calculateRetrievability(4, 1_000, 1_000 + 4 * DAY)
  const after = calculateRetrievability(4, 1_000, 1_000 + 8 * DAY)
  assert.ok(Math.abs(atStability - 0.9) < 1e-10)
  assert.ok(after < atStability)
})

test('rebuilds character memory from review events and ignores legacy sessions without them', () => {
  const memory = buildReflexMemory([
    session(),
    session([review({ at: 1_000 }), review({ at: 2_000, latencyMs: 1_600 })]),
  ], 2_000)
  assert.equal(memory.K?.reviews, 2)
  assert.equal(memory.K?.lastReviewAt, 2_000)
  assert.equal(memory.K?.difficulty, 5)
  assert.equal(memory.K?.retrievability, 1)
})

test('session normalization preserves per-character reflex review events for IndexedDB sync', () => {
  const event = review()
  const saved = buildSession({ mode: 'reflex-fixed', reflexReviews: [event] })
  assert.deepEqual(saved.reflexReviews, [event])
})