import test from 'node:test'
import assert from 'node:assert/strict'
import type { Session } from '../../app/types'
import { buildCoachSnapshot, buildLocalPracticePlan, buildOfflineExplanation, extractQuestionCharacters, reactionTargetMs, validateAiPlan } from '../../app/utils/coach/analysis'

const now = Date.now()
const makeSession = (extra: Partial<Session> = {}): Session => ({
  ts: now, mode: 'reflex', cpm: 15, sec: 180, n: 10, acc: 0.7,
  per: { E: [4, 4], T: [3, 1], A: [3, 2] }, conf: { T: { A: 2 } },
  correct: 7, wrong: 3, missed: 0, avgMs: 850, ...extra,
})

test('huấn luyện viên tóm tắt thống kê và tìm ký tự yếu mà không yêu cầu mạng', () => {
  const snapshot = buildCoachSnapshot([makeSession()])
  assert.equal(snapshot.sessions, 1)
  assert.equal(snapshot.attempts, 10)
  assert.equal(snapshot.correct, 7)
  assert.equal(snapshot.accuracy, 70)
  assert.equal(snapshot.avgReactionMs, 850)
  assert.equal(snapshot.recentSpeed, 15)
  assert.ok(snapshot.weakCharacters.some(item => item.character === 'T'))
  assert.ok(snapshot.confusions.some(item => item.from === 'T' && item.to === 'A'))
})


test('kế hoạch chỉ ưu tiên ký tự dưới 90%, kể cả ký tự 0% mới có một lượt', () => {
  const session = makeSession({
    per: { K: [1, 0], W: [1, 0], Y: [1, 0], G: [15, 8], V: [8, 8], H: [8, 8], C: [8, 8] },
    conf: { K: { D: 1 } },
  })
  const snapshot = buildCoachSnapshot([session])
  assert.deepEqual(snapshot.weakCharacters.map(item => item.character), ['K', 'W', 'Y', 'G'])
  assert.deepEqual(snapshot.focusCharacters.slice(0, 4), ['K', 'W', 'Y', 'G'])
  assert.ok(!snapshot.focusCharacters.slice(0, 4).some(character => ['V', 'H', 'C'].includes(character)))
  assert.deepEqual(buildLocalPracticePlan(snapshot)[0]!.focusCharacters, ['K', 'W', 'Y', 'G'])
  assert.equal(snapshot.weakCharacters.find(item => item.character === 'K')?.samples, 1)
})

test('kiểm tra kế hoạch AI loại các ký tự mạnh khỏi danh sách tập trung', () => {
  const allowed = ['K', 'W', 'Y', 'G', 'D']
  const plan = validateAiPlan({
    focusCharacters: ['V', 'G', 'K'],
    explanation: 'Ưu tiên các ký tự chưa vững.',
    sessions: [{ title: 'Ôn điểm yếu', minutes: 3, kind: 'reflex', goal: 'Nghe và chọn đúng.' }],
  }, allowed)
  assert.ok(plan)
  assert.deepEqual(plan.focusCharacters, ['G', 'K'])
  assert.deepEqual(plan.sessions[0]!.focusCharacters, ['G', 'K'])
  assert.equal(validateAiPlan({
    focusCharacters: ['V', 'H', 'C'],
    sessions: [{ title: 'Sai trọng tâm', minutes: 3, kind: 'reflex', goal: 'Nghe và chọn.' }],
  }, allowed), null)
})

test('kế hoạch cục bộ luôn có bài cho người mới và dùng tốc độ khởi đầu 15 chữ/phút', () => {
  const snapshot = buildCoachSnapshot([])
  const plan = buildLocalPracticePlan(snapshot)
  assert.equal(plan.length, 3)
  assert.ok(plan.some(item => item.kind === 'reflex' && item.goal.includes('15 chữ/phút')))
  assert.ok(plan.every(item => item.minutes >= 1 && item.minutes <= 10))
})

test('giải thích ngoại tuyến trả lời được khi không đủ dữ liệu', () => {
  const text = buildOfflineExplanation('Tôi hay nhầm S với H', buildCoachSnapshot([]))
  assert.match(text, /S:/)
  assert.match(text, /H:/)
  assert.match(text, /chữ\/phút/)
})

test('kiểm tra kế hoạch AI và loại bỏ dữ liệu ngoài schema', () => {
  const good = validateAiPlan({
    focusCharacters: ['e', 'T', 'DROP TABLE'],
    explanation: 'Ôn các ký tự hay nhầm.',
    sessions: [
      { title: 'Phản xạ ngắn', minutes: 3, kind: 'reflex', goal: 'Nghe và chọn ký tự.' },
      { title: 'Không hợp lệ', minutes: 50, kind: 'script', goal: 'Bị loại.' },
    ],
  })
  assert.ok(good)
  assert.deepEqual(good.focusCharacters, ['E', 'T'])
  assert.equal(good.sessions.length, 1)
  assert.equal(good.sessions[0]!.minutes, 3)
  assert.equal(validateAiPlan({ sessions: [{ title: '', minutes: 2, kind: 'learn', goal: 'x' }] }), null)
})


test('nhiều hơn hai ký tự được nhận diện rõ và hướng sang phân tích AI thay vì đoán một cặp là toàn bộ', () => {
  assert.deepEqual(extractQuestionCharacters('H I E D hay bị nhầm'), ['H', 'I', 'E', 'D'])
  const text = buildOfflineExplanation('H I E D hay bị nhầm', buildCoachSnapshot([]))
  assert.match(text, /H, I, E, D/)
  assert.match(text, /chỉ so sánh chính xác từng cặp/)
  assert.match(text, /Hỏi AI/)
})

test('ngưỡng phản hồi co theo tốc độ và luôn giữ sàn tối thiểu 1500 ms', () => {
  assert.equal(reactionTargetMs(15), 4000)
  assert.equal(reactionTargetMs(30), 2000)
  assert.equal(reactionTargetMs(250), 1500)
  assert.equal(reactionTargetMs(Number.NaN), 4000)
})
