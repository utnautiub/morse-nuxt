import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const scores = [38, 42, 45, 40, 47, 50, 46, 53, 55, 49]
const missedCounts = [2, 2, 1, 3, 2, 1, 2, 1, 0, 2]
const durations = [540, 510, 480, 555, 450, 420, 495, 390, 375, 465]
const responseTimes = [720, 680, 640, 760, 610, 570, 690, 520, 490, 630]
const speeds = [15, 15, 15, 18, 15, 18, 18, 18, 20, 18]
const modes = [
  'exam-basic', 'exam-basic', 'exam-basic', 'exam-advanced', 'exam-basic',
  'exam-basic', 'exam-advanced', 'exam-basic', 'exam-advanced', 'exam-basic',
]
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const digits = '0123456789'
const alternatives = {
  A: 'R', B: 'D', C: 'S', D: 'B', E: 'T', F: 'L', G: 'Q', H: '5', I: 'E',
  J: 'W', K: 'C', L: 'F', M: 'N', N: 'M', O: '0', P: 'R', Q: 'G', R: 'K',
  S: 'H', T: 'A', U: 'V', V: 'U', W: 'J', X: 'Y', Y: 'X', Z: '7',
  0: 'O', 1: '7', 2: '3', 3: '2', 4: '9', 5: 'H', 6: '5', 7: '1', 8: '0', 9: '4',
}

const records = scores.map((correct, index) => {
  const ts = Date.parse(`2026-11-${String(index + 2).padStart(2, '0')}T18:30:00.000Z`)
  const characters = [
    ...Array.from({ length: 10 }, (_, offset) => alphabet[(index * 2 + offset) % alphabet.length]),
    ...digits,
  ]
  const per = Object.fromEntries(characters.map(character => [character, [3, 0]]))
  let correctRemaining = correct
  for (let step = 0; correctRemaining > 0; step++) {
    const character = characters[(index * 3 + step) % characters.length]
    if (per[character][1] < per[character][0]) {
      per[character][1]++
      correctRemaining--
    }
  }

  let missedRemaining = missedCounts[index]
  const conf = {}
  for (const character of characters) {
    const errors = per[character][0] - per[character][1]
    const missed = Math.min(errors, missedRemaining)
    missedRemaining -= missed
    const wrong = errors - missed
    if (wrong) conf[character] = { [alternatives[character] || 'E']: wrong }
  }

  const missed = missedCounts[index]
  return {
    id: `demo-exam-${ts}`,
    type: 'session',
    data: {
      conf,
      per,
      wrong: 60 - correct - missed,
      missed,
      correct,
      sec: durations[index],
      mode: modes[index],
      cpm: speeds[index],
      groups: 60,
      profile: 'clean',
      avgMs: responseTimes[index],
      kind: 'letters+digits',
      name: 'Synthetic exam data',
      extra: 0,
      n: 60,
      acc: correct / 60,
      ts,
    },
    updatedAt: ts,
    deleted: false,
  }
})

const backup = {
  app: 'morse-trainer',
  version: 1,
  exportedAt: '2026-11-12T00:00:00.000Z',
  note: 'SYNTHETIC DEMO DATA - not real exam results.',
  records,
}
const outputPath = fileURLToPath(new URL('../docs/demo-exam-data.json', import.meta.url))
await writeFile(outputPath, `${JSON.stringify(backup, null, 2)}\n`)
console.log(`Wrote ${records.length} synthetic exam sessions to ${outputPath}`)