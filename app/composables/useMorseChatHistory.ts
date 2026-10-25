import type { MorseGuideKind } from '~/utils/morse/chat-scope'

export type MorseChatRole = 'user' | 'assistant'
export type MorseChatSource = 'ai' | 'local' | 'welcome'

export interface MorseChatMessage {
  id: number
  role: MorseChatRole
  content: string
  source: MorseChatSource
  includeInContext?: boolean
  guide?: MorseGuideKind
}

export interface MorseChatConversation {
  id: string
  title: string
  updatedAt: number
  messages: MorseChatMessage[]
}

interface MorseChatHistoryState {
  version: 1
  activeConversationId: string
  conversations: MorseChatConversation[]
}

const WELCOME = 'Chào bạn! Mình là Trợ lý Morse. Mình sẽ hướng dẫn bạn từng bước: học bảng mã, nhận diện tín hiệu, thao tác manip và luyện phản xạ. Các câu cơ bản và bài tập được xử lý ngay trên thiết bị, không tốn lượt AI. Bạn có thể nói “Tôi muốn học Morse” để bắt đầu từ E và T.'
const STORAGE_KEY = 'morse:chat-history-v1'
const MAX_CONVERSATIONS = 20
const MAX_MESSAGES_PER_CONVERSATION = 100
const MAX_STORAGE_CHARACTERS = 1_800_000

function messageId() {
  return Date.now() * 1000 + Math.floor(Math.random() * 1000)
}

function conversationId() {
  return `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function createConversation(title = 'Cuộc trò chuyện mới'): MorseChatConversation {
  const id = conversationId()
  return {
    id,
    title,
    updatedAt: Date.now(),
    messages: [{ id: messageId(), role: 'assistant', source: 'welcome', includeInContext: false, content: WELCOME }],
  }
}

function initialState(): MorseChatHistoryState {
  const first: MorseChatConversation = {
    id: 'chat-starter',
    title: 'Cuộc trò chuyện mới',
    updatedAt: 0,
    messages: [{ id: 1, role: 'assistant', source: 'welcome', includeInContext: false, content: WELCOME }],
  }
  return { version: 1, activeConversationId: first.id, conversations: [first] }
}


function storageSnapshot(value: MorseChatHistoryState): MorseChatHistoryState {
  const snapshot = JSON.parse(JSON.stringify(value)) as MorseChatHistoryState
  const serialize = () => JSON.stringify(snapshot)
  let payload = serialize()
  // Bảo vệ quota localStorage: giữ hội thoại hiện tại, bỏ các hội thoại cũ nhất trước.
  while (payload.length > MAX_STORAGE_CHARACTERS && snapshot.conversations.length > 1) {
    const oldestIndex = snapshot.conversations
      .map((conversation, index) => ({ conversation, index }))
      .filter(item => item.conversation.id !== snapshot.activeConversationId)
      .sort((a, b) => a.conversation.updatedAt - b.conversation.updatedAt)[0]?.index
    if (oldestIndex === undefined) break
    snapshot.conversations.splice(oldestIndex, 1)
    payload = serialize()
  }
  // Nếu một cuộc trò chuyện đơn lẻ quá dài, bỏ các tin nhắn cũ nhất nhưng giữ lời chào và phần gần đây.
  const current = snapshot.conversations.find(item => item.id === snapshot.activeConversationId)
  while (payload.length > MAX_STORAGE_CHARACTERS && current && current.messages.length > 12) {
    const removable = current.messages.findIndex((message, index) => index > 0 && message.source !== 'welcome')
    if (removable < 0) break
    current.messages.splice(removable, 1)
    payload = serialize()
  }
  // Nội dung cực dài được rút gọn theo các tin cũ nhất để việc lưu vẫn hoạt động ổn định.
  if (payload.length > MAX_STORAGE_CHARACTERS && current) {
    for (const message of current.messages) {
      if (message.content.length > 1200) message.content = `${message.content.slice(0, 1200)}\n[… nội dung cũ đã rút gọn để tiết kiệm bộ nhớ …]`
      payload = serialize()
      if (payload.length <= MAX_STORAGE_CHARACTERS) break
    }
  }
  return snapshot
}

function isValidHistory(value: unknown): value is MorseChatHistoryState {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<MorseChatHistoryState>
  return data.version === 1
    && typeof data.activeConversationId === 'string'
    && Array.isArray(data.conversations)
    && data.conversations.every((conversation) => {
      if (!conversation || typeof conversation !== 'object') return false
      const item = conversation as MorseChatConversation
      return typeof item.id === 'string'
        && typeof item.title === 'string'
        && typeof item.updatedAt === 'number'
        && Array.isArray(item.messages)
        && item.messages.every(message => message && typeof message.id === 'number' && (message.role === 'user' || message.role === 'assistant') && typeof message.content === 'string')
    })
}

export function useMorseChatHistory() {
  const state = useState<MorseChatHistoryState>('morse-chat-history-state-v1', initialState)
  const hydrated = useState<boolean>('morse-chat-history-hydrated-v1', () => false)
  const activeConversation = computed(() => state.value.conversations.find(item => item.id === state.value.activeConversationId) ?? state.value.conversations[0] ?? null)
  const messages = computed(() => activeConversation.value?.messages ?? [])
  const conversations = computed(() => [...state.value.conversations].sort((a, b) => b.updatedAt - a.updatedAt))

  onMounted(() => {
    if (hydrated.value) return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (isValidHistory(parsed) && parsed.conversations.length) {
          state.value = {
            ...parsed,
            conversations: parsed.conversations.slice(0, MAX_CONVERSATIONS),
            activeConversationId: parsed.conversations.some(item => item.id === parsed.activeConversationId)
              ? parsed.activeConversationId
              : parsed.conversations[0]!.id,
          }
        }
      }
    } catch { /* Lịch sử lỗi hoặc trình duyệt chặn storage: tiếp tục bằng bộ nhớ */ }
    hydrated.value = true
  })

  let persistTimer: ReturnType<typeof setTimeout> | undefined
  watch(state, (value) => {
    if (!import.meta.client || !hydrated.value) return
    if (persistTimer) clearTimeout(persistTimer)
    persistTimer = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(storageSnapshot(value))) } catch { /* Không làm gián đoạn việc chat khi storage đầy */ }
    }, 180)
  }, { deep: true })

  let saveBeforeExit: (() => void) | null = null
  if (import.meta.client) {
    onMounted(() => {
      saveBeforeExit = () => {
        if (persistTimer) clearTimeout(persistTimer)
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(storageSnapshot(state.value))) } catch { /* storage có thể không khả dụng */ }
      }
      window.addEventListener('pagehide', saveBeforeExit)
    })
    onBeforeUnmount(() => {
      if (saveBeforeExit) window.removeEventListener('pagehide', saveBeforeExit)
    })
  }

  function ensureActiveConversation() {
    let current = state.value.conversations.find(item => item.id === state.value.activeConversationId)
    if (!current) {
      current = createConversation()
      state.value.conversations.unshift(current)
      state.value.activeConversationId = current.id
    }
    return current
  }

  function addMessage(role: MorseChatRole, content: string, source: MorseChatSource, includeInContext = true, guide?: MorseGuideKind) {
    const conversation = ensureActiveConversation()
    const message: MorseChatMessage = {
      id: messageId(), role, content, source, includeInContext,
      ...(guide ? { guide } : {}),
    }
    conversation.messages.push(message)
    if (role === 'user' && (conversation.title === 'Cuộc trò chuyện mới' || conversation.title === 'Bắt đầu trò chuyện')) {
      conversation.title = content.replace(/\s+/g, ' ').trim().slice(0, 48) || 'Cuộc trò chuyện mới'
    }
    if (conversation.messages.length > MAX_MESSAGES_PER_CONVERSATION) {
      conversation.messages.splice(0, conversation.messages.length - MAX_MESSAGES_PER_CONVERSATION)
    }
    conversation.updatedAt = Date.now()
    return message
  }

  function removeMessage(id: number) {
    const conversation = ensureActiveConversation()
    conversation.messages = conversation.messages.filter(message => message.id !== id)
    conversation.updatedAt = Date.now()
  }

  function startNewConversation() {
    const conversation = createConversation()
    state.value.conversations.unshift(conversation)
    state.value.conversations = state.value.conversations.slice(0, MAX_CONVERSATIONS)
    state.value.activeConversationId = conversation.id
    return conversation
  }

  function selectConversation(id: string) {
    if (state.value.conversations.some(item => item.id === id)) state.value.activeConversationId = id
  }

  function deleteConversation(id: string) {
    state.value.conversations = state.value.conversations.filter(item => item.id !== id)
    if (!state.value.conversations.length) {
      const conversation = createConversation()
      state.value.conversations = [conversation]
      state.value.activeConversationId = conversation.id
    } else if (!state.value.conversations.some(item => item.id === state.value.activeConversationId)) {
      state.value.activeConversationId = state.value.conversations[0]!.id
    }
  }

  return { state, hydrated, activeConversation, activeConversationId: computed(() => state.value.activeConversationId), messages, conversations, addMessage, removeMessage, startNewConversation, selectConversation, deleteConversation }
}
