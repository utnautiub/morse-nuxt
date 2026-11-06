import { KEYING_COACH_INSTRUCTIONS, sanitizeKeyingSummary } from '../../../app/utils/keying-coach'

interface IncomingBody { consent?: unknown; summary?: unknown }

function getGeminiText(response: unknown): string {
  if (!response || typeof response !== 'object') return ''
  const candidates = (response as Record<string, unknown>).candidates
  const first = Array.isArray(candidates) ? candidates[0] : null
  const content = first && typeof first === 'object' ? (first as Record<string, unknown>).content : null
  const parts = content && typeof content === 'object' ? (content as Record<string, unknown>).parts : null
  if (!Array.isArray(parts)) return ''
  return parts.flatMap((part) => {
    if (!part || typeof part !== 'object') return []
    const item = part as Record<string, unknown>
    if (item.thought === true) return []
    return typeof item.text === 'string' ? [item.text] : []
  }).join('\n').trim()
}

/** Nhận xét nhịp phát Morse từ bản tóm tắt số liệu (không nhận âm thanh, văn bản hay thời điểm thô). */
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  setResponseHeader(event, 'Vary', 'Origin')

  const config = useRuntimeConfig(event)
  await checkAiRateLimit(event)

  const body = await readBody<IncomingBody>(event)
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 8_000) {
    throw createError({ statusCode: 413, statusMessage: 'Dữ liệu gửi lên quá lớn.' })
  }
  if (body.consent !== true) throw createError({ statusCode: 400, statusMessage: 'Cần xác nhận đồng ý trước khi gửi dữ liệu tóm tắt sang AI.' })
  const summary = sanitizeKeyingSummary(body.summary)
  if (!summary) throw createError({ statusCode: 400, statusMessage: 'Bài phát chưa đủ dữ liệu để nhận xét (cần ít nhất 2 lần nhấn).' })

  const apiKey = String(config.geminiApiKey || '')
  if (!apiKey) throw createError({ statusCode: 503, statusMessage: 'Máy chủ chưa cấu hình Gemini. Các chức năng học ngoại tuyến vẫn hoạt động.', data: { code: 'AI_NOT_CONFIGURED' } })
  const model = String(config.geminiModel || 'gemini-3.5-flash-lite').trim()
  if (!/^[a-zA-Z0-9._-]{3,100}$/.test(model)) throw createError({ statusCode: 500, statusMessage: 'Tên model Gemini trong cấu hình không hợp lệ.' })

  const reservation = await reserveDemoUsage(event, 'keying')
  let response: unknown
  try {
    response = await $fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: {
        systemInstruction: { parts: [{ text: KEYING_COACH_INSTRUCTIONS }] },
        contents: [{ role: 'user', parts: [{ text: JSON.stringify({ task: 'keying', summary }) }] }],
        generationConfig: { maxOutputTokens: 320, thinkingConfig: { thinkingLevel: 'MINIMAL' } },
      },
      timeout: 20_000,
    })
  } catch (error) {
    await releaseDemoUsage(reservation)
    const upstream = error && typeof error === 'object'
      ? Number(('statusCode' in error ? (error as { statusCode?: number }).statusCode : undefined) ?? ('status' in error ? (error as { status?: number }).status : undefined) ?? 0)
      : 0
    if (upstream === 429) throw createError({ statusCode: 429, statusMessage: 'Gemini đang giới hạn yêu cầu. Hãy đợi một chút rồi thử lại.' })
    console.error('[morse-ai] Gemini keying request failed', { status: upstream || 'network', model })
    throw createError({ statusCode: upstream === 408 || upstream === 504 ? 503 : 502, statusMessage: 'Chưa kết nối được Gemini. Lời khuyên ngoại tuyến vẫn dùng được.' })
  }

  const text = getGeminiText(response)
  if (!text) {
    await releaseDemoUsage(reservation)
    throw createError({ statusCode: 502, statusMessage: 'Gemini không trả về nội dung hợp lệ. Hãy thử lại hoặc dùng lời khuyên ngoại tuyến.' })
  }
  await commitDemoUsage(reservation)
  return { text: text.slice(0, 1800), model }
})
