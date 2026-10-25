<script setup lang="ts">
import { Bot, Check, CircleHelp, MessageCircle, RotateCcw, Send, Settings2, Sparkles, Target, X, Trash2 } from '@lucide/vue'
import { AI_CHAT_MODELS, DEMO_AI_MODEL, DEMO_AI_OUTPUT_TOKENS, useAiChatSettings } from '~/composables/useAiChatSettings'
import { useMorseChatEngine } from '~/composables/useMorseChatEngine'
import { useMorseChatHistory } from '~/composables/useMorseChatHistory'
import { KOCH, MORSE } from '~/utils/morse'
import { resolveLocalMorseReply, type MorseGuideKind } from '~/utils/morse/chat-scope'
import ChatQuickGuide from '~/components/chat/ChatQuickGuide.vue'

useHead({
  title: 'Chatbot luyện Morse',
  meta: [{ name: 'description', content: 'Trò chuyện về Morse, luyện câu hỏi tương tác và nhận phản hồi từng phần.' }],
})

type MessageRole = 'user' | 'assistant'
interface Exercise {
  kind: 'decode' | 'encode'
  target: string
  targets?: string[]
}

const config = useAiChatSettings()
const history = useMorseChatHistory()
const sessionsStore = useSessionsStore()
const chatEngine = useMorseChatEngine(history)
const messages = history.messages
const conversations = history.conversations
const activeConversationId = history.activeConversationId
const route = useRoute()
const router = useRouter()
const draft = ref('')
const busy = chatEngine.busy
const errorMessage = chatEngine.errorMessage
const exercise = ref<Exercise | null>(null)
const exerciseAnswer = ref('')
const exerciseFeedback = ref<{ correct: boolean; message: string; userAnswer: string } | null>(null)
const messageList = ref<HTMLElement | null>(null)
const composer = ref<HTMLTextAreaElement | null>(null)
const showHistory = ref(false)

const hasApiKey = computed(() => Boolean(config.value.apiKey.trim()))
const selectedModelLabel = computed(() => hasApiKey.value ? (AI_CHAT_MODELS.find(model => model.value === config.value.model)?.label ?? config.value.model) : `Demo · ${DEMO_AI_MODEL}`)
const activeOutputTokens = computed(() => hasApiKey.value ? Number(config.value.maxOutputTokens) : DEMO_AI_OUTPUT_TOKENS)
const canSend = computed(() => draft.value.trim().length > 0 && !busy.value)
const allowedTargets = computed(() => KOCH.filter(character => /^[A-Z0-9]$/.test(character) && MORSE[character]))

function scrollToLatest() {
  void nextTick().then(() => {
    const list = messageList.value
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: busy.value ? 'auto' : 'smooth' })
  })
}

function requestPageGuide() {
  window.dispatchEvent(new Event('morse:start-page-guide'))
}

watch(() => messages.value.map(message => `${message.id}:${message.content.length}`).join('|'), scrollToLatest, { flush: 'post' })

function addMessage(role: MessageRole, content: string, source: 'ai' | 'local' | 'welcome', includeInContext = true, guide?: MorseGuideKind) {
  history.addMessage(role, content, source, includeInContext, guide)
  scrollToLatest()
}

/** Các câu hỏi phổ biến được trả lời tại máy, không gọi API và không tiêu lượt demo. */
function sendQuickHelp(question: string) {
  if (busy.value) return
  const priorContext = messages.value.filter(message => message.includeInContext !== false).slice(-6).map(message => message.content).join('\n')
  const reply = resolveLocalMorseReply(question, priorContext)
  if (!reply) return
  addMessage('user', question, 'local')
  addMessage('assistant', reply.content, 'local', !reply.outOfScope, reply.guide)
}

function newChat() {
  if (busy.value) return
  errorMessage.value = ''
  exercise.value = null
  exerciseAnswer.value = ''
  exerciseFeedback.value = null
  showHistory.value = false
  history.startNewConversation()
  void nextTick(() => composer.value?.focus())
}

function selectConversation(id: string) {
  if (busy.value) return
  history.selectConversation(id)
  showHistory.value = false
  scrollToLatest()
}

function deleteConversation(id: string) {
  if (busy.value) return
  history.deleteConversation(id)
  scrollToLatest()
}

function formatConversationDate(timestamp: number) {
  if (!timestamp) return 'Chưa có tin nhắn'
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp))
}

function createExercise(kind: Exercise['kind'], preferredTarget?: string, targetPool?: string[]) {
  const pool = (targetPool?.length ? targetPool : allowedTargets.value).filter(character => allowedTargets.value.includes(character))
  if (!pool.length) return
  let target = preferredTarget && pool.includes(preferredTarget)
    ? preferredTarget
    : pool[Math.floor(Math.random() * pool.length)]!
  if (!preferredTarget && pool.length > 1 && exercise.value?.target === target) target = pool[(pool.indexOf(target) + 1) % pool.length]!
  exercise.value = { kind, target, targets: pool.length < allowedTargets.value.length ? pool : undefined }
  exerciseAnswer.value = ''
  exerciseFeedback.value = null
  scrollToLatest()
}

// Nếu bài học được bắt đầu từ widget mini, action được giữ chung và thực thi ở trang chat đầy đủ.
watch(chatEngine.pendingAction, (action) => {
  if (!action) return
  createExercise(action.kind, action.target, action.targets)
  chatEngine.pendingAction.value = null
}, { immediate: true })

function normalizedMorse(value: string) {
  return value.replace(/[·•]/g, '.').replace(/[—–−_]/g, '-').replace(/\s+/g, '').replace(/[^.-]/g, '')
}

function submitExercise() {
  const current = exercise.value
  if (!current || !exerciseAnswer.value.trim()) return
  const given = current.kind === 'decode'
    ? exerciseAnswer.value.trim().toUpperCase().replace(/\s+/g, '').slice(0, 1)
    : normalizedMorse(exerciseAnswer.value)
  const expected = current.kind === 'decode' ? current.target : MORSE[current.target]!
  const correct = given === expected
  const shownAnswer = current.kind === 'decode' ? current.target : MORSE[current.target]!
  exerciseFeedback.value = {
    correct,
    userAnswer: given,
    message: correct ? `Đúng — ${shownAnswer}` : `Chưa đúng · Đáp án: ${shownAnswer}`,
  }
  // Ghi nhận từng lượt bài tập chat vào tiến độ cục bộ để cá nhân hóa các lượt tiếp theo.
  const per: Record<string, [number, number]> = { [current.target]: [1, correct ? 1 : 0] }
  const conf = current.kind === 'decode' && !correct && /^[A-Z0-9]$/.test(given)
    ? { [current.target]: { [given]: 1 } }
    : {}
  sessionsStore.record({
    mode: 'chat-exercise', kind: current.kind, per, conf,
    correct: correct ? 1 : 0, wrong: correct ? 0 : 1, missed: 0, extra: 0,
    n: 1, acc: correct ? 1 : 0, sec: 0,
  })
  exerciseAnswer.value = ''
}

function continueExercise() {
  const current = exercise.value
  const result = exerciseFeedback.value
  if (!current || !result) return
  addMessage('assistant', result.correct
    ? 'Tốt! Bạn đã nhận diện đúng. Sang câu tiếp theo nhé.'
    : 'Không sao — học bằng cách thử và sửa lỗi là bình thường. Làm thêm một câu tương tự để củng cố phản xạ nhé.', 'local')
  createExercise(current.kind, undefined, current.targets)
}

function askAboutExercise() {
  const current = exercise.value
  const result = exerciseFeedback.value
  if (!current || !result) return
  const standard = MORSE[current.target]!
  const learnerAnswer = result.userAnswer || '(chưa nhập)'
  draft.value = current.kind === 'decode'
    ? `Tôi vừa làm bài nhìn mã Morse ${standard} và trả lời "${learnerAnswer}". Đáp án chuẩn là ${current.target}; kết quả ${result.correct ? 'đúng' : 'chưa đúng'}. Hãy giải thích ngắn gọn điểm cần nhớ rồi hỏi tôi một câu luyện tiếp theo, chưa đưa đáp án câu mới ngay.`
    : `Tôi vừa làm bài gõ mã Morse cho ký tự ${current.target}. Mã chuẩn là ${standard}, tôi nhập "${learnerAnswer}"; kết quả ${result.correct ? 'đúng' : 'chưa đúng'}. Hãy giải thích ngắn gọn lỗi hoặc điểm cần nhớ rồi hỏi tôi một câu luyện tiếp theo, chưa đưa đáp án câu mới ngay.`
  void sendMessage()
}

async function sendMessage() {
  const text = draft.value.trim()
  if (!text || busy.value) return
  draft.value = ''
  await chatEngine.send(text)
  scrollToLatest()
}

function onComposerKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    void sendMessage()
  }
}

onMounted(async () => {
  const rawPrompt = Array.isArray(route.query.prompt) ? route.query.prompt[0] : route.query.prompt
  const rawDraft = Array.isArray(route.query.draft) ? route.query.draft[0] : route.query.draft
  const initialPrompt = typeof rawPrompt === 'string' ? rawPrompt.trim().slice(0, 4000) : ''
  const initialDraft = typeof rawDraft === 'string' ? rawDraft.trim().slice(0, 4000) : ''
  if (!initialPrompt && !initialDraft) return
  const query = { ...route.query }
  delete query.prompt
  delete query.draft
  await router.replace({ path: route.path, query })
  draft.value = initialPrompt || initialDraft
  await nextTick()
  if (initialPrompt) void sendMessage()
  else composer.value?.focus()
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col bg-background" data-guide="page-root">
    <header class="z-10 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6" data-guide="chat-intro">
      <div class="flex min-w-0 items-center gap-2.5">
        <span class="grid size-8 shrink-0 place-items-center rounded-lg border bg-muted/50"><Bot class="size-4" /></span>
        <div class="min-w-0">
          <h1 class="truncate text-sm font-semibold">Trợ lý Morse</h1>
          <p class="truncate text-[11px] text-muted-foreground">{{ selectedModelLabel }} · {{ activeOutputTokens.toLocaleString('vi-VN') }} token</p>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <span class="hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] sm:inline-flex" :class="hasApiKey ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'"><span class="size-1.5 rounded-full" :class="hasApiKey ? 'bg-emerald-500' : 'bg-muted-foreground'" />{{ hasApiKey ? 'Key cá nhân' : 'Demo · 1 lượt/phiên' }}</span>
        <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs hover:bg-muted disabled:opacity-40" :aria-expanded="showHistory" aria-label="Xem lịch sử trò chuyện" :disabled="busy" @click="showHistory = !showHistory"><MessageCircle class="size-3.5" /><span class="hidden sm:inline">Lịch sử</span><span class="font-mono">{{ conversations.length }}</span></button>
        <NuxtLink :to="{ path: '/settings', query: { focus: 'ai-chat' } }" class="grid size-9 place-items-center rounded-lg border no-underline hover:bg-muted" aria-label="Cài đặt AI" title="Cài đặt AI"><Settings2 class="size-4" /></NuxtLink>
        <button type="button" class="grid size-9 place-items-center rounded-lg border hover:bg-muted disabled:opacity-40" aria-label="Bắt đầu cuộc trò chuyện mới" title="Cuộc trò chuyện mới" :disabled="busy" @click="newChat"><RotateCcw class="size-4" /></button>
        <button
          type="button"
          class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs hover:bg-muted"
          aria-label="Hướng dẫn trang chatbot"
          title="Hướng dẫn trang chatbot"
          @click="requestPageGuide"
        >
          <CircleHelp class="size-3.5" />
          <span class="hidden md:inline">Hướng dẫn</span>
        </button>
      </div>
    </header>

    <section v-if="showHistory" class="max-h-56 shrink-0 overflow-y-auto border-b bg-muted/10 px-4 py-3 sm:px-6" aria-label="Lịch sử trò chuyện">
      <div class="mx-auto max-w-3xl">
        <div class="mb-2 flex items-center justify-between gap-2"><h2 class="text-xs font-semibold">Các cuộc trò chuyện đã lưu</h2><span class="text-[10px] text-muted-foreground">Lưu trên thiết bị này</span></div>
        <div v-if="!conversations.length" class="py-3 text-xs text-muted-foreground">Chưa có cuộc trò chuyện nào được lưu.</div>
        <div v-else class="grid gap-1.5">
          <div v-for="conversation in conversations" :key="conversation.id" class="flex items-center gap-2 rounded-lg border bg-background px-2 py-1.5" :class="conversation.id === activeConversationId ? 'border-primary/40 bg-muted/40' : ''">
            <button type="button" class="min-w-0 flex-1 truncate px-1 py-1 text-left text-xs" :disabled="busy" @click="selectConversation(conversation.id)"><span class="block truncate font-medium">{{ conversation.title }}</span><span class="mt-0.5 block text-[10px] text-muted-foreground">{{ formatConversationDate(conversation.updatedAt) }} · {{ conversation.messages.filter(message => message.role === 'user').length }} tin nhắn</span></button>
            <button type="button" class="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40" :disabled="busy" aria-label="Xóa cuộc trò chuyện này" @click="deleteConversation(conversation.id)"><Trash2 class="size-3.5" /></button>
          </div>
        </div>
      </div>
    </section>

    <div class="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5 sm:px-6" data-guide="chat-shortcuts">
      <span class="mr-1 hidden text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:inline">Thực hành</span>
      <button type="button" class="inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs hover:bg-muted" @click="createExercise('decode')"><Target class="size-3.5" />Đoán ký tự</button>
      <button type="button" class="inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs hover:bg-muted" @click="createExercise('encode')"><Sparkles class="size-3.5" />Gõ mã Morse</button>
      <span class="ml-auto hidden text-[11px] text-muted-foreground sm:inline">Bài luyện tự chấm · Không tốn lượt AI</span>
    </div>

    <div ref="messageList" class="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6" role="log" aria-label="Nội dung trò chuyện" aria-live="polite" data-guide="chat-messages">
      <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div v-for="message in messages" :key="message.id" class="flex gap-3" :class="message.role === 'user' ? 'justify-end' : 'justify-start'">
          <span v-if="message.role === 'assistant'" class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border bg-muted/50"><Bot class="size-4" /></span>
          <div class="chat-message-bubble max-w-[92%] px-1 py-1 text-sm leading-7 sm:max-w-[86%]" :class="message.role === 'user' ? 'is-user rounded-2xl bg-muted px-4 py-2.5' : 'is-assistant'">
            <p v-if="message.role === 'user'" class="whitespace-pre-wrap break-words">{{ message.content }}</p>
            <ChatMessageContent v-else :content="message.content" />
            <ChatQuickGuide v-if="message.guide" :kind="message.guide" />
            <span v-if="busy && message.id === messages[messages.length - 1]?.id" class="ml-0.5 inline-block h-4 w-1 animate-pulse rounded-sm bg-current align-middle" aria-label="Đang tạo câu trả lời" />
            <span v-if="message.source === 'ai' && message.content" class="mt-2 block text-[10px] text-muted-foreground">{{ busy && message.id === messages[messages.length - 1]?.id ? 'Đang tạo câu trả lời…' : 'Trợ lý AI' }}</span>
            <span v-else-if="message.role === 'assistant' && message.source === 'local'" class="mt-2 block text-[10px] text-muted-foreground">Hướng dẫn tại thiết bị · Không tốn lượt AI</span>
          </div>
        </div>

        <div v-if="messages.length <= 1" class="ml-11 mt-1">
          <p class="mb-3 text-xs text-muted-foreground">Bạn có thể bắt đầu bằng một chủ đề:</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="rounded-xl border px-3 py-2 text-xs hover:bg-muted" :disabled="busy" @click="sendQuickHelp('Hướng dẫn tư thế ngồi khi luyện Morse')">Tư thế ngồi</button>
            <button type="button" class="rounded-xl border px-3 py-2 text-xs hover:bg-muted" :disabled="busy" @click="sendQuickHelp('Cách cầm manip Morse đúng cách')">Cách cầm manip</button>
            <button type="button" class="rounded-xl border px-3 py-2 text-xs hover:bg-muted" :disabled="busy" @click="sendQuickHelp('Giải thích nhịp chấm gạch và khoảng nghỉ Morse')">Nhịp chấm–gạch</button>
          </div>
        </div>
      </div>
    </div>

    <section v-if="exercise" class="max-h-[38vh] shrink-0 overflow-y-auto border-t bg-muted/20 px-4 py-3 sm:px-6" aria-label="Bài luyện Morse">
      <div class="mx-auto max-w-3xl">
        <div class="mb-2 flex items-center justify-between gap-3">
          <div><div class="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Bài luyện tương tác</div><h2 class="text-sm font-semibold">{{ exercise.kind === 'decode' ? 'Nhìn mã, đoán ký tự' : 'Tự gõ mã Morse' }}</h2></div>
          <button type="button" class="grid size-8 shrink-0 place-items-center rounded-md border hover:bg-muted" aria-label="Đóng bài luyện" @click="exercise = null; exerciseFeedback = null"><X class="size-4" /></button>
        </div>
        <div class="mb-2 flex min-h-12 items-center justify-center rounded-xl border bg-background p-2">
          <div v-if="exercise.kind === 'decode'" class="flex min-h-8 items-center justify-center"><MorsePattern :ch="exercise.target" :abbrev="false" compact :label="`Tín hiệu Morse cần giải mã`" /></div>
          <div v-else class="flex items-center gap-4"><span class="font-mono text-2xl font-semibold">{{ exercise.target }}</span><span class="text-xs text-muted-foreground">Nhập chấm “.” và gạch “-”</span></div>
        </div>
        <form class="flex gap-2" @submit.prevent="submitExercise">
          <input v-model="exerciseAnswer" class="min-h-10 min-w-0 flex-1 rounded-lg border bg-background px-3 font-mono text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60" :maxlength="exercise.kind === 'decode' ? 4 : 16" :aria-label="exercise.kind === 'decode' ? 'Nhập ký tự giải mã' : 'Nhập mã Morse'" :placeholder="exercise.kind === 'decode' ? 'Nhập ký tự bạn đoán…' : 'Ví dụ: .-…'" :disabled="Boolean(exerciseFeedback)" autocomplete="off" autocapitalize="characters" />
          <button type="submit" class="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50" :disabled="!exerciseAnswer.trim() || Boolean(exerciseFeedback)"><Check class="size-4" />Kiểm tra</button>
        </form>
        <div v-if="exerciseFeedback" class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background p-2.5 text-xs" role="status"><span>{{ exerciseFeedback.message }}</span><div class="flex flex-wrap items-center gap-3"><button class="font-medium text-primary hover:underline" type="button" @click="continueExercise">Câu tiếp theo</button><button class="font-medium text-primary hover:underline disabled:opacity-40" type="button" :disabled="busy" @click="askAboutExercise">Giải thích với AI</button></div></div>
      </div>
    </section>

    <div class="shrink-0 border-t bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-4" data-guide="chat-composer">
      <div class="mx-auto max-w-3xl">
        <form class="flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-sm" @submit.prevent="sendMessage">
          <textarea id="chat-composer" ref="composer" v-model="draft" rows="1" maxlength="4000" class="max-h-36 min-h-11 min-w-0 flex-1 resize-y rounded-xl bg-transparent px-2.5 py-2 text-sm leading-6 outline-none" placeholder="Hỏi về mã Morse, thao tác manip, tư thế ngồi hoặc bài luyện…" :disabled="busy" @keydown="onComposerKeydown" />
          <button v-if="!busy" type="submit" class="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-40" :disabled="!canSend" aria-label="Gửi tin nhắn"><Send class="size-4" /></button>
          <button v-else type="button" class="grid size-10 shrink-0 place-items-center rounded-xl border hover:bg-muted" aria-label="Dừng tạo câu trả lời" @click="chatEngine.stop()"><X class="size-4" /></button>
        </form>
        <div class="mt-2 flex flex-wrap items-start justify-between gap-2 text-[10px] leading-4 text-muted-foreground"><span><CircleHelp class="mr-1 inline size-3.5 align-[-2px]" />Enter gửi · Shift+Enter xuống dòng. Hướng dẫn cơ bản hoạt động offline.</span><span>{{ draft.length }}/4000</span></div>
        <p v-if="errorMessage" class="mt-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs leading-5" role="alert">{{ errorMessage }} <NuxtLink :to="{ path: '/settings', query: { focus: 'ai-chat' } }" class="font-semibold underline underline-offset-2">Mở Cài đặt AI</NuxtLink></p>
      </div>
    </div>
  </div>
</template>
