import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { checkAiRateLimit } from '../../utils/ai-usage'

const VALID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?/=+()@'
const instructions = `Bạn là huấn luyện viên cá nhân cho ứng dụng học mã Morse, trả lời bằng tiếng Việt tự nhiên, thực tế và ngắn gọn. Với tác vụ giải thích, trả lời tối đa khoảng 90 từ, thường 3–5 câu; kết luận trước, không chào hỏi, không dùng Markdown và không nêu quá 3 ý. Chỉ dựa trên dữ liệu tổng hợp được cung cấp. Không tự sửa bảng mã Morse chuẩn, không tự chấm câu trả lời và không phỏng đoán dữ liệu chưa có. Khi mô tả mã, ưu tiên nói số chấm/gạch và vị trí khác nhau thay vì chèn chuỗi chấm-gạch thô; giao diện sẽ hiển thị mã bằng ký hiệu trực quan. Không yêu cầu thông tin nhận dạng cá nhân. Nếu số mẫu ít, phải nói rõ đó mới là nhận xét sơ bộ. Nếu có assessment, hãy đánh giá chính xác kết quả sau luyện: nêu số đúng, tỷ lệ, thời gian phản hồi và lượt hết giờ; chỉ coi là đạt sơ bộ nếu có ít nhất 10 lượt, độ chính xác từ 90% trở lên và không hết giờ, đồng thời khuyến nghị kiểm tra lại sau nghỉ để xác nhận độ bền. Đề xuất tối đa 2 việc tiếp theo, ưu tiên các ký tự trong assessment. Với tác vụ plan, chỉ trả về JSON hợp lệ, không markdown, theo đúng dạng: {"focusCharacters":["E"],"sessions":[{"title":"...","minutes":3,"kind":"reflex","goal":"..."}],"explanation":"..."}. sessions tối đa 3 mục; kind chỉ nhận reflex, adaptive, learn; minutes là số từ 1 đến 10; ký tự phải thuộc danh sách hợp lệ được cung cấp. QUAN TRỌNG KHI LẬP KẾ HOẠCH: weakCharacters chỉ chứa ký tự đã ghi nhận dưới 90%, được sắp theo độ chính xác tăng dần; hãy ưu tiên những ký tự này theo thứ tự, không được chọn ký tự đạt từ 90% trở lên làm điểm yếu. focusCharacters phải là tập con của snapshot.focusCharacters; không tự thêm ký tự ngoài danh sách này. Nếu samples nhỏ, ghi rõ đó mới là tín hiệu sơ bộ. Nếu không có ký tự yếu, trả focusCharacters là [] và lên kế hoạch kiểm tra trộn, không bịa ra điểm yếu. Nếu snapshot có effect (so sánh trước/sau trên ký tự yếu, đã trừ tiến bộ chung): verdict improved → giữ hướng luyện hiện tại và tăng độ khó từ từ; no_change hoặc declined → đổi cách luyện (chia nhỏ ký tự, giảm tốc độ, xen ôn lại), không lặp lại y nguyên; unclear → nói rõ chưa đủ dữ liệu. Luôn nói đây là số liệu quan sát của một người, không phải kết luận khoa học.`

type Task = 'explain' | 'plan'
interface SafeAssessment { characters: string[]; attempts: number; correct: number; accuracy: number; avgMs: number; timeouts: number; mistakes: { target: string; answer: string }[] }
interface IncomingBody {
  task?: unknown
  question?: unknown
  snapshot?: unknown
  assessment?: unknown
  consent?: unknown
}
interface SafeCharacter { character: string; accuracy: number; samples: number; code: string }
interface SafeConfusion { from: string; to: string; count: number; fromCode: string; toCode: string }
interface SafeSnapshot {
  sessions: number; attempts: number; accuracy: number | null; minutes: number
  avgReactionMs: number | null; recentSpeed: number | null
  weakCharacters: SafeCharacter[]; confusions: SafeConfusion[]; focusCharacters: string[]
  effect?: SafeEffect
}
interface SafeEffect {
  verdict: 'improved' | 'declined' | 'no_change' | 'unclear'; weakDeltaPp: number; netEffectPp: number; hasControl: boolean
  speedBefore: number | null; speedAfter: number | null; weakCharacters: { character: string; beforePct: number; afterPct: number | null }[]
}
const signed = (value: unknown, limit: number): number => { const n = Number(value); return Number.isFinite(n) ? Math.max(-limit, Math.min(limit, Math.round(n))) : 0 }
/** Tóm tắt hiệu quả luyện tập (trước/sau) đã lọc: chỉ số và ký tự hợp lệ, không có văn bản tự do. */
function sanitizeEffect(value: unknown): SafeEffect | undefined {
  if (!value || typeof value !== 'object') return undefined
  const o = value as Record<string, unknown>
  const verdict = ['improved', 'declined', 'no_change', 'unclear'].includes(String(o.verdict)) ? String(o.verdict) as SafeEffect['verdict'] : 'unclear'
  const weakCharacters = Array.isArray(o.weakCharacters) ? o.weakCharacters.slice(0, 6).flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const c = item as Record<string, unknown>
    const character = typeof c.character === 'string' ? c.character.toUpperCase().slice(0, 1) : ''
    if (!character || !VALID_CHARS.includes(character)) return []
    return [{ character, beforePct: safeNumber(c.beforePct, 100) ?? 0, afterPct: safeNumber(c.afterPct, 100, true) }]
  }) : []
  return { verdict, weakDeltaPp: signed(o.weakDeltaPp, 100), netEffectPp: signed(o.netEffectPp, 100), hasControl: o.hasControl === true, speedBefore: safeNumber(o.speedBefore, 250, true), speedAfter: safeNumber(o.speedAfter, 250, true), weakCharacters }
}

function safeNumber(value: unknown, max: number, nullable = false): number | null {
  if (nullable && (value === null || value === undefined)) return null
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : (nullable ? null : 0)
}
function sanitizeSnapshot(value: unknown): SafeSnapshot {
  const o = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const weakCharacters = Array.isArray(o.weakCharacters) ? o.weakCharacters.slice(0, 6).flatMap((item): SafeCharacter[] => {
    if (!item || typeof item !== 'object') return []
    const c = item as Record<string, unknown>
    const character = typeof c.character === 'string' ? c.character.toUpperCase().slice(0, 1) : ''
    if (!character || !VALID_CHARS.includes(character)) return []
    const accuracy = safeNumber(c.accuracy, 100) ?? 0
    const samples = safeNumber(c.samples, 10_000) ?? 0
    if (accuracy >= 90 || samples < 1) return []
    return [{ character, accuracy, samples, code: typeof c.code === 'string' ? c.code.replace(/[^·—.\-]/g, '').slice(0, 12) : '' }]
  }) : []
  const confusions = Array.isArray(o.confusions) ? o.confusions.slice(0, 5).flatMap((item): SafeConfusion[] => {
    if (!item || typeof item !== 'object') return []
    const c = item as Record<string, unknown>
    const from = typeof c.from === 'string' ? c.from.toUpperCase().slice(0, 1) : ''
    const to = typeof c.to === 'string' ? c.to.toUpperCase().slice(0, 1) : ''
    if (!from || !to || !VALID_CHARS.includes(from) || !VALID_CHARS.includes(to)) return []
    return [{ from, to, count: safeNumber(c.count, 10_000) || 0, fromCode: typeof c.fromCode === 'string' ? c.fromCode.replace(/[^·—.\-]/g, '').slice(0, 12) : '', toCode: typeof c.toCode === 'string' ? c.toCode.replace(/[^·—.\-]/g, '').slice(0, 12) : '' }]
  }) : []
  const rawFocus = Array.isArray(o.focusCharacters)
    ? [...new Set(o.focusCharacters.slice(0, 8).flatMap((value): string[] => {
      if (typeof value !== 'string') return []
      const character = value.toUpperCase().slice(0, 1)
      return character && VALID_CHARS.includes(character) ? [character] : []
    }))]
    : []
  const allowedFocus = new Set([
    ...weakCharacters.map(item => item.character),
    ...confusions.filter(item => item.count >= 2 || weakCharacters.some(weak => weak.character === item.from || weak.character === item.to)).flatMap(item => [item.from, item.to]),
  ])
  const focusCharacters = rawFocus.filter(character => allowedFocus.has(character)).slice(0, 6)
  return {
    sessions: safeNumber(o.sessions, 100_000) || 0,
    attempts: safeNumber(o.attempts, 1_000_000) || 0,
    accuracy: safeNumber(o.accuracy, 100, true),
    minutes: safeNumber(o.minutes, 1_000_000) || 0,
    avgReactionMs: safeNumber(o.avgReactionMs, 60_000, true),
    recentSpeed: safeNumber(o.recentSpeed, 250, true),
    weakCharacters,
    confusions,
    focusCharacters,
    ...(o.effect ? { effect: sanitizeEffect(o.effect) } : {}),
  }
}


function sanitizeAssessment(value: unknown): SafeAssessment | null {
  if (!value || typeof value !== 'object') return null
  const o = value as Record<string, unknown>
  const characters = Array.isArray(o.characters)
    ? [...new Set(o.characters.slice(0, 6).flatMap((value): string[] => {
      if (typeof value !== 'string') return []
      const character = value.toUpperCase().slice(0, 1)
      return character && VALID_CHARS.includes(character) ? [character] : []
    }))]
    : []
  const attempts = Math.round(safeNumber(o.attempts, 30) || 0)
  if (!characters.length || attempts < 1) return null
  const mistakes = Array.isArray(o.mistakes) ? o.mistakes.slice(0, 8).flatMap((item): { target: string; answer: string }[] => {
    if (!item || typeof item !== 'object') return []
    const row = item as Record<string, unknown>
    const target = typeof row.target === 'string' ? row.target.toUpperCase().slice(0, 1) : ''
    const rawAnswer = typeof row.answer === 'string' ? row.answer.trim() : ''
    const answer = rawAnswer.toLowerCase() === 'timeout' ? '' : rawAnswer.toUpperCase().slice(0, 1)
    if (!target || !VALID_CHARS.includes(target) || (answer && answer !== '×' && !VALID_CHARS.includes(answer))) return []
    return [{ target, answer: answer === '×' ? '' : answer }]
  }) : []
  return {
    characters,
    attempts,
    correct: Math.round(safeNumber(o.correct, attempts) || 0),
    accuracy: Math.round(safeNumber(o.accuracy, 100) || 0),
    avgMs: Math.round(safeNumber(o.avgMs, 60_000) || 0),
    timeouts: Math.round(safeNumber(o.timeouts, attempts) || 0),
    mistakes,
  }
}

function getGeminiText(response: unknown): string {
  if (!response || typeof response !== 'object') return ''
  const data = response as Record<string, unknown>
  const candidates = Array.isArray(data.candidates) ? data.candidates : []
  const first = candidates[0]
  if (!first || typeof first !== 'object') return ''
  const content = (first as Record<string, unknown>).content
  if (!content || typeof content !== 'object') return ''
  const parts = (content as Record<string, unknown>).parts
  if (!Array.isArray(parts)) return ''
  return parts.flatMap((part) => {
    if (!part || typeof part !== 'object') return []
    const item = part as Record<string, unknown>
    // Gemini có thể đánh dấu part suy luận; chỉ trả phần văn bản hiển thị cho người dùng.
    if (item.thought === true) return []
    const text = item.text
    return typeof text === 'string' ? [text] : []
  }).join('\n').trim()
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  setResponseHeader(event, 'Vary', 'Origin')

  const config = useRuntimeConfig(event)
  await checkAiRateLimit(event)

  const body = await readBody<IncomingBody>(event)
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 16_000) {
    throw createError({ statusCode: 413, statusMessage: 'Dữ liệu gửi lên quá lớn.' })
  }
  if (body.consent !== true) throw createError({ statusCode: 400, statusMessage: 'Cần xác nhận đồng ý trước khi gửi dữ liệu tóm tắt sang AI.' })
  if (body.task !== 'explain' && body.task !== 'plan') throw createError({ statusCode: 400, statusMessage: 'Tác vụ AI không hợp lệ.' })
  const task = body.task as Task
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 600) : ''
  if (task === 'explain' && !question) throw createError({ statusCode: 400, statusMessage: 'Hãy nhập câu hỏi trước.' })

  const snapshot = sanitizeSnapshot(body.snapshot)
  const assessment = task === 'explain' ? sanitizeAssessment(body.assessment) : null
  const apiKey = String(config.geminiApiKey || '')
  if (!apiKey) throw createError({ statusCode: 503, statusMessage: 'Máy chủ chưa cấu hình Gemini. Các chức năng học ngoại tuyến vẫn hoạt động.', data: { code: 'AI_NOT_CONFIGURED' } })

  const model = String(config.geminiModel || 'gemini-3.5-flash-lite').trim()
  // Chỉ cho phép ID model có dạng an toàn, không để đầu vào người dùng định tuyến sang endpoint khác.
  if (!/^[a-zA-Z0-9._-]{3,100}$/.test(model)) throw createError({ statusCode: 500, statusMessage: 'Tên model Gemini trong cấu hình không hợp lệ.' })

  const taskData = task === 'explain'
    ? { task, question, snapshot, ...(assessment ? { assessment } : {}) }
    : { task, snapshot, allowedCharacters: VALID_CHARS.split(''), allowedKinds: ['reflex', 'adaptive', 'learn'], requirements: 'Đề xuất 2–3 bài ngắn, thực hiện được ngay bằng các đường dẫn trong app: reflex=/reflex, adaptive=/train/adaptive, learn=/learn.' }

  let response: unknown
  try {
    response = await $fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: {
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [{ role: 'user', parts: [{ text: JSON.stringify(taskData) }] }],
        generationConfig: {
          maxOutputTokens: task === 'plan' ? 480 : 256,
          thinkingConfig: { thinkingLevel: 'MINIMAL' },
          ...(task === 'plan' ? { responseMimeType: 'application/json' } : {}),
        },
      },
      timeout: 20_000,
    })
  } catch (error) {
    const upstream = error && typeof error === 'object'
      ? Number(('statusCode' in error ? (error as { statusCode?: number }).statusCode : undefined) ?? ('status' in error ? (error as { status?: number }).status : undefined) ?? 0)
      : 0
    if (upstream === 429) throw createError({ statusCode: 429, statusMessage: 'Gemini đang giới hạn yêu cầu. Hãy đợi một chút rồi thử lại.' })
    // Không trả về thông báo thô từ nhà cung cấp vì có thể chứa chi tiết nội bộ.
    console.error('[morse-ai] Gemini request failed', { status: upstream || 'network', model })
    throw createError({ statusCode: upstream === 408 || upstream === 504 ? 503 : 502, statusMessage: 'Chưa kết nối được Gemini. Bạn vẫn có thể dùng phần học và giải thích ngoại tuyến.' })
  }

  const text = getGeminiText(response)
  if (!text) {
    throw createError({ statusCode: 502, statusMessage: 'Gemini không trả về nội dung hợp lệ. Hãy thử lại hoặc dùng gợi ý ngoại tuyến.' })
  }
  // Bảo vệ thêm ở lớp ứng dụng; giới hạn token vẫn là giới hạn chính tại API.
  return { text: text.slice(0, task === 'plan' ? 6000 : 1800), model }
})
