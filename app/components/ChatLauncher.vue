<script setup lang="ts">
import { Bot, Maximize2, Send, X } from '@lucide/vue'
import { useMorseChatEngine } from '~/composables/useMorseChatEngine'
import { useMorseChatHistory } from '~/composables/useMorseChatHistory'
import ChatMessageContent from '~/components/ChatMessageContent.vue'

const route = useRoute()
const router = useRouter()
const history = useMorseChatHistory()
const engine = useMorseChatEngine(history)
const isOpen = useState<boolean>('morse-chat-launcher-open', () => false)
const draft = ref('')
const composer = ref<HTMLTextAreaElement | null>(null)
const messageList = ref<HTMLElement | null>(null)
const isChatPage = computed(() => route.path === '/chat')
const busy = engine.busy
const messages = history.messages
const recentMessages = computed(() => messages.value.slice(-10))

watch(() => route.fullPath, () => { isOpen.value = false })
watch(isChatPage, (value) => { if (value) isOpen.value = false })
watch(() => messages.value.map(message => `${message.id}:${message.content.length}`).join('|'), () => {
  void nextTick(() => {
    const list = messageList.value
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: busy.value ? 'auto' : 'smooth' })
  })
}, { flush: 'post' })

function openWidget() {
  isOpen.value = true
  void nextTick(() => {
    composer.value?.focus()
    const list = messageList.value
    if (list) list.scrollTop = list.scrollHeight
  })
}

function closeWidget() {
  isOpen.value = false
}

async function sendPrompt() {
  const prompt = draft.value.trim()
  if (!prompt || busy.value) return
  draft.value = ''
  const result = await engine.send(prompt)
  if (result?.action) {
    isOpen.value = false
    await router.push('/chat')
    return
  }
  void nextTick(() => composer.value?.focus())
}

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
  <template v-if="!isChatPage">
    <button
      v-if="!isOpen"
      type="button"
      class="chat-launcher-button fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-[65] grid size-12 place-items-center rounded-full border border-primary/15 bg-primary text-primary-foreground transition hover:scale-[1.03] focus-visible:outline-offset-4 sm:bottom-5 sm:right-5"
      aria-label="Mở Trợ lý Morse"
      title="Hỏi Morse"
      @click="openWidget"
    >
      <Bot class="size-5" />
      <span class="absolute right-0 top-0 size-2.5 rounded-full border-2 border-background bg-emerald-500" aria-hidden="true" />
    </button>

    <section
      v-else
      class="chat-launcher-panel fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 z-[65] flex h-[min(70dvh,560px)] max-h-[calc(100dvh-6rem)] w-[min(26rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl sm:bottom-5 sm:right-5"
      aria-label="Trợ lý Morse mini"
    >
      <header class="flex shrink-0 items-center gap-2.5 border-b px-3 py-2.5">
        <span class="grid size-8 shrink-0 place-items-center rounded-lg border bg-muted/60"><Bot class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="text-xs font-semibold">Trợ lý Morse</h2>
          <p class="truncate text-[10px] text-muted-foreground">{{ engine.hasPersonalKey.value ? 'API key cá nhân' : 'Demo · 1 lượt/phiên' }}</p>
        </div>
        <button type="button" class="grid size-8 shrink-0 place-items-center rounded-lg border hover:bg-muted" aria-label="Mở chatbot toàn trang" title="Mở chatbot toàn trang" @click="openFullChat"><Maximize2 class="size-3.5" /></button>
        <button type="button" class="grid size-8 shrink-0 place-items-center rounded-lg border hover:bg-muted" aria-label="Đóng chatbot" title="Đóng" @click="closeWidget"><X class="size-4" /></button>
      </header>

      <div ref="messageList" class="min-h-28 flex-1 space-y-3 overflow-y-auto px-3 py-3" role="log" aria-label="Tin nhắn gần đây" aria-live="polite">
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

      <form class="flex shrink-0 items-end gap-2 border-t bg-background p-3" @submit.prevent="sendPrompt">
        <textarea
          ref="composer"
          v-model="draft"
          rows="1"
          maxlength="4000"
          class="max-h-28 min-h-10 min-w-0 flex-1 resize-y rounded-xl border bg-background px-3 py-2 text-sm leading-5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          placeholder="Hỏi về Morse hoặc ứng dụng…"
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
