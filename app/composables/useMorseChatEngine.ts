import { useAiChatSettings, DEMO_AI_MODEL, DEMO_AI_OUTPUT_TOKENS } from '~/composables/useAiChatSettings'
import { resolveLocalMorseReply } from '~/utils/morse/chat-scope'
import { useMorseChatHistory } from '~/composables/useMorseChatHistory'

const SYSTEM_PROMPT = `Bạn là trợ lý học mã Morse, chỉ trả lời về mã Morse và kỹ năng luyện Morse: bảng mã, nghe/phát tín hiệu, manip/keyer, tư thế ngồi khi luyện, nhịp chấm-gạch, thiết bị học, kỹ thuật và kế hoạch luyện tập. Với câu hỏi ngoài phạm vi, từ chối trong một câu và gợi ý hỏi về Morse. Trả lời tiếng Việt, ngắn gọn: thường 2–4 câu hoặc tối đa 3 gạch đầu dòng. Ưu tiên hướng dẫn có thể làm ngay và đặt câu hỏi luyện ngắn khi phù hợp. Không giả vờ nghe âm thanh/quan sát dữ liệu chưa được gửi; không tự nhận đã chấm bài vì ứng dụng tự chấm bằng bảng mã. Nếu không chắc, nói rõ.`

let activeController: AbortController | null = null

function getResponseText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return ''
  const data = payload as { candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }> }
  const parts = data.candidates?.[0]?.content?.parts ?? []
  return parts.map(part => typeof part.text === 'string' ? part.text : '').join('')
}

function providerError(status: number, detail: string, usingPersonalKey: boolean) {
  try {
    const data = JSON.parse(detail) as { statusMessage?: unknown; message?: unknown }
    if (typeof data.statusMessage === 'string' && data.statusMessage.trim()) return data.statusMessage
    if (typeof data.message === 'string' && data.message.trim()) detail = data.message
  } catch { /* Google có thể trả lỗi không phải JSON */ }
  if (status === 400) return 'Yêu cầu chưa hợp lệ hoặc model không hỗ trợ thiết lập này. Kiểm tra lại model trong Cài đặt.'
  if (status === 401 || status === 403) return usingPersonalKey ? 'API key cá nhân không hợp lệ hoặc chưa có quyền dùng model này. Kiểm tra key trong Google AI Studio.' : 'API key demo của website chưa hợp lệ hoặc đã hết quota.'
  if (status === 429) return usingPersonalKey ? 'Google đang giới hạn lượt gọi hoặc key cá nhân đã hết quota. Kiểm tra hạn mức của key.' : 'Bạn có thể đã dùng lượt demo của chức năng này trong phiên hiện tại. Thêm API key cá nhân trong Cài đặt để dùng tiếp.'
  if (status === 404) return 'Không tìm thấy model đã chọn. Hãy chọn model khác trong Cài đặt.'
  if (detail.toLowerCase().includes('failed to fetch')) return 'Không kết nối được Gemini. Kiểm tra mạng, quyền truy cập/referrer của key hoặc thử lại.'
  return `Chưa nhận được phản hồi từ Gemini (HTTP ${status || 'không rõ'}). Kiểm tra kết nối và cấu hình trong Cài đặt.`
}

export function useMorseChatEngine(history = useMorseChatHistory()) {
  const config = useAiChatSettings()
  const busy = useState<boolean>('morse-chat-engine-busy-v1', () => false)
  const errorMessage = useState<string>('morse-chat-engine-error-v1', () => '')

  async function send(input: string) {
    const text = input.trim().slice(0, 4000)
    if (!text || busy.value) return
    errorMessage.value = ''
    const priorContext = history.messages.value
      .filter(message => message.includeInContext !== false && message.content.trim())
      .slice(-6)
      .map(message => message.content)
      .join('\n')
    history.addMessage('user', text, 'local')

    // Câu hỏi thường gặp hoặc ngoài phạm vi được xử lý cục bộ, không tiêu lượt API.
    const localReply = resolveLocalMorseReply(text, priorContext)
    if (localReply) {
      history.addMessage('assistant', localReply.content, 'local', !localReply.outOfScope, localReply.guide)
      return
    }

    const assistantMessage = history.addMessage('assistant', '', 'ai')
    busy.value = true
    activeController = new AbortController()
    const controller = activeController

    try {
      const recentMessages = history.messages.value
        .filter(message => message.includeInContext !== false && message.content.trim())
        .slice(-6)
      const context: { role: 'user' | 'model'; parts: { text: string }[] }[] = []
      for (const message of recentMessages) {
        const role: 'user' | 'model' = message.role === 'assistant' ? 'model' : 'user'
        const content = message.content.slice(0, 1100)
        const previous = context[context.length - 1]
        if (previous?.role === role) previous.parts[0]!.text += `\n${content}`
        else context.push({ role, parts: [{ text: content }] })
      }
      while (context[0]?.role === 'model') context.shift()

      const usingPersonalKey = Boolean(config.value.apiKey.trim())
      const model = config.value.model || DEMO_AI_MODEL
      const requestUrl = usingPersonalKey
        ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`
        : '/api/ai/chat'
      const requestBody = usingPersonalKey
        ? { systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents: context, generationConfig: { maxOutputTokens: Number(config.value.maxOutputTokens) } }
        : { contents: context }
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: usingPersonalKey ? { 'Content-Type': 'application/json', 'x-goog-api-key': config.value.apiKey.trim() } : { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      })
      if (!response.ok) {
        let detail = ''
        try { detail = await response.text() } catch { /* Không cần chi tiết lỗi */ }
        throw new Error(providerError(response.status, detail, usingPersonalKey))
      }
      if (!response.body) throw new Error('Trình duyệt không hỗ trợ nhận phản hồi dạng stream trong phiên này.')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      const consumeLine = (line: string) => {
        if (!line.startsWith('data:')) return
        const raw = line.slice(5).trim()
        if (!raw || raw === '[DONE]') return
        try {
          const chunk = JSON.parse(raw) as unknown
          const delta = getResponseText(chunk)
          if (delta) assistantMessage.content += delta
        } catch { /* Chờ phần còn lại của dòng SSE ở lần đọc sau */ }
      }
      while (true) {
        const { value, done } = await reader.read()
        buffer += decoder.decode(value, { stream: !done })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) consumeLine(line.trimEnd())
        if (done) break
      }
      if (buffer.trim()) consumeLine(buffer.trimEnd())
      if (!assistantMessage.content.trim()) throw new Error('Gemini kết thúc mà không có nội dung. Hãy thử model khác hoặc giảm độ dài đầu ra.')
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'AbortError') {
        if (assistantMessage.content.trim()) assistantMessage.content += '\n\n(Đã dừng tạo câu trả lời.)'
        else history.removeMessage(assistantMessage.id)
      } else {
        let message = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi gọi AI.'
        if (/failed to fetch|networkerror|fetch failed/i.test(message)) message = 'Không kết nối được Gemini. Kiểm tra mạng, quyền truy cập/referrer của API key hoặc thử lại.'
        errorMessage.value = message
        if (!assistantMessage.content.trim()) history.removeMessage(assistantMessage.id)
      }
    } finally {
      busy.value = false
      if (activeController === controller) activeController = null
    }
  }

  function stop() { activeController?.abort() }

  return {
    busy,
    errorMessage,
    send,
    stop,
    hasPersonalKey: computed(() => Boolean(config.value.apiKey.trim())),
    modelLabel: computed(() => config.value.apiKey.trim() ? config.value.model : `Demo · ${DEMO_AI_MODEL}`),
    outputTokens: computed(() => config.value.apiKey.trim() ? Number(config.value.maxOutputTokens) : DEMO_AI_OUTPUT_TOKENS),
  }
}
