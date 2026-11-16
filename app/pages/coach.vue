<script setup lang="ts">
import { ArrowRight, AudioLines, BookOpen, Check, Clock, MessageCircle, RefreshCw, Send, Settings2, Sparkles, Target } from '@lucide/vue'
import type { CoachSnapshot, PracticeStep } from '~/utils/coach'
import { buildCoachSnapshot, buildLocalPracticePlan, buildOfflineExplanation, extractQuestionCharacters, reactionTargetMs, validateAiPlan } from '~/utils/coach'
import { KOCH, normalizeKochFocusCharacters } from '~/utils/morse'
import { buildEffectReport, effectForCoach } from '~/utils/stats'
import { useAiChatSettings } from '~/composables/useAiChatSettings'
import { requestPersonalCoach } from '~/utils/gemini-personal'

useHead({
  title: 'Huấn luyện viên AI của tôi',
  meta: [{ name: 'description', content: 'Phân tích kết quả Morse, hiểu kiểu nhầm và tạo kế hoạch luyện tập cá nhân.' }],
})

const sessions = useSessionsStore()
const settings = useSettingsStore()
const practicePlans = usePracticePlansStore()
const aiChatSettings = useAiChatSettings()
const route = useRoute()
const queryString = (value: unknown) => Array.isArray(value) ? String(value[0] ?? '') : typeof value === 'string' ? value : ''
const queryNumber = (value: unknown, max: number) => { const number = Number(queryString(value)); return Number.isFinite(number) ? Math.max(0, Math.min(max, number)) : 0 }
const reviewAssessment = computed(() => {
  if (queryString(route.query.review) !== '1') return null
  const characters = normalizeKochFocusCharacters(route.query.chars).slice(0, 6)
  const attempts = Math.round(queryNumber(route.query.attempts, 30))
  if (!characters.length || !attempts) return null
  const mistakes = queryString(route.query.mistakes).split(',').slice(0, 8).flatMap((item) => {
    const [target, answer] = item.split(':')
    if (!target || !KOCH.includes(target) || (answer !== 'timeout' && answer && !KOCH.includes(answer))) return []
    return [{ target, answer: answer === 'timeout' ? '' : answer || '' }]
  })
  return { characters, attempts, correct: Math.round(queryNumber(route.query.correct, attempts)), accuracy: Math.round(queryNumber(route.query.accuracy, 100)), avgMs: Math.round(queryNumber(route.query.avgMs, 60_000)), timeouts: Math.round(queryNumber(route.query.timeouts, attempts)), mistakes }
})
const snapshot = computed(() => buildCoachSnapshot(sessions.all, sessions.table))
const localPlan = computed(() => buildLocalPracticePlan(snapshot.value))
const effectSummary = computed(() => effectForCoach(buildEffectReport(sessions.all)))
const question = ref('')
const questionInput = ref<HTMLTextAreaElement | null>(null)
const aiConsent = useAiConsent()
const systemDialog = useSystemDialog()
const aiConsentEnabled = aiConsent.enabled
const localExplanation = ref('')
const aiExplanation = ref('')
const explanationBusy = ref(false)
const planBusy = ref(false)
const planExplanation = ref('')
const aiPlan = ref<PracticeStep[] | null>(null)
const aiPlanFocus = ref<string[]>([])
const notice = ref('')
const aiQuestion = computed(() => question.value.trim() || (reviewAssessment.value ? `Đánh giá kết quả sau khi luyện ${reviewAssessment.value.characters.join(', ')}. Cho biết mức độ tiến bộ, lỗi còn tồn tại và bài kiểm tra tiếp theo nên làm.` : ''))
const questionCharacters = computed(() => extractQuestionCharacters(question.value))
const needsMultiCharacterAi = computed(() => questionCharacters.value.length > 2)

watch(question, (value, previous) => {
  if (value === previous) return
  localExplanation.value = ''
  aiExplanation.value = ''
  notice.value = ''
})

const responseTargetOptions = [15, 20, 25, 30, 40, 45, 60, 65, 75, 90, 100, 125, 150, 180, 200, 250].map(value => ({ value: String(value), label: `${value} chữ/phút` }))
const responseTargetSpeed = ref(Math.max(15, Math.min(250, Math.round(settings.s.gpm * 5))))
const responseTarget = computed(() => reactionTargetMs(responseTargetSpeed.value))
const reactionAssessment = computed(() => {
  const average = snapshot.value.avgReactionMs
  if (average === null) return { label: 'Chưa đủ dữ liệu', class: 'border-border bg-muted/40 text-muted-foreground' }
  if (average <= responseTarget.value) return { label: 'Đạt mục tiêu', class: 'border-emerald-200 bg-emerald-50 text-emerald-800' }
  if (average <= responseTarget.value * 1.5) return { label: 'Đang tiến gần', class: 'border-amber-200 bg-amber-50 text-amber-800' }
  return { label: 'Cần luyện thêm', class: 'border-rose-200 bg-rose-50 text-rose-800' }
})

/** Cặp ký tự được nhắc cụ thể, phục vụ liên kết tới bài luyện Koch tùy chỉnh. */
const suggestedPair = computed(() => {
  if (reviewAssessment.value && !question.value.trim()) {
    const reviewPair = reviewAssessment.value.characters.filter(char => KOCH.includes(char)).slice(0, 2)
    if (reviewPair.length >= 2) return reviewPair
  }
  if (questionCharacters.value.length >= 2) return questionCharacters.value.filter(char => KOCH.includes(char)).slice(0, 2)
  const resultText = aiExplanation.value || localExplanation.value
  const lineChars = [...resultText.matchAll(/^\s*([A-Z0-9])\s*:/gm)].map(match => match[1]!).filter(char => KOCH.includes(char))
  const uniqueLines = [...new Set(lineChars)]
  if (uniqueLines.length >= 2) return uniqueLines.slice(0, 2)
  const confusion = snapshot.value.confusions[0]
  const confusedPair = [confusion?.from || '', confusion?.to || ''].filter(char => KOCH.includes(char))
  if (confusedPair.length >= 2) return confusedPair.slice(0, 2)
  return snapshot.value.weakCharacters.map(item => item.character).filter(char => KOCH.includes(char)).slice(0, 2)
})
const kochPracticeLink = computed(() => `/train/koch?chars=${encodeURIComponent(suggestedPair.value.join(''))}`)
const explanationCharacters = computed(() => questionCharacters.value.length ? questionCharacters.value.slice(0, 6) : suggestedPair.value)

function getAiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const e = error as { statusMessage?: string; message?: string; data?: { statusMessage?: string } }
    const message = e.data?.statusMessage || e.statusMessage || e.message
    if (message && message !== 'Fetch failed') return message
  }
  return fallback
}

const summaryToShare = computed(() => ({
  sessions: snapshot.value.sessions,
  attempts: snapshot.value.attempts,
  accuracy: snapshot.value.accuracy,
  minutes: snapshot.value.minutes,
  avgReactionMs: snapshot.value.avgReactionMs,
  recentSpeed: snapshot.value.recentSpeed,
  weakCharacters: snapshot.value.weakCharacters.slice(0, 6),
  confusions: snapshot.value.confusions.slice(0, 5),
  focusCharacters: snapshot.value.focusCharacters.slice(0, 6),
  // Hiệu quả trước/sau của các ký tự yếu (đã tóm tắt, không định danh); null khi chưa đủ dữ liệu.
  ...(effectSummary.value ? { effect: effectSummary.value } : {}),
}))

function explainOffline() {
  if (reviewAssessment.value && !question.value.trim()) {
    const review = reviewAssessment.value
    const uncertain = review.accuracy >= 90 && review.timeouts === 0 && review.attempts >= 10
      ? 'Kết quả sơ bộ đã đạt ngưỡng 90% và không hết giờ. Hãy kiểm tra lại sau một khoảng nghỉ để xác nhận kỹ năng đã ổn định.'
      : 'Chưa nên xem là đã thành thạo. Hãy luyện riêng những lượt sai rồi làm thêm một ván không bật gợi ý.'
    localExplanation.value = `Kết quả luyện ${review.characters.join(', ')}: đúng ${review.correct}/${review.attempts} lượt (${review.accuracy}%), phản hồi trung bình ${review.avgMs} ms, hết giờ ${review.timeouts} lượt. ${uncertain}`
  } else localExplanation.value = buildOfflineExplanation(question.value, snapshot.value)
  notice.value = 'Đã giải thích bằng dữ liệu trên thiết bị. Không cần mạng.'
}

async function ensureAiConsent(): Promise<boolean> {
  await aiConsent.load()
  if (aiConsent.enabled.value) return true
  const accepted = await systemDialog.confirm({
    title: 'Cho phép gửi dữ liệu tóm tắt sang AI?',
    description: 'Để AI trả lời, ứng dụng sẽ gửi câu hỏi cùng bản tóm tắt tối thiểu gồm thống kê tổng hợp, ký tự đang luyện và một số lượt sai. Không gửi toàn bộ lịch sử hoặc thông tin nhận dạng. Nếu đồng ý, quyền này được bật trên thiết bị và có thể tắt lại trong Cài đặt.',
    confirmText: 'Đồng ý và tiếp tục',
    cancelText: 'Để sau',
  })
  if (!accepted) {
    notice.value = 'Chưa gửi dữ liệu nào. Bạn có thể bật quyền chia sẻ bất cứ lúc nào trong Cài đặt.'
    return false
  }
  aiConsent.setEnabled(true)
  return true
}

async function askAi() {
  if (!aiQuestion.value.trim()) {
    notice.value = 'Hãy nhập câu hỏi trước khi gửi cho AI. Bạn vẫn có thể dùng “Giải thích trên thiết bị” mà không cần nhập câu hỏi.'
    await nextTick()
    questionInput.value?.focus()
    return
  }
  if (!(await ensureAiConsent())) return
  explanationBusy.value = true
  aiExplanation.value = ''
  notice.value = ''
  try {
    const personalKey = aiChatSettings.value.apiKey.trim()
    const response = personalKey
      ? await requestPersonalCoach({
        task: 'explain',
        apiKey: personalKey,
        model: aiChatSettings.value.model,
        maxOutputTokens: aiChatSettings.value.maxOutputTokens,
        question: aiQuestion.value.slice(0, 600),
        snapshot: summaryToShare.value,
        assessment: reviewAssessment.value,
      })
      : await $fetch<{ text: string; model?: string }>('/api/ai/coach', {
        method: 'POST',
        body: { task: 'explain', question: aiQuestion.value.slice(0, 600), snapshot: summaryToShare.value, assessment: reviewAssessment.value, consent: true },
      })
    aiExplanation.value = response.text
    notice.value = personalKey
      ? `Câu trả lời được tạo bằng ${response.model}; key cá nhân không đi qua máy chủ ứng dụng.`
      : `Đã giải thích bằng AI demo (${response.model || 'model mặc định của website'}). Có thể tiếp tục hỏi; áp dụng giới hạn tốc độ chung.`
  } catch (error: unknown) {
    if (!localExplanation.value) explainOffline()
    const fallback = 'Chưa gọi được Gemini. Gợi ý ngoại tuyến vẫn có thể sử dụng.'
    notice.value = `${getAiErrorMessage(error, fallback)} Gợi ý ngoại tuyến vẫn có thể sử dụng.`
  } finally {
    explanationBusy.value = false
  }
}

async function continueWithAiForManyCharacters() {
  await askAi()
}

async function improvePlan() {
  if (!(await ensureAiConsent())) return
  planBusy.value = true
  notice.value = ''
  try {
    const personalKey = aiChatSettings.value.apiKey.trim()
    const response = personalKey
      ? await requestPersonalCoach({
        task: 'plan',
        apiKey: personalKey,
        model: aiChatSettings.value.model,
        maxOutputTokens: aiChatSettings.value.maxOutputTokens,
        snapshot: summaryToShare.value,
      })
      : await $fetch<{ text: string; model?: string }>('/api/ai/coach', {
        method: 'POST',
        body: { task: 'plan', snapshot: summaryToShare.value, consent: true },
      })
    const raw = response.text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    const validated = validateAiPlan(JSON.parse(raw), snapshot.value.focusCharacters)
    if (!validated) throw new Error('Kế hoạch AI không đúng định dạng.')
    aiPlan.value = validated.sessions
    aiPlanFocus.value = validated.focusCharacters
    planExplanation.value = validated.explanation
    notice.value = personalKey
      ? `Kế hoạch được tạo bằng ${response.model}; key cá nhân không đi qua máy chủ ứng dụng.`
      : `Đã tạo kế hoạch bằng AI demo (${response.model || 'model mặc định của website'}). Có thể tạo lại; áp dụng giới hạn tốc độ chung.`
  } catch (error: unknown) {
    aiPlan.value = null
    aiPlanFocus.value = []
    notice.value = `${getAiErrorMessage(error, 'Gemini chưa trả về kế hoạch hợp lệ.')} Kế hoạch ngoại tuyến bên dưới vẫn dùng được.`
  } finally {
    planBusy.value = false
  }
}

function saveCurrentAiPlan() {
  if (!aiPlan.value?.length) return
  const title = `Kế hoạch AI · ${new Date().toLocaleDateString('vi-VN')}`
  practicePlans.saveAiPlan(title, planExplanation.value || `Kế hoạch luyện tập tập trung vào ${aiPlanFocus.value.join(', ') || 'các ký tự cần ôn'}.`, aiPlan.value.map(item => ({
    title: item.title,
    minutes: item.minutes,
    kind: item.kind,
    goal: item.goal,
    focusCharacters: item.focusCharacters,
    waterfall: false,
  })))
  notice.value = 'Đã lưu kế hoạch AI vào mục Bài luyện của tôi. Kế hoạch này là bản chỉ đọc; bạn vẫn có thể tự tạo một lộ trình riêng.'
}

function routeFor(kind: PracticeStep['kind'], focusCharacters: string[] = []) {
  const chars = [...new Set(focusCharacters.map(character => character.toUpperCase()).filter(character => KOCH.includes(character)))].slice(0, 6)
  const query = chars.length ? `?chars=${encodeURIComponent(chars.join(''))}` : ''
  if (kind === 'reflex') return `/reflex${query}`
  if (kind === 'adaptive') return `/train/adaptive${query}`
  return chars.length ? `/train/koch${query}` : '/learn'
}
function labelForKind(kind: PracticeStep['kind']) {
  if (kind === 'reflex') return 'Trò chơi phản xạ'
  if (kind === 'adaptive') return 'Luyện thông minh'
  return 'Học ký hiệu'
}
</script>

<template>
  <div class="flex flex-col gap-6" data-guide="page-root">
    <div data-guide="coach-intro">
      <LayoutPageHead title="Huấn luyện viên của tôi"
        desc="Hiểu kết quả, phân biệt ký tự hay nhầm và tạo kế hoạch luyện vừa sức. Phân tích cơ bản chạy ngay trên thiết bị; AI trực tuyến là tùy chọn.">
        <div class="flex flex-wrap gap-2">
          <NuxtLink to="/plans"
            class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium no-underline hover:bg-muted">
            <BookOpen class="size-4" />Bài luyện của tôi
          </NuxtLink>
          <NuxtLink to="/chat"
            class="inline-flex items-center gap-2 rounded-lg border bg-primary px-3 py-2 text-sm font-medium text-primary-foreground no-underline hover:opacity-90">
            <MessageCircle class="size-4" />Chatbot luyện Morse
          </NuxtLink>
        </div>
      </LayoutPageHead>
    </div>

    <section v-if="reviewAssessment" class="rounded-xl border border-primary/30 bg-primary/[.035] p-4" role="status">
      <div class="flex items-start gap-3"><span
          class="grid size-9 shrink-0 place-items-center rounded-lg border bg-background">
          <Target class="size-4" />
        </span>
        <div class="min-w-0 flex-1"><b class="text-sm">Đánh giá sau bài luyện tập trung</b>
          <p class="mt-1 text-sm leading-5 text-muted-foreground">Ký tự: <span class="font-mono text-foreground">{{
            reviewAssessment.characters.join(' · ') }}</span>. Đúng {{ reviewAssessment.correct }}/{{
                reviewAssessment.attempts }} lượt ({{ reviewAssessment.accuracy }}%), phản hồi trung bình {{
              reviewAssessment.avgMs }} ms, hết giờ {{ reviewAssessment.timeouts }} lượt.</p>
          <p v-if="reviewAssessment.mistakes.length" class="mt-2 text-xs text-muted-foreground">Lượt sai gần đây: {{
            reviewAssessment.mistakes.map(row => `${row.target}→${row.answer || 'hết giờ'}`).join(' · ')}}</p>
          <p class="mt-2 text-xs text-muted-foreground">Bạn có thể để ô câu hỏi trống để AI tự đánh giá số liệu này,
            hoặc nhập câu hỏi cụ thể bên dưới.</p>
        </div>
      </div>
    </section>

    <section class="rounded-xl border bg-card p-4 sm:p-5" data-guide="coach-progress">
      <div class="mb-4 flex items-start gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-lg border bg-muted/50">
          <Target class="size-5" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="eyebrow">GIAI ĐOẠN 01</div>
          <h2 class="mt-1 text-lg font-semibold tracking-tight">Phân tích tiến bộ trên thiết bị</h2>
          <p class="mt-1 text-sm text-muted-foreground">Thống kê từ các buổi luyện gần đây, không gửi dữ liệu ra ngoài.
          </p>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="rounded-lg border p-3">
          <div class="text-xs text-muted-foreground">Buổi luyện · 45 ngày</div>
          <div class="mt-1 font-mono text-2xl font-semibold">{{ snapshot.sessions }}</div>
        </div>
        <div class="rounded-lg border p-3">
          <div class="text-xs text-muted-foreground">Lượt trả lời</div>
          <div class="mt-1 font-mono text-2xl font-semibold">{{ snapshot.attempts }}</div>
        </div>
        <div class="rounded-lg border p-3">
          <div class="text-xs text-muted-foreground">Độ chính xác</div>
          <div class="mt-1 font-mono text-2xl font-semibold">{{ snapshot.accuracy === null ? '—' :
            `${snapshot.accuracy}%` }}</div>
        </div>
        <div class="rounded-lg border p-3">
          <div class="text-xs text-muted-foreground">Phản hồi trung bình</div>
          <div class="mt-1 font-mono text-2xl font-semibold">{{ snapshot.avgReactionMs === null ? '—' :
            `${snapshot.avgReactionMs} ms` }}</div>
          <div class="mt-1 text-xs text-muted-foreground">Thời gian phản hồi sau khi nghe xong tín hiệu.</div>
        </div>
      </div>
      <div class="mt-3 rounded-lg border bg-muted/20 p-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2"><b class="text-sm">Mục tiêu phản hồi theo tốc độ</b><span
              class="rounded-full border px-2 py-0.5 text-[10px]" :class="reactionAssessment.class">{{
                reactionAssessment.label }}</span></div>
          <p class="mt-1 text-xs leading-5 text-muted-foreground">Ngưỡng tham chiếu được tính theo tốc độ bạn chọn, tối
            thiểu 1,5 giây. Đây là mục tiêu luyện tập, không phải tiêu chuẩn tuyệt đối.</p>
          <p class="mt-1 text-sm">Mục tiêu: <b class="font-mono">≤ {{ responseTarget.toLocaleString('vi-VN') }} ms</b>
          </p>
        </div>
        <div class="mt-3 w-full shrink-0 sm:mt-0 sm:max-w-[190px]"><label class="mb-1.5 block text-xs font-medium"
            for="coach-target-speed">Tốc độ tham chiếu</label><Select id="coach-target-speed"
            :model-value="String(responseTargetSpeed)" :options="responseTargetOptions"
            aria-label="Tốc độ tham chiếu cho mục tiêu phản hồi"
            @update:model-value="responseTargetSpeed = Number($event)" /></div>
      </div>
      <div class="mt-5 grid items-start gap-5 md:grid-cols-2">
        <div>
          <h3 class="mb-2 text-sm font-semibold">Ký tự cần ôn</h3>
          <div v-if="snapshot.weakCharacters.length" class="flex flex-wrap gap-2">
            <div v-for="item in snapshot.weakCharacters" :key="item.character"
              class="flex min-w-0 items-center gap-3 rounded-lg border px-3 py-2.5">
              <b class="font-mono text-lg">{{ item.character }}</b>
              <MorsePattern :ch="item.character" :abbrev="settings.s.abbrev" compact preview
                :label="`Mã Morse của ký tự ${item.character}`" /><span
                class="ml-auto whitespace-nowrap rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px]">{{
                  item.accuracy }}% · {{ item.samples }} lượt</span>
            </div>
          </div>
          <p v-else-if="snapshot.attempts" class="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">Chưa ghi
            nhận ký tự nào dưới ngưỡng 90%. Hãy làm một bài nghe trộn để kiểm tra lại trước khi kết luận.</p>
          <p v-else class="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">Chưa có dữ liệu luyện tập. Hãy bắt
            đầu bằng 10 lượt phản xạ ở tốc độ 15 chữ/phút.</p>
          <p v-if="snapshot.weakCharacters.length" class="mt-2 text-xs text-muted-foreground">Ưu tiên ký tự dưới 90%; ký
            tự mới có ít lượt sai là tín hiệu sơ bộ, cần luyện thêm để xác nhận.</p>
        </div>
        <div>
          <h3 class="mb-2 text-sm font-semibold">Các cặp ký tự từng nhầm</h3>
          <div v-if="snapshot.confusions.length" class="flex flex-col gap-2">
            <div v-for="item in snapshot.confusions" :key="`${item.from}-${item.to}`"
              class="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm">
              <span class="inline-flex items-center gap-2 font-mono font-semibold"><span>{{ item.from }}</span>
                <MorsePattern :ch="item.from" :abbrev="settings.s.abbrev" compact preview
                  :label="`Mã Morse của ký tự ${item.from}`" />
                <ArrowRight class="size-3.5 text-muted-foreground" /><span>{{ item.to }}</span>
                <MorsePattern :ch="item.to" :abbrev="settings.s.abbrev" compact preview
                  :label="`Mã Morse của ký tự ${item.to}`" />
              </span><span class="ml-auto font-mono text-xs text-muted-foreground">×{{ item.count }}</span>
            </div>
          </div>
          <p v-else class="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">Chưa ghi nhận cặp nhầm lặp lại. Kết
            quả sẽ xuất hiện khi có các lượt trả lời sai.</p>
        </div>
      </div>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p class="max-w-2xl text-xs leading-5 text-muted-foreground">{{ snapshot.attempts ? `Bạn đã luyện
          ${snapshot.minutes} phút trong các buổi gần đây${snapshot.recentSpeed ? `, tốc độ trung bình
          ${snapshot.recentSpeed} chữ/phút` : ''}.` :
          'Dữ liệu thống kê được lưu cục bộ. Bạn có thể bắt đầu mà không cần đăng nhập.' }}</p>
        <NuxtLink to="/progress"
          class="inline-flex items-center gap-1.5 text-sm font-medium no-underline hover:underline">Xem lịch sử
          <ArrowRight class="size-4" />
        </NuxtLink>
      </div>
    </section>

    <section class="rounded-xl border bg-card p-4 sm:p-5" data-guide="coach-explain">
      <div class="mb-4 flex items-start gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-lg border bg-muted/50">
          <MessageCircle class="size-5" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="eyebrow">GIAI ĐOẠN 02</div>
          <h2 class="mt-1 text-lg font-semibold tracking-tight">Giải thích lỗi và cách sửa</h2>
          <p class="mt-1 text-sm text-muted-foreground">Có thể hỏi về một cặp ký tự, hoặc lấy giải thích dựa trên thống
            kê ngoại tuyến.</p>
        </div>
      </div>
      <label class="mb-2 block text-sm font-medium" for="coach-question">Bạn muốn hiểu điều gì?</label>
      <textarea id="coach-question" ref="questionInput" v-model="question" rows="3" maxlength="600"
        class="w-full resize-y rounded-lg border bg-background px-3 py-2.5 text-sm leading-6 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
        placeholder="Ví dụ: Vì sao tôi hay nhầm S với H?" aria-describedby="coach-question-hint" />
      <p id="coach-question-hint" class="-mt-1 text-xs text-muted-foreground">Nhập câu hỏi của bạn. Ví dụ chỉ là gợi ý
        và sẽ biến mất khi bạn bắt đầu nhập.</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button"
          class="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition hover:bg-muted"
          @click="explainOffline">
          <BookOpen class="size-4" />Giải thích trên thiết bị
        </button>
        <button type="button"
          class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="explanationBusy" @click="askAi">
          <Send class="size-4" />{{ explanationBusy ? 'Đang hỏi AI…' : reviewAssessment && !question.trim() ?
            'Đánh giá bằng AI' : 'Hỏi AI' }}
        </button>
      </div>
      <div v-if="localExplanation" class="mt-4 rounded-lg border bg-muted/30 p-4" role="status" aria-live="polite">
        <div class="mb-2 flex flex-wrap items-center gap-2"><b class="text-sm">Gợi ý ngoại tuyến</b><span
            class="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">TRÊN THIẾT BỊ</span></div>
        <p class="whitespace-pre-line text-sm leading-6">{{ localExplanation }}</p>
        <div v-if="suggestedPair.length >= 2" class="mt-3 flex flex-wrap gap-3 border-t pt-3">
          <div v-for="character in suggestedPair" :key="`local-${character}`"
            class="inline-flex items-center gap-2 rounded-md bg-background px-2.5 py-2"><b class="font-mono text-sm">{{
              character }}</b>
            <MorsePattern :ch="character" :abbrev="settings.s.abbrev" compact preview
              :label="`Mã Morse của ký tự ${character}`" />
          </div>
        </div>
        <div v-if="needsMultiCharacterAi && !aiExplanation"
          class="mt-4 flex flex-col gap-2 rounded-lg border border-primary/25 bg-primary/[.035] p-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-xs leading-5 text-muted-foreground">Giải thích trên thiết bị chỉ so sánh một cặp mỗi lần. Để
            phân tích đủ {{ questionCharacters.length }} ký tự và các kiểu nhầm giữa chúng, hãy chuyển yêu cầu này sang
            AI.</p>
          <button type="button"
            class="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            @click="continueWithAiForManyCharacters">
            <Send class="size-4" />Phân tích đủ bằng AI
          </button>
        </div>
        <div v-if="suggestedPair.length >= 2"
          class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <p class="text-xs leading-5 text-muted-foreground">Luyện riêng cặp ký tự này để phân biệt nhịp tín hiệu.</p>
          <NuxtLink :to="kochPracticeLink"
            class="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-semibold no-underline transition hover:bg-muted">
            <AudioLines class="size-4" />Luyện tập Koch {{ suggestedPair.join(' và ') }}
          </NuxtLink>
        </div>
      </div>
      <div v-if="aiExplanation" class="mt-4 rounded-lg border border-primary/30 bg-primary/[.035] p-4" role="status"
        aria-live="polite">
        <div class="mb-2 flex flex-wrap items-center gap-2"><b class="text-sm">Trợ lý AI</b><span
            class="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">AI</span></div>
        <p class="whitespace-pre-line text-sm leading-6">{{ aiExplanation }}</p>
        <div v-if="explanationCharacters.length" class="mt-3 flex flex-wrap gap-3 border-t pt-3">
          <div v-for="character in explanationCharacters" :key="`ai-${character}`"
            class="inline-flex items-center gap-2 rounded-md bg-background px-2.5 py-2"><b class="font-mono text-sm">{{
              character }}</b>
            <MorsePattern :ch="character" :abbrev="settings.s.abbrev" compact preview
              :label="`Mã Morse của ký tự ${character}`" />
          </div>
        </div>
        <div v-if="suggestedPair.length >= 2"
          class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <p class="text-xs leading-5 text-muted-foreground">Luyện riêng cặp ký tự này để phân biệt nhịp tín hiệu.</p>
          <NuxtLink :to="kochPracticeLink"
            class="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground no-underline transition hover:opacity-90">
            <AudioLines class="size-4" />Luyện tập Koch {{ suggestedPair.join(' và ') }}
          </NuxtLink>
        </div>
      </div>
      <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p class="max-w-2xl text-xs leading-5 text-muted-foreground">{{ aiConsentEnabled ?
          'Quyền chia sẻ AI đang bật trên thiết bị này.' : 'Quyền chia sẻ AI đang tắt; chưa có dữ liệu nào được gửi.' }}
          Khi yêu cầu AI, ứng dụng
          sẽ hỏi xác nhận nếu cần bật quyền.</p>
        <NuxtLink :to="{ path: '/settings', query: { focus: 'ai-consent' } }"
          class="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground no-underline hover:bg-muted">
          <Settings2 class="size-4" />Quản lý quyền AI
          <ArrowRight class="size-4" />
        </NuxtLink>
      </div>
    </section>

    <section class="rounded-xl border bg-card p-4 sm:p-5" data-guide="coach-plan">
      <div class="mb-4 flex items-start gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-lg border bg-muted/50">
          <Sparkles class="size-5" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="eyebrow">GIAI ĐOẠN 03</div>
          <h2 class="mt-1 text-lg font-semibold tracking-tight">Kế hoạch luyện tập thích ứng</h2>
          <p class="mt-1 text-sm text-muted-foreground">Kế hoạch nền luôn tạo được ngoại tuyến; AI có thể cá nhân hóa
            thêm từ bản tóm tắt bạn đồng ý chia sẻ.</p>
        </div>
      </div>
      <div v-if="aiPlan?.length" class="mb-4 rounded-lg border border-primary/30 bg-primary/[0.035] p-4">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2"><b class="text-sm">Kế hoạch AI đề xuất</b><span
              class="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">ĐÃ KIỂM TRA ĐỊNH DẠNG</span>
          </div><Button size="sm" variant="outline" @click="saveCurrentAiPlan">
            <Check class="size-4" />Lưu vào Bài luyện của tôi
          </Button>
        </div>
        <p v-if="planExplanation" class="mb-3 text-sm leading-6 text-muted-foreground">{{ planExplanation }}</p>
        <div class="flex flex-col gap-2">
          <div v-for="(item, index) in aiPlan" :key="`${item.kind}-${index}`"
            class="flex items-start gap-3 rounded-lg border bg-card p-3"><span
              class="grid size-7 shrink-0 place-items-center rounded-full bg-muted font-mono text-xs">{{ index + 1
              }}</span>
            <div class="min-w-0 flex-1"><b class="text-sm">{{ item.title }}</b>
              <p class="mt-1 text-xs leading-5 text-muted-foreground">{{ item.goal }}</p>
              <div class="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground"><span>{{
                item.minutes }} phút</span><span>·</span><span>{{ labelForKind(item.kind) }}</span><span
                  v-if="item.focusCharacters.length">· {{ item.focusCharacters.join(' ') }}</span></div>
              <NuxtLink :to="routeFor(item.kind, item.focusCharacters)"
                class="mt-2 inline-flex items-center gap-1 text-xs font-medium no-underline hover:underline">Bắt đầu
                <ArrowRight class="size-3.5" />
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="mb-4 flex flex-col gap-3">
        <div v-for="(item, index) in localPlan" :key="`${item.kind}-${index}`"
          class="flex items-start gap-3 rounded-lg border p-3"><span
            class="grid size-7 shrink-0 place-items-center rounded-full bg-muted font-mono text-xs">{{ index + 1
            }}</span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center justify-between gap-2"><b class="text-sm">{{ item.title }}</b><span
                class="font-mono text-xs text-muted-foreground">{{ item.minutes }} phút</span></div>
            <p class="mt-1 text-sm leading-5 text-muted-foreground">{{ item.goal }}</p>
            <div class="mt-2 flex flex-wrap items-center gap-2"><span class="text-[11px] text-muted-foreground">{{
              labelForKind(item.kind) }}</span><span v-if="item.focusCharacters.length"
                class="rounded-md bg-muted px-2 py-1 font-mono text-[11px]">{{ item.focusCharacters.join(' · ')
                }}</span></div>
            <NuxtLink :to="routeFor(item.kind, item.focusCharacters)"
              class="mt-2 inline-flex items-center gap-1 text-xs font-medium no-underline hover:underline">Bắt đầu
              <ArrowRight class="size-3.5" />
            </NuxtLink>
          </div>
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p class="max-w-xl text-xs leading-5 text-muted-foreground">Ưu tiên độ chính xác trước tốc độ. Mỗi bài 1–10
          phút; đường dẫn chỉ dùng các chức năng thực sự có trong ứng dụng.</p>
        <button type="button"
          class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="planBusy" @click="improvePlan">
          <RefreshCw class="size-4" :class="{ 'animate-spin': planBusy }" />{{ planBusy ? 'Đang cá nhân hóa…' :
            'Tối ưu kế hoạch bằng AI' }}
        </button>
      </div>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p class="max-w-2xl text-xs leading-5 text-muted-foreground">{{ aiConsentEnabled ?
          'Quyền chia sẻ AI đang bật trên thiết bị này.' : 'Quyền chia sẻ AI đang tắt; chưa có dữ liệu nào được gửi.' }}
          Khi yêu cầu AI, ứng dụng
          sẽ hỏi xác nhận nếu cần bật quyền.</p>
        <NuxtLink :to="{ path: '/settings', query: { focus: 'ai-consent' } }"
          class="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground no-underline hover:bg-muted">
          <Settings2 class="size-4" />Quản lý quyền AI
          <ArrowRight class="size-4" />
        </NuxtLink>
      </div>
    </section>

    <p v-if="notice" class="rounded-lg border bg-muted/30 px-3 py-2 text-xs leading-5 text-muted-foreground"
      role="status" aria-live="polite">{{ notice }}</p>
    <div class="flex items-start gap-3 rounded-lg border border-dashed p-4 text-xs leading-5 text-muted-foreground">
      <Clock class="mt-0.5 size-4 shrink-0" />
      <p>Phân tích và kế hoạch nền hoạt động ngoại tuyến. AI demo có tối đa 20 lượt trong 24 giờ cho mỗi địa chỉ mạng,
        dùng chung giữa chatbot, giải thích, kế hoạch và nhận xét luyện phát; Google có thể áp dụng quota riêng. Key
        demo chỉ nằm ở máy chủ. Khi nhập key cá nhân tại Cài đặt, các chức năng AI dùng key đó và mở khóa lựa chọn
        model/giới hạn đầu ra. Ứng dụng không gửi key cá nhân qua máy chủ Morse Personal và vẫn dùng bảng mã chuẩn để
        chấm Morse.</p>
    </div>
  </div>
</template>
