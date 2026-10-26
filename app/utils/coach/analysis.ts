import type { CharTable, Session } from '../../types'
import { charTable, confusions } from '../stats/aggregate'
import { MORSE } from '../morse/code'

export interface CoachWeakCharacter {
  character: string
  accuracy: number
  samples: number
  code: string
}
export interface CoachConfusion {
  from: string
  to: string
  count: number
  fromCode: string
  toCode: string
}
export interface CoachSnapshot {
  sessions: number
  attempts: number
  correct: number
  accuracy: number | null
  minutes: number
  avgReactionMs: number | null
  recentSpeed: number | null
  weakCharacters: CoachWeakCharacter[]
  confusions: CoachConfusion[]
  focusCharacters: string[]
}
export type PracticeKind = 'reflex' | 'adaptive' | 'learn'
export interface PracticeStep {
  title: string
  minutes: number
  kind: PracticeKind
  goal: string
  focusCharacters: string[]
}

const MORSE_CHARS = Object.keys(MORSE)
const codeText = (char: string) => (MORSE[char] || '').replace(/\./g, '·').replace(/-/g, '—')

/** Tóm tắt dữ liệu đã có trên thiết bị, không cần gửi dữ liệu lên AI hay mạng. */
export function buildCoachSnapshot(sessions: Session[], table?: CharTable): CoachSnapshot {
  const recent = sessions.filter(s => s.ts >= Date.now() - 45 * 864e5)
  const attempts = recent.reduce((sum, s) => sum + Math.max(0, s.n || 0), 0)
  const correct = recent.reduce((sum, s) => sum + Math.max(0, s.correct || 0), 0)
  const minutes = Math.round(recent.reduce((sum, s) => sum + Math.max(0, s.sec || 0), 0) / 60)
  const timed = recent.filter(s => Number.isFinite(s.avgMs) && (s.avgMs || 0) > 0)
  const avgReactionMs = timed.length
    ? Math.round(timed.reduce((sum, s) => sum + (s.avgMs || 0) * Math.max(1, s.n || 1), 0) / timed.reduce((sum, s) => sum + Math.max(1, s.n || 1), 0))
    : null
  const speeds = recent.filter(s => Number.isFinite(s.cpm) && (s.cpm || 0) > 0)
  const recentSpeed = speeds.length ? Math.round(speeds.reduce((sum, s) => sum + (s.cpm || 0), 0) / speeds.length) : null
  const charData = table || charTable(sessions)
  // Chỉ gọi là ký tự cần ôn khi độ chính xác thực sự dưới 90%.
  // Giữ cả ký tự mới có 1 lượt sai để không bỏ sót điểm yếu, nhưng hiển thị số mẫu
  // để người học biết đây mới là tín hiệu sơ bộ, chưa phải kết luận chắc chắn.
  const weakCharacters = Object.entries(charData)
    .map(([character, item]) => ({ character, accuracy: Math.round(item.acc * 100), samples: item.raw, code: codeText(character) }))
    .filter(item => !!MORSE[item.character] && item.samples >= 1 && item.accuracy < 90)
    .sort((a, b) => a.accuracy - b.accuracy || b.samples - a.samples || a.character.localeCompare(b.character))
    .slice(0, 6)
  const topConfusions = confusions(recent).map(([pair, count]) => {
    const [from, to] = pair.split('→')
    return { from: from || '', to: to || '', count, fromCode: codeText(from || ''), toCode: codeText(to || '') }
  }).filter(x => x.from && x.to).slice(0, 5)
  const primaryWeak = weakCharacters.slice(0, 4).map(x => x.character)
  // Chỉ thêm cặp nhầm nếu lặp lại >= 2 lần hoặc có liên quan trực tiếp đến một ký tự yếu.
  // Một lần nhầm đơn lẻ giữa các ký tự đã vững không đủ để đổi trọng tâm cả kế hoạch.
  const relevantConfusions = topConfusions.filter(x => x.count >= 2 || primaryWeak.includes(x.from) || primaryWeak.includes(x.to))
  const focusCharacters = [...new Set([
    ...primaryWeak,
    ...relevantConfusions.slice(0, 2).flatMap(x => [x.from, x.to]),
  ])].filter(char => MORSE[char]).slice(0, 6)
  return {
    sessions: recent.length, attempts, correct, accuracy: attempts ? Math.round(correct / attempts * 100) : null,
    minutes, avgReactionMs, recentSpeed, weakCharacters, confusions: topConfusions,
    // Chỉ dùng E/T/A/N làm mặc định cho người chưa có dữ liệu; không gán điểm yếu giả.
    focusCharacters: focusCharacters.length ? focusCharacters : attempts === 0 ? ['E', 'T', 'A', 'N'] : [],
  }
}

export function buildLocalPracticePlan(snapshot: CoachSnapshot): PracticeStep[] {
  const focus = snapshot.focusCharacters.slice(0, 4)
  const displayFocus = focus.join(' · ')
  if (snapshot.attempts === 0) {
    return [
      { title: 'Làm quen bốn ký tự', minutes: 2, kind: 'learn', goal: 'Nghe từng tín hiệu, xem mã sau khi trả lời và nhắc lại thành tiếng nếu cần.', focusCharacters: ['E', 'T', 'A', 'N'] },
      { title: 'Phản xạ ở tốc độ khởi đầu', minutes: 3, kind: 'reflex', goal: 'Bắt đầu từ 15 chữ/phút, bật gợi ý mã Morse nếu còn mới.', focusCharacters: ['E', 'T', 'A', 'N'] },
      { title: 'Làm lại lượt sai', minutes: 2, kind: 'adaptive', goal: 'Sau vài lượt đầu, dùng dữ liệu vừa học để chọn các ký tự cần ôn.', focusCharacters: ['E', 'T', 'A', 'N'] },
    ]
  }
  const lessSure = snapshot.accuracy !== null && snapshot.accuracy < 75
  const hasFocus = focus.length > 0
  return [
    { title: hasFocus ? 'Phân biệt ký tự cần ôn' : 'Kiểm tra độ vững', minutes: 3, kind: 'reflex', goal: hasFocus ? `Tập trung vào ${displayFocus}; bật gợi ý ở lượt đầu rồi tắt dần.` : 'Luyện một lượt ký tự trộn để xác nhận độ vững; hiện chưa có đủ bằng chứng để gán ký tự cụ thể là điểm yếu.', focusCharacters: focus },
    { title: 'Luyện thích ứng theo điểm yếu', minutes: 4, kind: 'adaptive', goal: hasFocus ? (lessSure ? 'Giữ tốc độ thấp, ưu tiên độ chính xác trước khi tăng nhịp.' : 'Để hệ thống ưu tiên ký tự thường sai và giảm dần khi đã vững.') : 'Tiếp tục ghi nhận từng lỗi trong bài luyện thích ứng để xác định đúng ký tự cần cải thiện.', focusCharacters: focus },
    { title: 'Kiểm tra lại không gợi ý', minutes: 2, kind: 'reflex', goal: 'Tắt gợi ý chấm-gạch và xác nhận bạn nhận diện được bằng tai.', focusCharacters: focus },
  ]
}

/** Lấy các ký tự đơn được nêu rõ trong câu hỏi, tránh nhặt chữ cái bên trong từ tiếng Việt. */
export function extractQuestionCharacters(question: string, limit = 12): string[] {
  const found = [...question.toUpperCase().matchAll(/(?:^|[^\p{L}\p{N}])([A-Z0-9])(?=$|[^\p{L}\p{N}])/gu)]
    .map(match => match[1]!)
    .filter(character => !!MORSE[character])
  return [...new Set(found)].slice(0, Math.max(0, limit))
}

/** Ngưỡng tham chiếu phản hồi theo tốc độ mục tiêu; luôn có sàn 1,5 giây. */
export function reactionTargetMs(cpm: number): number {
  const validCpm = Number.isFinite(cpm) ? Math.min(250, Math.max(1, cpm)) : 15
  return Math.max(1500, Math.round(60_000 / validCpm))
}

function describePattern(character: string): string {
  const pattern = MORSE[character] || ''
  const dots = [...pattern].filter(mark => mark === '.').length
  const dashes = [...pattern].filter(mark => mark === '-').length
  const parts = [`${dots} chấm`, `${dashes} gạch`].filter((_, index) => index === 0 ? dots > 0 : dashes > 0).join(', ')
  return `${character}: ${parts} (${pattern.length} phần tử)`
}

function comparePair(a: string, b: string): string {
  const ca = MORSE[a]!, cb = MORSE[b]!
  let difference = 'Hãy nghe theo từng phần tử và chú ý thứ tự chấm, gạch.'
  if (ca.startsWith(cb) || cb.startsWith(ca)) {
    const shorter = ca.length < cb.length ? a : b
    const longer = shorter === a ? b : a
    const extra = MORSE[longer]!.length - MORSE[shorter]!.length
    difference = `${shorter} là phần mở đầu của ${longer}; mã ${longer} có thêm ${extra} phần tử ở cuối. Hãy chờ hết tín hiệu trước khi quyết định.`
  } else {
    let first = 0
    while (first < Math.min(ca.length, cb.length) && ca[first] === cb[first]) first++
    difference = `Hai mã giống nhau ở ${first} phần tử đầu${first ? '' : ' không có phần mở đầu giống nhau'}, sau đó khác tại vị trí ${first + 1}. Hãy nghe kỹ vị trí khác nhau đó thay vì cố nhớ âm thanh như một khối.`
  }
  return `${describePattern(a)}\n${describePattern(b)}\n${difference}\nBài tập gợi ý: phát luân phiên ${a} và ${b} ở 15 chữ/phút trong 10 lượt, rồi tắt gợi ý và làm lại.`
}

/** Giải thích ngoại tuyến theo bảng Morse chuẩn; giới hạn ở một cặp để không đưa kết luận sai. */
export function buildOfflineExplanation(question: string, snapshot: CoachSnapshot): string {
  const mentioned = extractQuestionCharacters(question)
  if (mentioned.length > 2) {
    const [a, b] = mentioned
    const pairIntro = a && b && MORSE[a] && MORSE[b]
      ? `So sánh nhanh ${a} và ${b}:\n${comparePair(a, b)}`
      : 'Hãy chọn một cặp ký tự cụ thể để so sánh trước.'
    return `Bạn đang hỏi về nhiều ký tự: ${mentioned.join(', ')}. Giải thích trên thiết bị chỉ so sánh chính xác từng cặp để tránh kết luận thiếu căn cứ.\n\n${pairIntro}\n\nĐể phân tích tất cả ${mentioned.length} ký tự và tìm các kiểu nhầm liên quan, hãy chuyển sang “Hỏi AI” khi có mạng và đã đồng ý chia sẻ bản tóm tắt.`
  }

  const pair = snapshot.confusions[0]
  const a = mentioned[0] || pair?.from || snapshot.weakCharacters[0]?.character
  const b = mentioned[1] || (a === pair?.from ? pair?.to : undefined)
  if (a && b && a !== b && MORSE[a] && MORSE[b]) return comparePair(a, b)

  if (a && MORSE[a]) {
    return `${describePattern(a)}. Hãy nghe trọn tín hiệu, sau đó nhắc lại nhịp chấm/gạch theo đúng thứ tự. Nếu bạn muốn so sánh với một ký tự khác, hãy nêu cặp cụ thể; phần ngoại tuyến sẽ phân tích chính xác từng cặp.`
  }
  if (snapshot.weakCharacters.length) {
    const selected = snapshot.weakCharacters.slice(0, 3)
    const weak = selected.map(x => `${x.character} (${x.accuracy}%, ${x.samples} lượt)`).join(', ')
    const lowSampleNote = selected.some(x => x.samples < 3) ? ' Các ký tự mới có dưới 3 lượt chỉ là dấu hiệu sơ bộ, cần luyện thêm để xác nhận.' : ''
    return `Dữ liệu hiện có cho thấy bạn nên ôn ${weak}. Hãy luyện từng ký tự riêng trước, sau đó trộn chúng với ký tự đã chắc. Tăng tốc chỉ khi độ chính xác ổn định; nếu còn nhầm, giữ nguyên 15 chữ/phút và bật gợi ý mã Morse.${lowSampleNote}`
  }
  return 'Bạn chưa có đủ lịch sử để xác định kiểu nhầm riêng. Hãy chơi 10–20 lượt ở tốc độ 15 chữ/phút. Mỗi lần sai, nghe lại một lần và quan sát mã Morse sau khi trả lời. Khi có dữ liệu, phần phân tích sẽ nêu các ký tự và cặp bạn dễ nhầm.'
}

export function validateAiPlan(value: unknown, allowedFocusCharacters?: string[]): { explanation: string; focusCharacters: string[]; sessions: PracticeStep[] } | null {
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>
  if (!Array.isArray(obj.sessions)) return null
  const requestedFocus = Array.isArray(obj.focusCharacters)
    ? [...new Set(obj.focusCharacters.filter((c): c is string => typeof c === 'string' && MORSE_CHARS.includes(c.toUpperCase())).map(c => c.toUpperCase()))].slice(0, 6)
    : []
  const allowed = allowedFocusCharacters === undefined ? null : new Set(allowedFocusCharacters.filter(c => MORSE_CHARS.includes(c)))
  const focus = requestedFocus.filter(c => !allowed || allowed.has(c)).slice(0, 6)
  // Không chấp nhận kế hoạch chỉ nêu ký tự mà dữ liệu thống kê không cho phép ưu tiên.
  if (allowed && requestedFocus.length > 0 && focus.length === 0) return null
  const sessions: PracticeStep[] = obj.sessions.slice(0, 3).flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const item = entry as Record<string, unknown>
    const kind = item.kind
    if (kind !== 'reflex' && kind !== 'adaptive' && kind !== 'learn') return []
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, 72) : ''
    const goal = typeof item.goal === 'string' ? item.goal.trim().slice(0, 200) : ''
    const minutes = Number(item.minutes)
    if (!title || !goal || !Number.isFinite(minutes)) return []
    return [{ title, goal, minutes: Math.round(Math.max(1, Math.min(10, minutes))), kind, focusCharacters: focus.slice(0, 4) }]
  })
  if (!sessions.length) return null
  return { explanation: typeof obj.explanation === 'string' ? obj.explanation.trim().slice(0, 500) : '', focusCharacters: focus, sessions }
}
