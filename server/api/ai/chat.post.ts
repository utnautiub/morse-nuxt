import { Readable } from 'node:stream'
import { createError, defineEventHandler, readBody, sendStream, setResponseHeader } from 'h3'
import type { H3Event } from 'h3'
import { isOutsideMorseScope } from '../../../app/utils/morse/chat-scope'
import { checkAiRateLimit, commitDemoUsage, releaseDemoUsage, reserveDemoUsage } from '../../utils/ai-usage'

interface ChatContent {
  role: 'user' | 'model'
  parts: Array<{ text: string }>
}

const SYSTEM_PROMPT = `Bạn là trợ lý dạy mã Morse theo từng bước. Phạm vi: bảng mã, nghe/phát tín hiệu, thao tác manip/keyer, tư thế luyện, nhịp chấm-gạch, thiết bị và phương pháp luyện. Trả lời tiếng Việt ngắn gọn, ưu tiên bài tập thực hành. Quan trọng: giữ ngữ cảnh của các lượt gần nhất; “rồi”, “ok”, “bắt đầu đi”, “tiếp tục”, “có” là câu trả lời theo ngữ cảnh nếu bạn vừa hỏi xác nhận hoặc đề nghị bài tập. Hãy thực hiện đúng điều vừa đề nghị, không từ chối máy móc, không chào lại và không lặp phần giới thiệu. Nếu người học muốn học Morse, bắt đầu từ E và T rồi đưa từng bài nhỏ. Với câu ngoài phạm vi Morse, từ chối gọn một câu. Không giả vờ nghe/quan sát dữ liệu chưa được cung cấp; ứng dụng chấm bài bằng bảng mã chuẩn. Không yêu cầu thông tin cá nhân.`

function sanitizeContents(value: unknown): ChatContent[] {
  if (!Array.isArray(value)) return []
  const output: ChatContent[] = []
  let totalChars = 0
  for (const item of value.slice(-12)) {
    if (!item || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    if (row.role !== 'user' && row.role !== 'model') continue
    if (!Array.isArray(row.parts)) continue
    const text = row.parts.slice(0, 1).flatMap((part) => {
      if (!part || typeof part !== 'object') return []
      const candidate = (part as Record<string, unknown>).text
      return typeof candidate === 'string' ? [candidate.trim().slice(0, 1800)] : []
    })[0]
    if (!text) continue
    const safeText = text.slice(0, Math.max(0, 12_000 - totalChars))
    if (!safeText) break
    totalChars += safeText.length
    const previous = output[output.length - 1]
    if (previous?.role === row.role) previous.parts[0]!.text += `\n${safeText}`
    else output.push({ role: row.role, parts: [{ text: safeText }] })
    if (totalChars >= 12_000) break
  }
  while (output[0]?.role === 'model') output.shift()
  return output
}

function friendlyUpstreamError(status: number) {
  if (status === 429) return { statusCode: 429, statusMessage: 'Lượt demo đang bị giới hạn bởi Google. Thử lại sau hoặc dùng API key cá nhân.' }
  if (status === 401 || status === 403) return { statusCode: 503, statusMessage: 'API key demo trên máy chủ chưa hợp lệ hoặc đã hết quota.' }
  if (status === 404) return { statusCode: 503, statusMessage: 'Model demo chưa khả dụng. Quản trị viên cần kiểm tra cấu hình model.' }
  return { statusCode: 502, statusMessage: 'Chưa kết nối được AI demo. Bài luyện Morse vẫn hoạt động offline.' }
}

export default defineEventHandler(async (event: H3Event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  setResponseHeader(event, 'X-Accel-Buffering', 'no')
  setResponseHeader(event, 'Vary', 'Origin')

  await checkAiRateLimit(event)
  const body = await readBody<{ contents?: unknown }>(event)
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 24_000) {
    throw createError({ statusCode: 413, statusMessage: 'Nội dung trò chuyện quá lớn.' })
  }
  const contents = sanitizeContents(body.contents)
  if (!contents.length || !contents.some(message => message.role === 'user')) {
    throw createError({ statusCode: 400, statusMessage: 'Hãy nhập tin nhắn trước khi gửi.' })
  }
  const latestIndex = [...contents].map(message => message.role).lastIndexOf('user')
  const latestQuestion = latestIndex >= 0 ? contents[latestIndex]?.parts[0]?.text ?? '' : ''
  const priorContext = contents.slice(0, Math.max(0, latestIndex)).map(message => message.parts[0]?.text ?? '').join('\n')
  if (isOutsideMorseScope(latestQuestion, priorContext)) {
    throw createError({ statusCode: 422, statusMessage: 'Trợ lý chỉ hỗ trợ mã Morse và kỹ năng luyện Morse. Hãy hỏi về bảng mã, manip, tư thế thao tác, nhịp tín hiệu hoặc bài luyện.' })
  }

  const config = useRuntimeConfig(event)
  const apiKey = String(config.geminiApiKey || '')
  if (!apiKey) {
    throw createError({ statusCode: 503, statusMessage: 'Website chưa cấu hình API key demo. Bạn có thể nhập API key cá nhân trong Cài đặt.' })
  }
  const model = String(config.geminiModel || 'gemini-3.5-flash-lite').trim()
  if (!/^[a-zA-Z0-9._-]{3,100}$/.test(model)) throw createError({ statusCode: 500, statusMessage: 'Tên model demo trong cấu hình không hợp lệ.' })

  const reservation = await reserveDemoUsage(event, 'chat')
  try {
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: { maxOutputTokens: 256, thinkingConfig: { thinkingLevel: 'MINIMAL' } },
      }),
    })

    if (!upstream.ok) {
      await releaseDemoUsage(reservation)
      throw createError(friendlyUpstreamError(upstream.status))
    }
    if (!upstream.body) {
      await releaseDemoUsage(reservation)
      throw createError({ statusCode: 502, statusMessage: 'AI demo không tạo được luồng phản hồi. Hãy thử lại.' })
    }

    await commitDemoUsage(reservation)
    setResponseHeader(event, 'Content-Type', 'text/event-stream; charset=utf-8')
    setResponseHeader(event, 'Cache-Control', 'no-cache, no-transform')
    return sendStream(event, Readable.fromWeb(upstream.body as import('node:stream/web').ReadableStream))
  } catch (error) {
    await releaseDemoUsage(reservation)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('[morse-ai-chat] demo stream failed', error instanceof Error ? error.name : 'unknown')
    throw createError({ statusCode: 502, statusMessage: 'Không kết nối được AI demo. Hãy thử lại hoặc dùng API key cá nhân.' })
  }
})
