import type { ReflexReview, Session } from '../../types'
import { characterCadenceSeconds } from '../morse/reflex-timing'

const DAY_MS = 86_400_000
const MIN_STABILITY_DAYS = 0.08
const MAX_STABILITY_DAYS = 3650

export type ReflexGrade = 1 | 2 | 3 | 4

export interface ReflexMemoryState {
  character: string
  stability: number
  difficulty: number
  lastReviewAt: number
  avgLatencyMs: number
  optimalWpm: number
  reviews: number
  retrievability: number
}

export function reflexLatencyTargetMs(character: string, cpm: number): number {
  return characterCadenceSeconds(character, cpm) * 1000
}

export function gradeReflexReview(review: ReflexReview): ReflexGrade {
  if (!review.correct || !Number.isFinite(review.latencyMs) || review.latencyMs < 0) return 1
  const targetMs = reflexLatencyTargetMs(review.character, review.cpm)
  if (review.latencyMs <= targetMs) return 4
  if (review.latencyMs <= targetMs * 1.5) return 3
  return 2
}

export function calculateRetrievability(stabilityDays: number, lastReviewAt: number, now = Date.now()): number {
  if (!(stabilityDays > 0) || !(lastReviewAt > 0)) return 0
  const elapsedDays = Math.max(0, now - lastReviewAt) / DAY_MS
  return Math.pow(1 + (19 / 81) * (elapsedDays / stabilityDays), -0.5)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function updateReflexMemoryState(previous: ReflexMemoryState | undefined, review: ReflexReview): ReflexMemoryState {
  const grade = gradeReflexReview(review)
  const difficulty = previous?.difficulty ?? 5
  let stability: number

  if (!previous) {
    stability = [0, 0.12, 0.45, 1, 2][grade]!
  } else {
    const multiplier = grade === 1
      ? 0.35
      : grade === 2
        ? 1.15 - (difficulty - 5) * 0.02
        : grade === 3
          ? 1.7 + (10 - difficulty) * 0.04
          : 2.1 + (10 - difficulty) * 0.06
    stability = clamp(previous.stability * multiplier, MIN_STABILITY_DAYS, MAX_STABILITY_DAYS)
  }

  const nextDifficulty = clamp(difficulty + 0.7 * (3 - grade), 1, 10)
  const reviewAt = Number.isFinite(review.at) && review.at > 0 ? review.at : Date.now()
  const latency = Number.isFinite(review.latencyMs) ? Math.max(0, review.latencyMs) : 0
  const avgLatencyMs = previous ? previous.avgLatencyMs * 0.7 + latency * 0.3 : latency
  const optimalWpm = grade === 4
    ? Math.max(previous?.optimalWpm ?? 0, review.cpm)
    : previous?.optimalWpm ?? 0

  return {
    character: review.character,
    stability,
    difficulty: nextDifficulty,
    lastReviewAt: reviewAt,
    avgLatencyMs,
    optimalWpm,
    reviews: (previous?.reviews ?? 0) + 1,
    retrievability: 1,
  }
}

/** Rebuild per-character memory from synced session events; legacy sessions remain valid. */
export function buildReflexMemory(sessions: Session[], now = Date.now()): Record<string, ReflexMemoryState> {
  const reviews = sessions.flatMap(session => session.reflexReviews ?? [])
    .filter(review => review && /^[A-Z0-9]$/.test(review.character) && Number.isFinite(review.cpm) && review.cpm > 0)
    .sort((a, b) => a.at - b.at)

  const memory: Record<string, ReflexMemoryState> = {}
  for (const review of reviews) {
    memory[review.character] = updateReflexMemoryState(memory[review.character], review)
  }
  for (const state of Object.values(memory)) {
    state.retrievability = calculateRetrievability(state.stability, state.lastReviewAt, now)
  }
  return memory
}