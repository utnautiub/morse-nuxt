<script setup lang="ts">
import { ArrowDown, Bot, Maximize2, Send, Sparkles, X } from '@lucide/vue'
import { useMorseChatEngine } from '~/composables/useMorseChatEngine'
import { useMorseChatHistory } from '~/composables/useMorseChatHistory'
import ChatMessageContent from '~/components/ChatMessageContent.vue'
import type { FloatingDockLayout } from '~/utils/floating-dock'
import { toAiPagePayload, useAiPage, useAskAi } from '~/composables/useAiPageContext'

const route = useRoute()
const router = useRouter()
const history = useMorseChatHistory()
const engine = useMorseChatEngine(history)
const isOpen = useState<boolean>('morse-chat-launcher-open', () => false)
const draft = ref('')
const composer = ref<HTMLTextAreaElement | null>(null)
const messageList = ref<HTMLElement | null>(null)
const miniPanelElement = ref<HTMLElement | null>(null)
const floatingDock = useState<FloatingDockLayout | null>('morse-floating-dock-layout-v1', () => null)
const { hidden: assistHidden, hide: hideAssist, restore: restoreAssist } = useFloatingAssistDock()
const page = useAiPage()
const consent = useAiConsent()
const { request: askRequest } = useAskAi()
const pageLocked = computed(() => page.value.locked)
/** Ngữ cảnh trang gửi kèm câu hỏi; trang Chatbot toàn trang không cần (người học không "đang xem" trang nào khác). */
function currentPagePayload() {
  if (isChatPage.value) return null
  consent.load()
  return toAiPagePayload(page.value, consent.enabled.value)
}
const chatLauncherStyle = computed<Record<string, string>>(() => {
  const point = floatingDock.value?.chat
  return point ? { position: 'fixed', left: `${point.left}px`, top: `${point.top}px`, right: 'auto', bottom: 'auto' } : {}
})
const miniPanelStyle = ref<Record<string, string>>({})
const isChatPage = computed(() => route.path === '/chat')
const busy = engine.busy
const messages = history.messages
const recentMessages = computed(() => messages.value.slice(-10))
const isAtLatest = ref(true)

watch(() => route.fullPath, () => { isOpen.value = false; miniPanelStyle.value = {} })
watch(isOpen, (open) => { if (open) void nextTick(placeMiniPanelNearBubble) })
watch(floatingDock, () => { if (isOpen.value) void nextTick(placeMiniPanelNearBubble) }, { deep: true })
onMounted(() => window.addEventListener('resize', placeMiniPanelNearBubble, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('resize', placeMiniPanelNearBubble))
watch(isChatPage, (value) => { if (value) { isOpen.value = false; miniPanelStyle.value = {} } })
watch(() => messages.value.map(message => `${message.id}:${message.content.length}`).join('|'), () => {
  void nextTick(() => {
    const list = messageList.value
    if (!list) return
    if (busy.value && isAtLatest.value) list.scrollTo({ top: list.scrollHeight, behavior: 'auto' })
    else updateMiniScrollState()
  })
}, { flush: 'post' })

function updateMiniScrollState() {
  const list = messageList.value
  if (!list) return
  isAtLatest.value = list.scrollHeight - list.scrollTop - list.clientHeight < 32
}

function scrollMiniToLatest() {
  void nextTick().then(() => {
    const list = messageList.value
    if (list) {
      list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
      updateMiniScrollState()
    }
  })
}

async function placeMiniPanelNearBubble() {
  await nextTick()
  const panel = miniPanelElement.value
  if (!panel || typeof window === 'undefined') { miniPanelStyle.value = {}; return }
  const point = floatingDock.value?.chat
  const isMobile = window.innerWidth < 640
  const bubble = point ?? {
    left: window.innerWidth - (isMobile ? 16 : 20) - 48,
    top: window.innerHeight - (isMobile ? 88 : 20) - 48,
  }
  const rect = panel.getBoundingClientRect()
  const margin = 8
  const left = Math.max(margin, Math.min(window.innerWidth - rect.width - margin, bubble.left + 48 - rect.width))
  const above = bubble.top - margin
  const below = window.innerHeight - (bubble.top + 48) - margin
  let top = above >= rect.height + 12 || above >= below
    ? bubble.top - rect.height - 12
    : bubble.top + 48 + 12
  top = Math.max(margin, Math.min(window.innerHeight - rect.height - margin, top))
  miniPanelStyle.value = { position: 'fixed', left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, right: 'auto', bottom: 'auto' }
}

let assistSwipeStartX = 0
let assistSwipeStartY = 0
function onAssistPointerDown(event: PointerEvent) {
  assistSwipeStartX = event.clientX
  assistSwipeStartY = event.clientY
}
function onAssistPointerUp(event: PointerEvent) {
  const dx = event.clientX - assistSwipeStartX
  const dy = event.clientY - assistSwipeStartY
  if (dx > 56 && Math.abs(dx) > Math.abs(dy) * 1.35) hideAssist()
}

function openWidget() {
  isOpen.value = true
  void nextTick(() => {
    void placeMiniPanelNearBubble()
    composer.value?.focus()
    updateMiniScrollState()
  })
}

function onLauncherClick() { openWidget() }

function closeWidget() {
  isOpen.value = false
  miniPanelStyle.value = {}
}

async function sendPrompt() {
  const prompt = draft.value.trim()
  if (!prompt || busy.value) return
  draft.value = ''
  const pending = engine.send(prompt, { page: currentPagePayload() })
  scrollMiniToLatest()
  await pending
  void nextTick(() => composer.value?.focus())
}

/** Câu hỏi gửi từ bất kỳ đâu (nút "Hỏi AI", bôi đen chữ, gợi ý): mở khung chat và gửi ngay, kèm ngữ cảnh trang. */
watch(askRequest, (req) => {
  if (!req) return
  askRequest.value = null
  if (!isChatPage.value) { restoreAssist(); openWidget() }
  if (busy.value) { draft.value = req.prompt; return }
  const pending = engine.send(req.prompt, { page: currentPagePayload() })
  scrollMiniToLatest()
  void pending.then(() => scrollMiniToLatest())
})

function askSuggestion(text: string) {
  if (busy.value) return
  draft.value = text
  void sendPrompt()
}

// Đang thi (hoặc trang tự khóa trợ lý): đóng khung chat để không hỗ trợ trả lời.
watch(pageLocked, (locked) => { if (locked) closeWidget() })

/** Ctrl/⌘ + K: mở/đóng Trợ lý Morse ở mọi trang. */
function onGlobalKey(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return
  if (isChatPage.value || pageLocked.value) return
  event.preventDefault()
  if (isOpen.value) closeWidget()
  else { restoreAssist(); openWidget() }
}
onMounted(() => window.addEventListener('keydown', onGlobalKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey))

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    void sendPrompt()
  }
}

async function openFullChat() {
  const currentDraft = draft.value.trim()
  isOpen.value = false
  if (currentDraft) {
    draft.value = ''
    await router.push({ path: '/chat', query: { draft: currentDraft } })
  } else {
    await router.push('/chat')
  }
}
</script>

<template>
  <template v-if="!isChatPage && !pageLocked">
    <button
      v-if="!isOpen && !assistHidden"
      type="button"
      class="chat-launcher-button fixed z-[65] grid size-12 place-items-center rounded-full border border-primary/15 bg-primary text-primary-foreground transition hover:scale-[1.03] focus-visible:outline-offset-4"
      :style="chatLauncherStyle"
      aria-label="Mở Trợ lý Morse (Ctrl+K)"
      title="Hỏi AI về trang này (Ctrl+K)"
      @click="onLauncherClick"
      @pointerdown="onAssistPointerDown"
      @pointerup="onAssistPointerUp"
    >
      <Bot class="size-5" />
      <span class="absolute right-0 top-0 size-2.5 rounded-full border-2 border-background bg-emerald-500" aria-hidden="true" />
    </button>

    <section
      v-else
      ref="miniPanelElement"
      class="chat-launcher-panel fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 z-[65] flex h-[min(70dvh,560px)] max-h-[calc(100dvh-6rem)] w-[min(26rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl sm:bottom-5 sm:right-5"
      :style="miniPanelStyle"
      aria-label="Trợ lý Morse mini"
    >
      <header class="flex shrink-0 items-center gap-2.5 border-b px-3 py-2.5">
        <span class="grid size-8 shrink-0 place-items-center rounded-lg border bg-muted/60"><Bot class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="text-xs font-semibold">Trợ lý Morse</h2>
          <p class="truncate text-[10px] text-muted-foreground">Đang ở: {{ page.title }} · {{ engine.hasPersonalKey.value ? 'API key cá nhân' : 'Demo' }}</p>
        </div>
        <button type="button" class="grid size-8 shrink-0 place-items-center rounded-lg border hover:bg-muted" aria-label="Mở chatbot toàn trang" title="Mở chatbot toàn trang" @click="openFullChat"><Maximize2 class="size-3.5" /></button>
        <button type="button" class="grid size-8 shrink-0 place-items-center rounded-lg border hover:bg-muted" aria-label="Đóng chatbot" title="Đóng" @click="closeWidget"><X class="size-4" /></button>
      </header>

      <div class="relative min-h-28 flex-1">
        <div ref="messageList" class="h-full min-h-28 space-y-3 overflow-y-auto px-3 py-3" role="log" aria-label="Tin nhắn gần đây" aria-live="polite" @scroll="updateMiniScrollState">
          <div v-for="message in recentMessages" :key="message.id" class="flex gap-2" :class="message.role === 'user' ? 'justify-end' : 'justify-start'">
            <span v-if="message.role === 'assistant'" class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border bg-muted/50"><Bot class="size-3" /></span>
            <div class="max-w-[90%] rounded-xl px-3 py-2 text-xs leading-5" :class="message.role === 'user' ? 'bg-primary text-primary-foreground' : 'border bg-background'">
              <p v-if="message.role === 'user'" class="whitespace-pre-wrap break-words">{{ message.content }}</p>
              <ChatMessageContent v-else :content="message.content" />
            </div>
          </div>
          <p v-if="busy" class="text-[11px] text-muted-foreground">Đang tạo câu trả lời…</p>
          <p v-if="engine.errorMessage.value" class="rounded-lg border border-destructive/25 bg-destructive/5 p-2 text-xs text-destructive" role="alert">{{ engine.errorMessage.value }}</p>
        </div>
        <button v-if="!isAtLatest && recentMessages.length" type="button" class="absolute bottom-3 right-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-background px-3 text-xs font-medium shadow-md hover:bg-muted" aria-label="Cuộn tới tin mới nhất" @click="scrollMiniToLatest"><ArrowDown class="size-3.5" />Tin mới nhất</button>
      </div>

      <div v-if="!busy && page.suggestions.length" class="chat-launcher-suggestions flex shrink-0 gap-1.5 overflow-x-auto border-t px-3 pt-2.5" aria-label="Câu hỏi gợi ý cho trang này">
        <button v-for="item in page.suggestions" :key="item" type="button" class="inline-flex shrink-0 items-center gap-1 rounded-full border bg-muted/40 px-2.5 py-1 text-[11px] leading-4 hover:bg-muted" @click="askSuggestion(item)"><Sparkles class="size-3 text-primary" />{{ item }}</button>
      </div>
      <form class="flex shrink-0 items-end gap-2 border-t bg-background p-3" :class="{ 'border-t-0': !busy && page.suggestions.length }" @submit.prevent="sendPrompt">
        <textarea
          ref="composer"
          v-model="draft"
          rows="1"
          maxlength="4000"
          class="max-h-28 min-h-10 min-w-0 flex-1 resize-y rounded-xl border bg-background px-3 py-2 text-sm leading-5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          placeholder="Hỏi bất cứ điều gì về trang này hoặc Morse…"
          aria-label="Nhập câu hỏi cho Trợ lý Morse"
          :disabled="busy"
          @keydown="onKeydown"
        />
        <button v-if="!busy" type="submit" class="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-40" :disabled="!draft.trim()" aria-label="Gửi câu hỏi Morse"><Send class="size-4" /></button>
        <button v-else type="button" class="grid size-10 shrink-0 place-items-center rounded-xl border hover:bg-muted" aria-label="Dừng tạo câu trả lời" @click="engine.stop()"><X class="size-4" /></button>
      </form>
    </section>
  </template>
</template>
