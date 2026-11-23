<script setup lang="ts">
import { ArrowRight, Check, Headphones, Minus, Plus, Settings2, Sparkles, Volume2, X } from '@lucide/vue'
import { buildTimeline, DIGITS, LETTERS, MORSE, normalizeKochFocusCharacters, patternOf, PUNCT } from '~/utils/morse'
import { characterCadenceSeconds } from '~/utils/morse/reflex-timing'
import { toPlayOpts } from '~/utils/audio'
import type { ReflexReview, Timeline } from '~/types'

type ReflexMode = 'fixed' | 'adaptive'
type ReflexPhase = 'ready' | 'listening' | 'answering' | 'feedback' | 'finished'
type ReflexCategory = 'letters' | 'digits' | 'symbols'
interface ReflexAnswer { target: string; answer: string; correct: boolean; ms: number; cpm: number; abbrev: boolean; reviewedAt: number; timedOut?: boolean }
interface MobileKeyboardRow { label: string; chars: string[]; compact?: boolean; rowClass?: string }

useHead({ title: 'Trò chơi phản xạ Morse' })
const settings = useSettingsStore()
const sessions = useSessionsStore()
const player = useMorsePlayer()
const isMobile = useMobile(760)
const route = useRoute()
const mode = ref<ReflexMode>('fixed')
const MIN_SPEED = 15
const MAX_SPEED = 180
const baseSpeed = ref(15)
const currentSpeed = ref(15)
const questionSpeed = ref(15)
const roundsSetting = ref(20)
const roundsPerGame = ref(20)
const reflexStep = ref(5)
const roundsOptions = [
  { value: '10', label: '10 lượt · Nhanh' },
  { value: '20', label: '20 lượt · Tiêu chuẩn' },
  { value: '30', label: '30 lượt · Sức bền' },
]
const reflexSteps = [1, 5, 10, 25]
const countdownEnabled = ref(true)
const countdownMode = ref<'auto' | 'custom'>('auto')
const customCountdownSeconds = ref(5)
const currentCountdownLimitSeconds = ref(0)
const countdownRemainingMs = ref(0)
const countdownOptions = [3, 5, 8, 10, 15, 20].map(value => ({ value: String(value), label: `${value} giây` }))
const countdownReferenceSpeed = computed(() => active.value ? questionSpeed.value : baseSpeed.value)
const countdownAutoSeconds = computed(() => {
  const speed = Math.max(MIN_SPEED, countdownReferenceSpeed.value)
  return Math.max(0.3, Math.min(8, characterCadenceSeconds(target.value || 'E', speed, questionAbbrev.value)))
})
const countdownLimitSeconds = computed(() => countdownMode.value === 'auto' ? countdownAutoSeconds.value : customCountdownSeconds.value)
const countdownPercent = computed(() => currentCountdownLimitSeconds.value > 0 ? Math.max(0, Math.min(100, countdownRemainingMs.value / (currentCountdownLimitSeconds.value * 1000) * 100)) : 0)
const focusedCharacters = computed(() => normalizeKochFocusCharacters(route.query.chars))
const isFocusedPractice = computed(() => focusedCharacters.value.length > 0)
const focusHasDigits = computed(() => focusedCharacters.value.some(character => /\d/.test(character)))
const activeMistakeIndex = ref<number | null>(null)
const activeMistake = computed(() => { const index = activeMistakeIndex.value; const row = index === null ? null : answers.value[index]; return row && !row.correct ? { index: index!, row } : null })
const categoryOptions = [
  { id: 'letters', label: 'Chữ cái', desc: 'A–Z' },
  { id: 'digits', label: 'Chữ số', desc: '0–9' },
  { id: 'symbols', label: 'Ký hiệu', desc: 'Dấu câu' },
] as const
const categories = reactive<Record<ReflexCategory, boolean>>({ letters: true, digits: false, symbols: false })
const showMorseHint = ref(false)
const phase = ref<ReflexPhase>('ready')
const active = ref(false)
const focusMode = ref(false)
const focusActionPulse = ref(false)
let focusPulseTimer: ReturnType<typeof setTimeout> | undefined
function pulseFocusAction() {
  focusActionPulse.value = true
  if (focusPulseTimer) clearTimeout(focusPulseTimer)
  focusPulseTimer = setTimeout(() => { focusActionPulse.value = false; focusPulseTimer = undefined }, 2600)
}

const mobileSettingsOpen = ref(false)
const mobileSettingsPanel = ref<HTMLElement | null>(null)
const {
  dragging: mobileSettingsDragging,
  entered: mobileSettingsEntered,
  closing: mobileSettingsClosing,
  panelStyle: mobileSettingsPanelStyle,
  onPointerDown: onMobileSettingsPointerDown,
  onPointerMove: onMobileSettingsPointerMove,
  onPointerUp: onMobileSettingsPointerUp,
  onPointerCancel: onMobileSettingsPointerCancel,
  dismiss: dismissMobileSettings,
} = useBottomSheetDrag({
  open: mobileSettingsOpen,
  panel: mobileSettingsPanel,
  dismiss: () => { mobileSettingsOpen.value = false },
  backdropOpacity: .16,
  breakpoint: 760,
  settleDuration: 340,
})
const transcriptEl = ref<HTMLElement | null>(null)
const questionTimeline = ref<Timeline | null>(null)
const target = ref('')
const questionAbbrev = ref(false)
const feedback = ref<{ text: string; detail: string; correct: boolean } | null>(null)
const answers = ref<ReflexAnswer[]>([])
const streak = ref(0)
const bestStreak = ref(0)
const startedAt = ref(0)
const responseStartedAt = ref(0)
const avgResponse = computed(() => { const responded = answers.value.filter(row => !row.timedOut); return responded.length ? Math.round(responded.reduce((sum, row) => sum + row.ms, 0) / responded.length) : 0 })
const accuracy = computed(() => answers.value.length ? Math.round(answers.value.filter(row => row.correct).length / answers.value.length * 100) : 0)
const progress = computed(() => Math.min(100, answers.value.length / roundsPerGame.value * 100))
const roundLabel = computed(() => active.value ? `Lượt ${Math.min(answers.value.length + 1, roundsPerGame.value)} / ${roundsPerGame.value}` : `${roundsPerGame.value} lượt`)
const categoryCount = computed(() => Object.values(categories).filter(Boolean).length)
const characterPool = computed(() => focusedCharacters.value.length ? focusedCharacters.value : [
  ...(categories.letters ? LETTERS : []),
  ...(categories.digits ? DIGITS : []),
  ...(categories.symbols ? PUNCT : []),
])
const rawHintPattern = computed(() => patternOf(target.value, questionAbbrev.value) || '')
const canShowHint = computed(() => showMorseHint.value && (phase.value === 'listening' || phase.value === 'answering'))
const visibleHintCount = computed(() => {
  if (!canShowHint.value) return 0
  if (phase.value !== 'listening') return rawHintPattern.value.length
  const elapsed = player.elapsed.value
  const events = questionTimeline.value?.events || []
  let count = 0
  for (const event of events) { if (elapsed >= event.s) count++; else break }
  return Math.min(rawHintPattern.value.length, count)
})
const letterRows = ['QWERTYUIOP'.split(''), 'ASDFGHJKL'.split(''), 'ZXCVBNM'.split('')]
const reflexStyle = computed(() => ({ '--reflex-dock-height': isMobile.value ? '40dvh' : '0px' } as Record<string, string>))
const mobileKeyboardRows = computed<MobileKeyboardRow[]>(() => {
  const rows: MobileKeyboardRow[] = []
  if (focusedCharacters.value.length) {
    const focusLetters = focusedCharacters.value.filter(character => /^[A-Z]$/.test(character))
    const focusDigits = focusedCharacters.value.filter(character => /^[0-9]$/.test(character))
    const focusSymbols = focusedCharacters.value.filter(character => PUNCT.includes(character))
    if (focusLetters.length) {
      letterRows.forEach((row, index) => {
        const chars = row.filter(character => focusLetters.includes(character))
        if (chars.length) rows.push({ label: index === 0 ? 'Chữ cái đang ôn' : '', chars, rowClass: ['is-alpha-top', 'is-alpha-middle', 'is-alpha-bottom'][index] })
      })
    }
    if (focusDigits.length) rows.push({ label: 'Chữ số đang ôn', chars: focusDigits, compact: true })
    if (focusSymbols.length) rows.push({ label: 'Ký hiệu đang ôn', chars: focusSymbols, compact: true })
    return rows
  }
  if (categories.letters) {
    rows.push({ label: 'Chữ cái', chars: letterRows[0]!, rowClass: 'is-alpha-top' }, { label: '', chars: letterRows[1]!, rowClass: 'is-alpha-middle' }, { label: '', chars: letterRows[2]!, rowClass: 'is-alpha-bottom' })
  }
  if (categories.digits) rows.push({ label: 'Chữ số', chars: DIGITS, compact: true })
  if (categories.symbols) rows.push({ label: 'Ký hiệu', chars: PUNCT, compact: true })
  return rows
})
const mobileKeyboardIsCompact = computed(() => mobileKeyboardRows.value.length <= 3)
const mobileKeyboardIsSingleRow = computed(() => mobileKeyboardRows.value.length === 1)

watch(() => answers.value.length, async () => {
  await nextTick()
  if (transcriptEl.value) transcriptEl.value.scrollTop = transcriptEl.value.scrollHeight
})

let nextTimer: ReturnType<typeof setTimeout> | undefined
let countdownTimer: ReturnType<typeof setInterval> | undefined
let countdownDeadline = 0
let saved = false

function boundedSpeed(n: number) { return Math.max(MIN_SPEED, Math.min(MAX_SPEED, n)) }
function clearAnswerCountdown() {
  if (countdownTimer) clearInterval(countdownTimer)
  countdownTimer = undefined
  countdownRemainingMs.value = 0
}
function startAnswerCountdown() {
  clearAnswerCountdown()
  if (!countdownEnabled.value || !active.value || phase.value !== 'answering') return
  currentCountdownLimitSeconds.value = countdownLimitSeconds.value
  countdownRemainingMs.value = currentCountdownLimitSeconds.value * 1000
  countdownDeadline = performance.now() + countdownRemainingMs.value
  countdownTimer = setInterval(() => {
    const remaining = Math.max(0, countdownDeadline - performance.now())
    countdownRemainingMs.value = remaining
    if (remaining <= 0) {
      if (countdownTimer) clearInterval(countdownTimer)
      countdownTimer = undefined
      answer('', true)
    }
  }, 50)
}
function morseText(character: string, abbrev = settings.s.abbrev) {
  return (patternOf(character, abbrev) || '').split('').map(mark => mark === '.' ? '·' : '—').join(' ')
}
function mistakeReason(row: ReflexAnswer) {
  if (row.timedOut || !row.answer) return `Hết thời gian trước khi trả lời. Tín hiệu đúng là ${row.target} (${morseText(row.target, row.abbrev)}).`
  const expected = patternOf(row.target, row.abbrev) || ''
  const chosen = patternOf(row.answer, row.abbrev) || ''
  let firstDiff = 0
  while (firstDiff < expected.length && firstDiff < chosen.length && expected[firstDiff] === chosen[firstDiff]) firstDiff++
  if (expected.length === chosen.length && firstDiff === expected.length) return 'Hai ký tự có mã giống nhau; kiểm tra lại xem bạn có bấm nhầm phím không.'
  if (firstDiff === Math.min(expected.length, chosen.length)) {
    return `Mã ${row.target} có ${expected.length} dấu, còn mã ${row.answer} có ${chosen.length}. Khác biệt nằm ở phần cuối: ${row.target} là ${morseText(row.target, row.abbrev)}; ${row.answer} là ${morseText(row.answer, row.abbrev)}.`
  }
  return `Hai mã bắt đầu khác nhau từ dấu thứ ${firstDiff + 1}. ${row.target}: ${morseText(row.target, row.abbrev)}; ${row.answer}: ${morseText(row.answer, row.abbrev)}. Hãy nghe lại và so sánh vị trí chấm/gạch này.`
}
const missedAnswers = computed(() => answers.value.filter(row => !row.correct))
const reflexAiPrompt = computed(() => {
  const timeouts = answers.value.filter(row => row.timedOut).length
  const mistakes = missedAnswers.value.slice(0, 10).map(row => `${row.target}→${row.answer || 'hết giờ'}`).join(', ')
  return `Nhận xét ván phản xạ vừa rồi của mình: đúng ${answers.value.filter(row => row.correct).length}/${answers.value.length} (${accuracy.value}%), phản xạ trung bình ${avgResponse.value} ms, hết giờ ${timeouts} lần, chuỗi đúng tốt nhất ${bestStreak.value}${mistakes ? `; các lượt sai (đáp án→mình chọn): ${mistakes}` : ''}. Mình nên cải thiện thế nào?`
})
useAiPageContext(() => phase.value === 'finished' && answers.value.length
  ? { data: { mode: mode.value, answered: answers.value.length, accuracyPercent: accuracy.value, avgResponseMs: avgResponse.value, bestStreak: bestStreak.value }, suggestions: ['Nhận xét ván phản xạ vừa rồi'] }
  : { data: { mode: mode.value } })
const mistakeSummary = computed(() => missedAnswers.value.slice(0, 8).map(row => `${row.target}:${row.answer || 'timeout'}`).join(','))
const assessmentLink = computed(() => ({ path: '/coach', query: { review: '1', chars: focusedCharacters.value.join(''), attempts: String(answers.value.length), correct: String(answers.value.filter(row => row.correct).length), accuracy: String(accuracy.value), avgMs: String(avgResponse.value), timeouts: String(answers.value.filter(row => row.timedOut).length), mistakes: mistakeSummary.value } }))
function dismissMistake() { activeMistakeIndex.value = null }
function selectMistake(index: number) {
  const row = answers.value[index]
  if (row && !row.correct) activeMistakeIndex.value = index
}
function clearCharacterFocus() { navigateTo('/reflex') }
watch([countdownEnabled, countdownMode, customCountdownSeconds], () => {
  if (!active.value || phase.value !== 'answering') return
  if (countdownEnabled.value) startAnswerCountdown()
  else clearAnswerCountdown()
})
function setMode(nextMode: ReflexMode) {
  mode.value = nextMode
  currentSpeed.value = nextMode === 'fixed' ? baseSpeed.value : Math.max(baseSpeed.value, currentSpeed.value)
}
function setBaseSpeed(value: number) {
  const parsed = Number(value)
  baseSpeed.value = boundedSpeed(Math.round(Number.isFinite(parsed) ? parsed : MIN_SPEED))
  if (!active.value || mode.value === 'fixed') currentSpeed.value = baseSpeed.value
  else currentSpeed.value = Math.max(baseSpeed.value, currentSpeed.value)
}
function toggleCategory(category: ReflexCategory) {
  if (categories[category] && categoryCount.value === 1) return
  categories[category] = !categories[category]
}

function playCurrentSignal() {
  if (!active.value || !target.value) return
  clearAnswerCountdown()
  player.stop()
  phase.value = 'listening'
  questionSpeed.value = currentSpeed.value
  // Chụp tùy chọn số tắt cho lượt này để gợi ý và giải thích không đổi giữa chừng.
  questionAbbrev.value = settings.s.abbrev
  const timeline = buildTimeline(target.value, { cpm: questionSpeed.value, charSpace: 1, wordSpace: 1, abbrev: questionAbbrev.value })
  questionTimeline.value = timeline
  const opts = toPlayOpts({ ...settings.s, profile: 'clean', noiseVol: 0, pitchJitter: 0, distortion: 0, randomize: false })
  void player.play(timeline, opts, () => {
    if (!active.value) return
    phase.value = 'answering'
    responseStartedAt.value = performance.now()
    startAnswerCountdown()
  })
}

function playRound() {
  if (!active.value) return
  clearTimeout(nextTimer)
  clearAnswerCountdown()
  player.stop()
  feedback.value = null
  activeMistakeIndex.value = null
  const pool = characterPool.value.length ? characterPool.value : LETTERS
  target.value = pool[Math.floor(Math.random() * pool.length)]!
  currentSpeed.value = mode.value === 'fixed' ? baseSpeed.value : boundedSpeed(currentSpeed.value)
  playCurrentSignal()
}

function onSpeedInput(event: Event) {
  setBaseSpeed((event.target as HTMLInputElement).valueAsNumber)
}
function onSpeedChange(event: Event) {
  setBaseSpeed((event.target as HTMLInputElement).valueAsNumber)
}
function adjustBaseSpeed(direction: -1 | 1) {
  setBaseSpeed(baseSpeed.value + direction * reflexStep.value)
}
function toggleFocus() {
  focusMode.value = !focusMode.value
  mobileSettingsOpen.value = false
}

watch(focusMode, (focused) => {
  if (import.meta.client) document.body.classList.toggle('reflex-focus-active', focused)
}, { flush: 'post' })

function startGame() {
  focusMode.value = true
  mobileSettingsOpen.value = false
  clearTimeout(nextTimer)
  player.stop()
  answers.value = []
  roundsPerGame.value = roundsSetting.value
  feedback.value = null
  activeMistakeIndex.value = null
  streak.value = 0
  bestStreak.value = 0
  currentSpeed.value = baseSpeed.value
  saved = false
  startedAt.value = performance.now()
  active.value = true
  playRound()
}

function answer(character: string, timedOut = false) {
  if (!active.value || phase.value !== 'answering') return
  const answerChar = timedOut ? '' : character.toUpperCase()
  if (!timedOut && (!characterPool.value.includes(answerChar) || !MORSE[answerChar])) return
  const ms = timedOut ? (currentCountdownLimitSeconds.value || countdownLimitSeconds.value) * 1000 : Math.max(0, Math.round(performance.now() - responseStartedAt.value))
  clearAnswerCountdown()
  const correct = !timedOut && answerChar === target.value
  answers.value.push({ target: target.value, answer: answerChar, correct, ms, cpm: questionSpeed.value, abbrev: questionAbbrev.value, reviewedAt: Date.now(), timedOut })

  if (correct) {
    streak.value++
    bestStreak.value = Math.max(bestStreak.value, streak.value)
  } else streak.value = 0

  if (mode.value === 'adaptive') {
    if (correct && ms <= 1300) currentSpeed.value = Math.min(MAX_SPEED, currentSpeed.value + 3)
    else if (correct && ms <= 2200) currentSpeed.value = Math.min(MAX_SPEED, currentSpeed.value + 1)
    else if (!correct || ms > 3500) currentSpeed.value = Math.max(baseSpeed.value, currentSpeed.value - 2)
  }

  feedback.value = correct
    ? { text: 'Chính xác', detail: `${ms.toLocaleString('vi-VN')} ms${mode.value === 'adaptive' ? ` · lượt sau ${currentSpeed.value} chữ/phút` : ''}`, correct: true }
    : timedOut
      ? { text: 'Hết giờ', detail: `Đáp án là ${target.value} · hết ${Math.round(ms / 1000)} giây`, correct: false }
      : { text: 'Chưa đúng', detail: `Bạn chọn ${answerChar}, tín hiệu đúng là ${target.value} · ${ms.toLocaleString('vi-VN')} ms`, correct: false }
  // Chỉ mở giải thích khi người dùng chủ động chạm/di chuột vào ký tự sai.
  phase.value = 'feedback'
  if (answers.value.length >= roundsPerGame.value) nextTimer = setTimeout(finishGame, 900)
  else nextTimer = setTimeout(playRound, 800)
}

function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
  const element = event.target as HTMLElement | null
  if (element && (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) || element.closest('[role="combobox"], [role="listbox"]'))) return
  if (phase.value !== 'answering' || !active.value || event.key.length !== 1) return
  const key = event.key.toUpperCase()
  if (characterPool.value.includes(key) && MORSE[key]) {
    event.preventDefault()
    answer(key)
  }
}

function finishGame() {
  clearTimeout(nextTimer)
  clearAnswerCountdown()
  player.stop()
  active.value = false
  phase.value = 'finished'
  pulseFocusAction()
  if (!answers.value.length || saved) return
  const stats = { per: {} as Record<string, [number, number]>, conf: {} as Record<string, Record<string, number>>, correct: 0, wrong: 0, missed: 0, extra: 0, n: answers.value.length, acc: 0 }
  for (const row of answers.value) {
    const per = stats.per[row.target] ||= [0, 0]
    per[0]++
    if (row.correct) { per[1]++; stats.correct++ }
    else if (row.timedOut || !row.answer) stats.missed++
    else { stats.wrong++; const confusions = stats.conf[row.target] ||= {}; confusions[row.answer] = (confusions[row.answer] || 0) + 1 }
  }
  stats.acc = stats.n ? stats.correct / stats.n : 0
  const avgCpm = Math.round(answers.value.reduce((sum, row) => sum + row.cpm, 0) / answers.value.length)
  const reflexReviews: ReflexReview[] = answers.value.map(row => ({
    character: row.target,
    correct: row.correct,
    latencyMs: row.ms,
    cpm: row.cpm,
    at: row.reviewedAt,
  }))
  sessions.record({
    mode: `reflex-${mode.value}`,
    cpm: avgCpm,
    groups: answers.value.length,
    sec: Math.max(1, Math.round((performance.now() - startedAt.value) / 1000)),
    profile: 'clean',
    avgMs: avgResponse.value,
    reflexReviews,
    ...stats,
  })
  saved = true
}
function stopGame() {
  if (!active.value) return
  finishGame()
}

function onGlobalFocusExit() {
  if (!focusMode.value) return
  focusMode.value = false
  mobileSettingsOpen.value = false
}
onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('morse:exit-focus', onGlobalFocusExit)
  document.body.classList.toggle('reflex-focus-active', focusMode.value)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('morse:exit-focus', onGlobalFocusExit)
  document.body.classList.remove('reflex-focus-active')
  clearTimeout(nextTimer)
  clearAnswerCountdown()
  if (focusPulseTimer) clearTimeout(focusPulseTimer)
  if (active.value) finishGame()
  else player.stop()
})
</script>

<template>
  <div class="reflex-page flex flex-col gap-6" :class="{ 'is-focus-mode': focusMode, 'is-playing': active, 'is-mobile-playing': isMobile && active, 'is-mobile-settings-open': mobileSettingsOpen }" :style="reflexStyle">
    <header class="reflex-page-header flex flex-wrap items-end justify-between gap-4 border-b pb-5" data-guide="reflex-intro">
      <div class="min-w-0">
        <div class="eyebrow mb-2">LUYỆN TẬP CÁ NHÂN / PHẢN XẠ</div>
        <h1 class="text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.06em]">Trò chơi phản xạ<span class="text-muted-foreground"> Morse.</span></h1>
        <p class="mt-3 max-w-[64ch] text-sm leading-6 text-muted-foreground">Nghe tín hiệu rồi trả lời ngay bằng bàn phím. Khi đã quen, thử tăng tốc theo nhịp phản xạ của chính bạn.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span v-if="active" class="reflex-header-round mr-1 text-xs font-mono tabular-nums text-muted-foreground">{{ roundLabel }}</span>
        <MorseTransportControls v-if="active" :state="'playing'" mode="player" size="sm" stop-label="Kết thúc ván" @stop="stopGame" />
        <Button v-if="isMobile && focusMode" variant="outline" size="sm" @click="mobileSettingsOpen = !mobileSettingsOpen"><Settings2 class="size-3.5" />{{ mobileSettingsOpen ? 'Ẩn thiết lập' : 'Thiết lập' }}</Button>
        <Button variant="outline" size="sm" :class="{ 'focus-completion-pulse': focusActionPulse }" @click="toggleFocus">{{ focusMode ? 'Thu gọn' : 'Mở rộng màn chơi' }}</Button>
        <NuxtLink to="/progress" class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground no-underline hover:text-foreground">Tiến bộ <ArrowRight class="size-4" /></NuxtLink>
      </div>
    </header>

    <div v-if="isFocusedPractice && !active" class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/[.035] px-3 py-2.5 text-sm"><span><b>Bài luyện tập trung:</b> <span class="font-mono">{{ focusedCharacters.join(' · ') }}</span></span><button type="button" class="text-xs font-medium text-primary underline-offset-4 hover:underline" @click="clearCharacterFocus">Bỏ giới hạn ký tự</button></div>
    <div class="reflex-layout grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_310px]" :class="{ 'is-focused': focusMode }">
      <section class="reflex-arena flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card" data-guide="reflex-arena">
        <div class="reflex-arena-toolbar flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 max-sm:px-3">
          <div class="flex items-center gap-2 text-sm font-medium"><span class="size-2 rounded-full" :class="active ? 'animate-pulse bg-primary' : 'bg-border'" />{{ active ? 'Đang chơi' : phase === 'finished' ? 'Đã kết thúc' : 'Sẵn sàng' }}</div>
          <div class="flex items-center gap-3 text-xs text-muted-foreground"><span>{{ mode === 'fixed' ? 'Tốc độ cố định' : 'Tốc độ thích ứng' }}</span><span class="font-mono tabular-nums">{{ roundLabel }}</span></div>
        </div>

        <div class="reflex-stage flex min-h-[350px] flex-1 flex-col items-center justify-center gap-4 px-5 py-6 text-center max-sm:min-h-[300px]" :class="{ 'has-correct-feedback': feedback?.correct && phase === 'feedback', 'has-wrong-feedback': feedback && !feedback.correct && phase === 'feedback' }">
          <div class="reflex-signal" :class="{ 'is-playing': phase === 'listening', 'is-ready': phase === 'answering' }" aria-hidden="true">
            <span v-for="n in 17" :key="n" :style="{ '--bar': `${8 + ((n * 17) % 30)}px`, '--delay': `${n * -45}ms` }" />
          </div>
          <div class="reflex-question">
            <div class="eyebrow justify-center">{{ phase === 'listening' ? 'ĐANG PHÁT TÍN HIỆU' : phase === 'answering' ? 'BẠN NGHE ĐƯỢC KÝ TỰ NÀO?' : phase === 'feedback' ? 'KẾT QUẢ LƯỢT VỪA RỒI' : phase === 'finished' ? 'VÁN ĐÃ KẾT THÚC' : 'SẴN SÀNG BẮT ĐẦU' }}</div>
            <div v-if="phase === 'feedback' || phase === 'finished'" class="reflex-target font-mono" :class="{ 'is-correct': feedback?.correct, 'is-wrong': feedback && !feedback.correct }">{{ target }}</div>
            <div v-else class="reflex-target reflex-target-empty" aria-hidden="true"></div>
            <p class="min-h-5 text-sm text-muted-foreground">{{ phase === 'listening' ? 'Lắng nghe đến hết tín hiệu…' : phase === 'answering' ? 'Nhấn phím tương ứng ngay khi nhận ra ký tự.' : feedback?.detail || (phase === 'finished' ? 'Kết quả đã lưu vào Tiến bộ của tôi.' : 'Mỗi lượt chỉ cần nhận ra một ký tự.') }}</p>
            <div v-if="phase === 'answering' && countdownEnabled" class="reflex-countdown" role="timer" aria-live="off"><div class="flex items-center justify-between gap-2 text-[11px]"><span>Thời gian còn lại</span><b class="font-mono tabular-nums">{{ (countdownRemainingMs / 1000).toFixed(1) }} giây</b></div><div class="reflex-countdown-track"><div :style="{ width: `${countdownPercent}%` }" /></div></div>
            <div v-if="canShowHint" class="reflex-hint" aria-live="polite">
              <span>GỢI Ý MÃ MORSE</span>
              <MorsePattern v-if="visibleHintCount" :ch="target" :abbrev="questionAbbrev" :count="visibleHintCount" big preview label="Gợi ý mã Morse đang phát" />
              <span v-else class="reflex-hint-wait" aria-label="Đang chờ tín hiệu">···</span>
            </div>
          </div>

          <div class="reflex-stage-stats grid w-full max-w-[460px] grid-cols-3 gap-2">
            <div class="rounded-lg border bg-background px-3 py-2.5 text-left"><div class="eyebrow">TỐC ĐỘ</div><div class="mt-1 font-mono text-xl font-semibold tabular-nums">{{ currentSpeed }}<span class="ml-1 text-[10px] font-normal text-muted-foreground">chữ/phút</span></div></div>
            <div class="rounded-lg border bg-background px-3 py-2.5 text-left"><div class="eyebrow">ĐỘ CHÍNH XÁC</div><div class="mt-1 font-mono text-xl font-semibold tabular-nums">{{ accuracy }}<span class="ml-0.5 text-[10px] font-normal text-muted-foreground">%</span></div></div>
            <div class="rounded-lg border bg-background px-3 py-2.5 text-left"><div class="eyebrow">CHUỖI ĐÚNG</div><div class="mt-1 font-mono text-xl font-semibold tabular-nums">{{ streak }}</div></div>
          </div>
          <div class="reflex-progress w-full max-w-[460px]">
            <div class="mb-2 flex items-center justify-between text-[11px] text-muted-foreground"><span>Tiến trình ván</span><span class="font-mono tabular-nums">{{ Math.min(answers.length, roundsPerGame) }} / {{ roundsPerGame }}</span></div>
            <div class="h-1.5 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-foreground transition-[width] duration-500" :style="{ width: `${progress}%` }" /></div>
          </div>

          <div v-if="phase === 'ready' || phase === 'finished'" class="reflex-primary-action flex min-h-10 flex-wrap justify-center gap-2" data-guide="reflex-start">
            <MorseTransportControls :state="phase === 'finished' ? 'finished' : 'idle'" size="lg" start-label="Bắt đầu phát" restart-label="Chơi lại" @start="startGame" />
            <NuxtLink v-if="phase === 'finished' && isFocusedPractice" :to="assessmentLink" class="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold no-underline hover:bg-muted"><Sparkles class="size-4" />Đánh giá lộ trình với AI</NuxtLink>
          </div>
          <div v-else-if="phase === 'listening'" class="inline-flex items-center gap-2 text-xs text-muted-foreground"><span class="size-1.5 animate-pulse rounded-full bg-primary" />Đang phát tín hiệu…</div>
          <div v-else-if="phase === 'feedback' && feedback" class="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs" :class="feedback.correct ? 'border-success/35 bg-success/5 text-success' : 'border-destructive/30 bg-destructive/5 text-destructive'"><Check v-if="feedback.correct" class="size-3.5" /><X v-else class="size-3.5" />{{ feedback.text }}</div>
        </div>

        <section class="reflex-receiver" aria-label="Bản điện đã thu" data-guide="reflex-receiver">
          <div class="reflex-receiver-head">
            <div><div class="eyebrow">BẢN ĐIỆN ĐANG THU</div><div class="mt-1 text-sm font-semibold">Ký tự đã nhận</div></div>
            <span class="font-mono text-[10px] text-muted-foreground">{{ answers.length }} / {{ roundsPerGame }}</span>
          </div>
          <div ref="transcriptEl" class="reflex-receiver-paper">
            <div v-if="!answers.length" class="reflex-receiver-text"><span class="reflex-receiver-placeholder">Ký tự nhận được sẽ xuất hiện ở đây.</span></div>
            <div v-else class="reflex-receiver-text" aria-live="polite" aria-relevant="additions text">
              <button v-for="(row, index) in answers" :key="`${index}-${row.answer || 'timeout'}`" type="button" class="reflex-receiver-char" :class="{ 'is-wrong': !row.correct, 'is-selected': activeMistakeIndex === index }" :title="row.correct ? `Đúng · ${row.ms} ms` : `Bạn nhập ${row.answer || 'hết giờ'}, tín hiệu là ${row.target} · bấm để xem vì sao`" :aria-label="row.correct ? `Lượt ${index + 1}, đúng ${row.answer}` : `Lượt ${index + 1}, bạn nhập ${row.answer || 'hết giờ'}, đáp án ${row.target}. Bấm để xem giải thích`" @mouseenter="selectMistake(index)" @focus="selectMistake(index)" @click="selectMistake(index)">{{ row.answer || '×' }}</button>
              <span v-if="active" class="inline-block h-6 w-px self-center bg-foreground/70 animate-pulse" aria-hidden="true" />
            </div>
          </div>
          <div class="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted-foreground"><span>THEO THỨ TỰ TRẢ LỜI</span><span>{{ answers.filter(row => !row.correct).length }} sai</span></div>
        </section>
        <div v-if="activeMistake" class="reflex-error-detail" role="status" aria-live="polite"><div class="flex items-start justify-between gap-3"><div><div class="eyebrow">GIẢI THÍCH LƯỢT SAI {{ activeMistake.index + 1 }}</div><p class="mt-1 text-sm">Bạn chọn <b>{{ activeMistake.row.answer || 'Hết giờ' }}</b>; tín hiệu đúng là <b>{{ activeMistake.row.target }}</b>.</p></div><button type="button" class="rounded-md p-1 text-muted-foreground hover:bg-muted" aria-label="Đóng giải thích" @click="dismissMistake"><X class="size-4" /></button></div><p class="mt-2 text-xs leading-5 text-muted-foreground">{{ mistakeReason(activeMistake.row) }}</p><div class="mt-3 grid grid-cols-2 gap-3"><div class="rounded-md bg-background/80 p-2"><span class="text-[10px] text-muted-foreground">MÃ ĐÚNG · {{ activeMistake.row.target }}</span><MorsePattern :ch="activeMistake.row.target" :abbrev="activeMistake.row.abbrev" big preview /></div><div class="rounded-md bg-background/80 p-2"><span class="text-[10px] text-muted-foreground">MÃ BẠN CHỌN · {{ activeMistake.row.answer || '—' }}</span><MorsePattern v-if="activeMistake.row.answer && MORSE[activeMistake.row.answer]" :ch="activeMistake.row.answer" :abbrev="activeMistake.row.abbrev" big preview /><span v-else class="mt-2 block text-xs text-muted-foreground">Không có ký tự được nhập.</span></div></div></div>
      </section>

      <aside
        v-if="!isMobile || !focusMode || mobileSettingsOpen"
        ref="mobileSettingsPanel"
        class="reflex-aside flex min-w-0 flex-col gap-4"
        :class="{ 'reflex-mobile-settings-open': isMobile && focusMode && mobileSettingsOpen, 'is-sheet-entered': mobileSettingsEntered, 'is-sheet-dragging': mobileSettingsDragging, 'is-sheet-dismissing': mobileSettingsClosing }"
        :style="isMobile && focusMode && mobileSettingsOpen ? mobileSettingsPanelStyle : undefined"
      >
        <button
          v-if="isMobile && focusMode"
          type="button"
          class="sheet-drag-handle-hit reflex-settings-drag-handle"
          aria-label="Kéo xuống để đóng thiết lập; nhấn Enter để đóng"
          @pointerdown="onMobileSettingsPointerDown"
          @pointermove="onMobileSettingsPointerMove"
          @pointerup="onMobileSettingsPointerUp"
          @pointercancel="onMobileSettingsPointerCancel"
          @keydown.enter.prevent="dismissMobileSettings()"
          @keydown.space.prevent="dismissMobileSettings()"
        ><span class="sheet-drag-handle" aria-hidden="true" /></button>
        <div v-if="isMobile && focusMode" class="flex items-center justify-between gap-3"><b class="text-sm">Thiết lập trò chơi</b><Button variant="ghost" size="sm" @click="dismissMobileSettings()">Đóng <X class="size-3.5" /></Button></div>
        <Card class="reflex-settings-card" data-guide="reflex-settings">
          <CardHeader><CardTitle>Chế độ chơi</CardTitle><CardDescription>Chọn loại tín hiệu và tốc độ phù hợp.</CardDescription></CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="grid grid-cols-2 gap-2">
              <button type="button" class="reflex-mode" :class="{ 'is-active': mode === 'fixed' }" :aria-pressed="mode === 'fixed'" @click="setMode('fixed')"><Volume2 class="size-4" /><b>Cố định</b><span>Tốc độ giữ nguyên</span></button>
              <button type="button" class="reflex-mode" :class="{ 'is-active': mode === 'adaptive' }" :aria-pressed="mode === 'adaptive'" @click="setMode('adaptive')"><Sparkles class="size-4" /><b>Thích ứng</b><span>Tăng theo phản xạ</span></button>
            </div>

            <div class="flex flex-col gap-2">
              <div class="text-sm font-medium">Tốc độ bắt đầu</div>
              <div class="speed-field-controls">
                <div class="speed-number-stepper">
                  <button type="button" class="speed-nudge" :disabled="baseSpeed <= MIN_SPEED" aria-label="Giảm tốc độ" title="Giảm tốc độ" @click="adjustBaseSpeed(-1)"><Minus class="size-3.5" /></button>
                  <input id="reflex-speed" :value="baseSpeed" type="number" :min="MIN_SPEED" :max="MAX_SPEED" step="1" inputmode="numeric" class="speed-number-input" aria-label="Tốc độ bắt đầu, chữ/phút" @change="onSpeedChange" @keydown.enter.prevent="onSpeedChange($event)" />
                  <span class="speed-unit">chữ/phút</span>
                  <button type="button" class="speed-nudge" :disabled="baseSpeed >= MAX_SPEED" aria-label="Tăng tốc độ" title="Tăng tốc độ" @click="adjustBaseSpeed(1)"><Plus class="size-3.5" /></button>
                </div>
                <div class="speed-step-options" aria-label="Bước nhảy tốc độ"><span>Bước</span><button v-for="amount in reflexSteps" :key="amount" type="button" :aria-pressed="reflexStep === amount" :class="{ 'is-selected': reflexStep === amount }" @click="reflexStep = amount">{{ amount }}</button></div>
              </div>
              <input :value="baseSpeed" type="range" :min="MIN_SPEED" :max="MAX_SPEED" step="1" class="range" :style="{ '--pct': `${((baseSpeed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * 100}%` }" aria-label="Tốc độ bắt đầu" @input="onSpeedInput" />
              <div class="flex justify-between text-[10px] text-muted-foreground"><span>15 chữ/phút</span><span>180 chữ/phút</span></div>
            </div>

            <div v-if="isFocusedPractice" class="flex flex-col gap-2 rounded-lg border border-primary/25 bg-primary/[.035] p-3"><div class="text-sm font-semibold">Ký tự của lộ trình</div><div class="flex flex-wrap gap-1.5"><span v-for="character in focusedCharacters" :key="character" class="rounded-md border bg-background px-2 py-1 font-mono text-xs">{{ character }}</span></div><p class="text-[11px] leading-4 text-muted-foreground">Mọi lượt chỉ lấy từ nhóm ký tự này để kiểm tra đúng mục tiêu luyện tập.</p><button type="button" class="self-start text-xs font-medium text-primary underline-offset-4 hover:underline" :disabled="active" @click="clearCharacterFocus">Bỏ giới hạn ký tự</button></div>
            <div v-else class="flex flex-col gap-2">
              <div class="text-sm font-medium">Loại ký tự</div>
              <div class="grid grid-cols-3 gap-1.5">
                <button v-for="item in categoryOptions" :key="item.id" type="button" class="reflex-category" :class="{ 'is-active': categories[item.id] }" :aria-pressed="categories[item.id]" :disabled="active" @click="toggleCategory(item.id)">
                  <span class="reflex-category-check"><Check v-if="categories[item.id]" class="size-3.5" /></span><span class="flex-1 text-left"><b>{{ item.label }}</b><small>{{ item.desc }}</small></span>
                </button>
              </div>
              <p class="text-[11px] leading-4 text-muted-foreground">Đang chọn {{ characterPool.length }} ký tự. {{ active ? 'Đổi loại ký tự từ ván kế tiếp.' : 'Có thể bật nhiều loại cùng lúc.' }}</p>
            </div>
            <SwitchRow v-if="categories.digits || focusHasDigits" label="Phát số tắt" hint="Chỉ rút gọn mã 0–9; thay đổi sẽ áp dụng từ lượt tiếp theo." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />

            <div class="flex flex-col gap-3 rounded-lg border p-3"><div class="flex items-center justify-between gap-3"><span class="min-w-0"><b class="block text-sm font-medium">Đếm ngược trả lời</b><small class="mt-0.5 block text-xs leading-4 text-muted-foreground">Hết giờ sẽ ghi nhận lượt bỏ lỡ và hiện đáp án.</small></span><button type="button" role="switch" class="reflex-hint-switch" :class="{ 'is-on': countdownEnabled }" :aria-checked="countdownEnabled" aria-label="Bật đếm ngược trả lời" @click="countdownEnabled = !countdownEnabled"><span /></button></div><div v-if="countdownEnabled" class="flex flex-col gap-2"><div class="grid grid-cols-2 gap-1 rounded-lg bg-muted/70 p-1"><button type="button" class="rounded-md px-2 py-2 text-xs font-medium" :class="countdownMode === 'auto' ? 'bg-background shadow-sm' : 'text-muted-foreground'" :aria-pressed="countdownMode === 'auto'" @click="countdownMode = 'auto'">Theo tốc độ</button><button type="button" class="rounded-md px-2 py-2 text-xs font-medium" :class="countdownMode === 'custom' ? 'bg-background shadow-sm' : 'text-muted-foreground'" :aria-pressed="countdownMode === 'custom'" @click="countdownMode = 'custom'">Tùy chỉnh</button></div><Select v-if="countdownMode === 'custom'" :model-value="String(customCountdownSeconds)" :options="countdownOptions" aria-label="Số giây đếm ngược" @update:model-value="customCountdownSeconds = Number($event)" /><p v-else class="text-[11px] leading-4 text-muted-foreground">Theo đúng khoảng nghỉ giữa hai ký tự của bộ phát Morse: 3 đơn vị theo tốc độ hiện tại. Ví dụ 15 chữ/phút dùng cùng khoảng cách mà bản điện thực tế đặt giữa hai ký tự.</p></div></div>

            <div class="flex items-center justify-between gap-3 rounded-lg border p-3">
              <span class="min-w-0"><b class="block text-sm font-medium">Gợi ý mã Morse</b><small class="mt-0.5 block text-xs leading-4 text-muted-foreground">Hiện chấm và gạch trong lúc nghe.</small></span>
              <button type="button" role="switch" class="reflex-hint-switch" :class="{ 'is-on': showMorseHint }" :aria-checked="showMorseHint" aria-label="Bật gợi ý mã Morse" @click="showMorseHint = !showMorseHint"><span /></button>
            </div>

            <label class="flex flex-col gap-2 text-sm font-medium">Số lượt mỗi ván
              <Select :model-value="String(roundsSetting)" :options="roundsOptions" aria-label="Số lượt mỗi ván" @update:model-value="roundsSetting = Number($event)" />
            </label>
            <p v-if="active" class="text-[10px] leading-4 text-muted-foreground">Đổi chế độ, tốc độ hoặc loại ký tự ngay trong ván. Số lượt mới áp dụng từ ván tiếp theo.</p>
            <div class="border-t pt-3 text-xs leading-5 text-muted-foreground">
              <p v-if="mode === 'fixed'">Tín hiệu giữ ở {{ baseSpeed }} chữ/phút. Phù hợp để ghi nhớ âm thanh của từng ký tự.</p>
              <p v-else>Tăng tốc khi bạn trả lời nhanh và đúng; giảm nhẹ khi sai hoặc phản hồi chậm. Tốc độ không thấp hơn 15 chữ/phút.</p>
            </div>
          </CardContent>
        </Card>

        <Card v-if="phase === 'finished'">
          <CardHeader><CardTitle>Kết quả ván chơi</CardTitle><CardDescription>Kết quả đã lưu trong tiến bộ cá nhân.</CardDescription></CardHeader>
          <CardContent class="grid grid-cols-2 gap-3">
            <div class="rounded-lg border p-3"><div class="eyebrow">TRẢ LỜI ĐÚNG</div><div class="mt-1 font-mono text-2xl font-semibold">{{ answers.filter(a => a.correct).length }}<span class="text-xs text-muted-foreground"> / {{ answers.length }}</span></div></div>
            <div class="rounded-lg border p-3"><div class="eyebrow">PHẢN XẠ TRUNG BÌNH</div><div class="mt-1 font-mono text-2xl font-semibold">{{ avgResponse }}<span class="text-xs text-muted-foreground"> ms</span></div></div>
            <div class="col-span-2 flex items-center justify-between border-t pt-3 text-sm"><span class="text-muted-foreground">Chuỗi đúng tốt nhất</span><b class="font-mono">{{ bestStreak }}</b></div>
            <AiAskButton class="col-span-2" :prompt="reflexAiPrompt" label="Hỏi AI nhận xét ván chơi" size="default" />
            <NuxtLink to="/progress" class="col-span-2 inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium no-underline transition-colors hover:bg-muted">Xem tiến bộ <ArrowRight class="size-4" /></NuxtLink>
          </CardContent>
        </Card>

        <div class="rounded-lg border border-dashed p-4 text-xs leading-5 text-muted-foreground"><div class="mb-2 flex items-center gap-2 font-medium text-foreground"><Headphones class="size-4" />Cách chơi</div><p>1. Nghe trọn tín hiệu.</p><p>2. Nhấn ngay phím tương ứng.</p><p>3. Chọn chế độ thích ứng khi đã quen.</p><p v-if="isMobile">Trên điện thoại, dùng bàn phím ngay trong vùng chơi.</p></div>
      </aside>
    </div>

    <div v-if="isMobile && active && !mobileSettingsOpen" class="reflex-mobile-dock" aria-label="Bàn phím trả lời">
      <div class="reflex-dock-heading"><span>{{ phase === 'answering' ? 'Chạm ký tự bạn vừa nghe' : phase === 'listening' ? 'Đang phát tín hiệu' : 'Chuẩn bị lượt tiếp theo' }}</span><span class="font-mono">{{ characterPool.length }} ký tự</span></div>
      <div class="reflex-mobile-keyboard" :class="{ 'is-enabled': phase === 'answering', 'has-few-rows': mobileKeyboardIsCompact, 'has-single-row': mobileKeyboardIsSingleRow }">
        <div v-for="(row, rowIndex) in mobileKeyboardRows" :key="`${row.label}-${rowIndex}`" class="reflex-keyboard-group">
          <div v-if="row.label" class="reflex-keyboard-label">{{ row.label }}</div>
          <div class="reflex-keyboard-row" :class="[row.rowClass, { 'is-compact-row': row.compact }]">
            <button v-for="character in row.chars" :key="character" type="button" :disabled="phase !== 'answering'" class="reflex-key" @pointerdown.prevent="answer(character)">{{ character }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
