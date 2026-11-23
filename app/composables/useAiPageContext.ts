import { aiPageHint } from '~/config/ai-pages'
import type { AiPagePayload } from '~/utils/ai-page-context'

/**
 * AI ở mọi trang.
 * - Trang/thành phần gọi `useAiPageContext(() => ({ data, suggestions, locked }))` để trợ lý biết đang hiển thị gì.
 * - `useAiPage()` gộp mô tả trang (config/ai-pages) với dữ liệu các thành phần đăng ký.
 * - `useAskAi().ask(prompt)` mở Trợ lý Morse và gửi câu hỏi; ChatLauncher là nơi duy nhất thực sự gửi.
 */
export interface AiPageSnapshot {
  /** Dữ liệu tổng hợp đang hiển thị (không định danh). Chỉ gửi cho AI khi người học bật chia sẻ AI. */
  data?: Record<string, unknown> | null
  /** Câu hỏi gợi ý theo trạng thái hiện tại (vd. sau khi có kết quả); hiện trước gợi ý mặc định của trang. */
  suggestions?: string[]
  /** Khóa trợ lý trên trang này (vd. đang thi). Chuỗi là lý do hiển thị cho người học. */
  locked?: string | false | null
}

export interface AiPageState {
  path: string
  title: string
  purpose: string
  suggestions: string[]
  data: Record<string, unknown> | null
  locked: string | null
}


const MAX_DATA_CHARS = 1500
let nextId = 0
// Chỉ đăng ký ở phía trình duyệt (onMounted) nên không rò trạng thái giữa các request SSR.
const providers = shallowRef<Array<{ id: number; get: () => AiPageSnapshot }>>([])

export function useAiPageContext(get: () => AiPageSnapshot) {
  const id = ++nextId
  onMounted(() => { providers.value = [...providers.value, { id, get }] })
  onBeforeUnmount(() => { providers.value = providers.value.filter(item => item.id !== id) })
}

export function useAiPage() {
  const route = useRoute()
  return computed<AiPageState>(() => {
    const hint = aiPageHint(route.path)
    const snaps = providers.value.map((item) => {
      try { return item.get() } catch { return {} as AiPageSnapshot }
    })
    const data = Object.assign({}, ...snaps.map(snap => snap.data || {})) as Record<string, unknown>
    const extra = snaps.flatMap(snap => snap.suggestions || [])
    return {
      path: route.path,
      title: hint.title,
      purpose: hint.purpose,
      suggestions: [...new Set([...extra, ...hint.suggestions])].slice(0, 4),
      data: Object.keys(data).length ? data : null,
      locked: snaps.map(snap => snap.locked).find(Boolean) || null,
    }
  })
}

export function toAiPagePayload(page: AiPageState, shareData: boolean): AiPagePayload {
  const payload: AiPagePayload = { path: page.path.slice(0, 80), title: page.title.slice(0, 80), purpose: page.purpose.slice(0, 300) }
  if (shareData && page.data && !page.locked) {
    try { payload.data = JSON.stringify(page.data).slice(0, MAX_DATA_CHARS) } catch { /* bỏ qua dữ liệu không tuần tự hóa được */ }
  }
  return payload
}

interface AskRequest { id: number; prompt: string }

export function useAskAi() {
  const request = useState<AskRequest | null>('morse-ai-ask-request', () => null)
  const page = useAiPage()
  const { push } = useToast()
  function ask(prompt: string) {
    const text = prompt.trim().slice(0, 4000)
    if (!text) return
    if (page.value.locked) { push(page.value.locked); return }
    request.value = { id: Date.now() + Math.random(), prompt: text }
  }
  return { ask, request, locked: computed(() => page.value.locked) }
}
