<script setup lang="ts">
import { ArrowLeft, ArrowRight, Check, CircleAlert, ShieldCheck, Trophy } from '@lucide/vue'
import type { AlignResult } from '~/types'
import { buildTimeline, DIGITS, LETTERS } from '~/utils/morse'
import { toPlayOpts } from '~/utils/audio'
import { makeExamSequence, scoreExamResponses, type ExamResponse } from '~/utils/stats'
import { alignSummary, EXAM_AI_LOCK, weakFromAlign } from '~/utils/ai-prompts'
import { gradeLabel } from '~/config/grading'
import type { AssignmentStart, PendingAssignment, SubmitResult } from '~/composables/useExamAssignments'

type ExamMode = 'basic' | 'advanced'
type ExamStage = 'letters' | 'digits'
type ExamState = 'ready' | 'playing' | 'answering' | 'between' | 'paused' | 'letters-complete' | 'finished'
interface ExamCell { index: number; answer: string; target: string; correct: boolean; current: boolean; entering: boolean }

const route = useRoute()
const mode = computed<ExamMode>(() => String(route.params.mode) === 'advanced' ? 'advanced' : 'basic')
if (!['basic', 'advanced'].includes(String(route.params.mode))) await navigateTo('/exam', { replace: true })

useHead({ title: computed(() => mode.value === 'basic' ? 'Thi Morse cơ bản' : 'Thi Morse nâng cao') })
const settings = useSettingsStore()
const sessions = useSessionsStore()
const player = useMorsePlayer()
const isMobile = useMobile(760)
const QUESTIONS_PER_STAGE = 30
const speedConfig = computed(() => mode.value === 'basic'
  ? { min: 15, max: 45, initial: 15, label: 'Thi cơ bản' }
  : { min: 45, max: 250, initial: 65, label: 'Thi nâng cao' })
const speed = ref(speedConfig.value.initial)
const speedStep = ref(5)
const speedSteps = [1, 5, 10, 25]
const animatedEntry = ref(true)
const stage = ref<ExamStage>('letters')
const state = ref<ExamState>('ready')
const focusMode = ref(false)
const letterTargets = ref<string[]>([])
const digitTargets = ref<string[]>([])
const letterResponses = ref<ExamResponse[]>([])
const digitResponses = ref<ExamResponse[]>([])
const animationCell = ref<string | null>(null)
const responseStartedAt = ref(0)
const startedAt = ref(0)
const pausedFrom = ref<ExamState>('playing')
let nextTimer: ReturnType<typeof setTimeout> | undefined
let animationTimer: ReturnType<typeof setTimeout> | undefined
let saved = false

// ---- Bài kiểm tra do cán bộ giao (?assignment=<id>): đề và tốc độ do server quyết định, server chấm lại.
const assignments = useExamAssignments()
const assignmentId = computed(() => typeof route.query.assignment === 'string' ? route.query.assignment : '')
const assignInfo = ref<PendingAssignment | null>(null)
const assigned = ref<AssignmentStart | null>(null)
const assignResult = ref<SubmitResult | null>(null)
const assignQueued = ref(false)
const assignError = ref('')
const assignBusy = ref(false)
const blurCount = ref(0)
async function loadAssignment() {
  assignError.value = ''
  if (!assignmentId.value) { assignInfo.value = null; return }
  assignments.activeAssignment.value = assignmentId.value
  await assignments.refresh()
  assignInfo.value = assignments.pending.value.find(a => a.id === assignmentId.value) ?? null
  if (!assignInfo.value?.exam) { assignError.value = 'Bài kiểm tra không còn mở hoặc bạn đã nộp bài.'; return }
  if (assignInfo.value.exam.mode !== mode.value) { await navigateTo({ path: `/exam/${assignInfo.value.exam.mode}`, query: { assignment: assignmentId.value } }, { replace: true }); return }
  speed.value = assignInfo.value.exam.speed
}
function onExamBlur() { if (assigned.value && ['playing', 'answering', 'between'].includes(state.value)) blurCount.value++ }

const currentTargets = computed(() => stage.value === 'letters' ? letterTargets.value : digitTargets.value)
const currentResponses = computed(() => stage.value === 'letters' ? letterResponses.value : digitResponses.value)
const currentTarget = computed(() => currentTargets.value[currentResponses.value.length] || '')
const currentIndex = computed(() => currentResponses.value.length)
const isActive = computed(() => ['playing', 'answering', 'between', 'paused'].includes(state.value))
const isRunning = computed(() => ['playing', 'answering', 'between', 'paused'].includes(state.value))
const isCorrectStageComplete = computed(() => state.value === 'letters-complete')
const totalAnswered = computed(() => letterResponses.value.length + digitResponses.value.length)
const stageProgress = computed(() => Math.round(currentResponses.value.length / QUESTIONS_PER_STAGE * 100))
const allResponses = computed(() => [...letterResponses.value, ...digitResponses.value])
const metrics = computed<AlignResult>(() => scoreExamResponses(allResponses.value))
const letterMetrics = computed(() => scoreExamResponses(letterResponses.value))
const digitMetrics = computed(() => scoreExamResponses(digitResponses.value))
// AI ở mọi trang: khóa trong lúc thi; sau khi xong thì trợ lý thấy kết quả để nhận xét.
const examAiPrompt = computed(() => `Nhận xét bài thi ${mode.value === 'basic' ? 'cơ bản' : 'nâng cao'} vừa rồi của mình ở tốc độ ${speed.value} chữ/phút: ${alignSummary(metrics.value)}; chữ cái đúng ${Math.round(letterMetrics.value.acc * 100)}%, chữ số đúng ${Math.round(digitMetrics.value.acc * 100)}%. Mình nên luyện gì tiếp?`)
useAiPageContext(() => state.value === 'finished'
  ? { data: { exam: mode.value, speed: speed.value, accuracyPercent: Math.round(metrics.value.acc * 100), lettersPercent: Math.round(letterMetrics.value.acc * 100), digitsPercent: Math.round(digitMetrics.value.acc * 100), weak: weakFromAlign(metrics.value) }, suggestions: ['Nhận xét bài thi vừa rồi của mình'] }
  : state.value === 'ready' ? {} : { locked: EXAM_AI_LOCK })
const avgResponse = computed(() => allResponses.value.length ? Math.round(allResponses.value.reduce((total, item) => total + (item.responseMs || 0), 0) / allResponses.value.length) : 0)
const rowIndices = [1, 2, 3, 4, 5, 6]
const keyboardRows = computed(() => stage.value === 'letters'
  ? [{ chars: 'QWERTYUIOP'.split(''), kind: 'letters-top' }, { chars: 'ASDFGHJKL'.split(''), kind: 'letters-middle' }, { chars: 'ZXCVBNM'.split(''), kind: 'letters-bottom' }]
  : [{ chars: '12345'.split(''), kind: 'digits-top' }, { chars: '67890'.split(''), kind: 'digits-bottom' }])
const showLettersSheet = computed(() => !isMobile.value || stage.value === 'letters' || state.value === 'ready' || state.value === 'finished')
const showDigitsSheet = computed(() => !isMobile.value || stage.value === 'digits' || state.value === 'finished')
const stageLabel = computed(() => stage.value === 'letters' ? 'Đợt 1 · Chữ cái A–Z' : 'Đợt 2 · Chữ số 0–9')
const statusLabel = computed(() => ({ ready: 'Sẵn sàng', playing: 'Đang phát tín hiệu', answering: 'Đang chờ nhập', between: 'Đang ghi vào bảng điện', paused: 'Đã tạm dừng', 'letters-complete': 'Đợt chữ cái hoàn thành', finished: 'Đã hoàn thành bài thi' })[state.value])
const currentSheetTitle = computed(() => stage.value === 'letters' ? 'Bảng điện chữ cái' : 'Bảng điện chữ số')

watch(mode, (next) => { speed.value = next === 'basic' ? 15 : 65 })
watch(focusMode, (focused) => {
  if (import.meta.client) document.body.classList.toggle('exam-focus-active', focused)
}, { immediate: true, flush: 'post' })

function clampSpeed(value: number) {
  const finite = Number.isFinite(value) ? Math.round(value) : speedConfig.value.initial
  return Math.min(speedConfig.value.max, Math.max(speedConfig.value.min, finite))
}
function updateSpeed(event: Event) {
  if (isActive.value) return
  speed.value = clampSpeed((event.target as HTMLInputElement).valueAsNumber)
}
function adjustSpeed(direction: -1 | 1) { speed.value = clampSpeed(speed.value + direction * speedStep.value) }
function clearTimers() {
  if (nextTimer) clearTimeout(nextTimer)
  if (animationTimer) clearTimeout(animationTimer)
  nextTimer = undefined
  animationTimer = undefined
}
function makeCells(which: ExamStage): ExamCell[] {
  const responses = which === 'letters' ? letterResponses.value : digitResponses.value
  const targets = which === 'letters' ? letterTargets.value : digitTargets.value
  return Array.from({ length: QUESTIONS_PER_STAGE }, (_, index) => {
    const response = responses[index]
    return {
      index,
      answer: response?.answer || '',
      target: response?.target || targets[index] || '',
      correct: !!response && response.answer === response.target,
      current: stage.value === which && isActive.value && index === responses.length && state.value !== 'paused',
      entering: animationCell.value === `${which}-${index}`,
    }
  })
}
const letterCells = computed(() => makeCells('letters'))
const digitCells = computed(() => makeCells('digits'))
async function startExam() {
  if (assignmentId.value) {
    if (assignBusy.value || assignResult.value || assignQueued.value) return
    assignBusy.value = true
    try {
      assigned.value = await assignments.start(assignmentId.value)
    } catch (e) {
      assignError.value = (e as Error).message
      return
    } finally { assignBusy.value = false }
  }
  clearTimers()
  focusMode.value = true
  player.stop()
  if (assigned.value) {
    speed.value = assigned.value.exam.speed
    letterTargets.value = assigned.value.letters.slice(0, QUESTIONS_PER_STAGE)
    digitTargets.value = assigned.value.digits.slice(0, QUESTIONS_PER_STAGE)
    blurCount.value = 0
    assignResult.value = null
    startAutosave()
  } else {
    speed.value = clampSpeed(speed.value)
    letterTargets.value = makeExamSequence(LETTERS, QUESTIONS_PER_STAGE)
    digitTargets.value = makeExamSequence(DIGITS, QUESTIONS_PER_STAGE)
  }
  letterResponses.value = []
  digitResponses.value = []
  animationCell.value = null
  stage.value = 'letters'
  state.value = 'playing'
  startedAt.value = performance.now()
  saved = false
  playCurrentSignal()
}
function playCurrentSignal() {
  clearTimers()
  player.stop()
  const target = currentTarget.value
  if (!target) return
  state.value = 'playing'
  const timeline = buildTimeline(target, { cpm: speed.value, charSpace: 1, wordSpace: 1, abbrev: stage.value === 'digits' && settings.s.abbrev })
  const playOptions = toPlayOpts({ ...settings.s, profile: 'clean', noiseVol: 0, pitchJitter: 0, distortion: 0, randomize: false })
  void player.play(timeline, playOptions, () => {
    if (state.value !== 'playing') return
    responseStartedAt.value = performance.now()
    state.value = 'answering'
  })
}
function answerCharacter(value: string) {
  if (state.value !== 'answering') return
  const character = value.toUpperCase()
  const pool = stage.value === 'letters' ? LETTERS : DIGITS
  if (!pool.includes(character) || !currentTarget.value) return
  const target = currentTarget.value
  const response: ExamResponse = {
    target,
    answer: character,
    responseMs: Math.max(0, Math.round(performance.now() - responseStartedAt.value)),
  }
  const index = currentResponses.value.length
  if (stage.value === 'letters') letterResponses.value.push(response)
  else digitResponses.value.push(response)
  if (animatedEntry.value) {
    animationCell.value = `${stage.value}-${index}`
    animationTimer = setTimeout(() => { animationCell.value = null }, 420)
  } else animationCell.value = null

  player.stop()
  state.value = 'between'
  nextTimer = setTimeout(() => {
    if (stage.value === 'letters' && letterResponses.value.length >= QUESTIONS_PER_STAGE) {
      state.value = 'letters-complete'
      player.stop()
      return
    }
    if (stage.value === 'digits' && digitResponses.value.length >= QUESTIONS_PER_STAGE) {
      finishExam()
      return
    }
    playCurrentSignal()
  }, animatedEntry.value ? 280 : 35)
}
function startDigitsStage() {
  if (state.value !== 'letters-complete') return
  stage.value = 'digits'
  state.value = 'playing'
  playCurrentSignal()
}
function pauseExam() {
  if (!['playing', 'answering', 'between'].includes(state.value)) return
  pausedFrom.value = state.value
  clearTimers()
  player.stop()
  state.value = 'paused'
}
function resumeExam() {
  if (state.value !== 'paused') return
  // Khi tiếp tục, phát lại ký tự hiện tại để không bỏ lỡ một phần tín hiệu.
  playCurrentSignal()
}
const systemDialog = useSystemDialog()
async function exitExam() {
  if (isActive.value) {
    const confirmed = await systemDialog.confirm({
      title: 'Kết thúc bài thi?',
      description: assigned.value
        ? 'Bài kiểm tra chưa nộp. Vào lại sẽ phải làm từ đầu (khi cán bộ chưa đóng bài). Nếu cán bộ đóng bài, hệ thống chấm phần bạn đã làm.'
        : 'Bài thi chưa hoàn thành sẽ không được lưu. Bạn có thể tiếp tục bài thi hiện tại nếu chọn Hủy.',
      confirmText: 'Kết thúc thi',
      cancelText: 'Tiếp tục thi',
      destructive: true,
    })
    if (!confirmed) return
  }
  stopAutosave()
  if (assigned.value) void autosave(true)
  clearTimers()
  player.stop()
  state.value = 'ready'
  focusMode.value = false
  document.body.classList.remove('exam-focus-active')
  void navigateTo(assigned.value ? '/account' : '/exam')
}
function finishExam() {
  stopAutosave()
  clearTimers()
  player.stop()
  state.value = 'finished'
  focusMode.value = false
  animationCell.value = null
  if (saved || letterResponses.value.length !== QUESTIONS_PER_STAGE || digitResponses.value.length !== QUESTIONS_PER_STAGE) return
  const result = scoreExamResponses(allResponses.value)
  const durationS = Math.max(1, Math.round((performance.now() - startedAt.value) / 1000))
  if (assigned.value) void submitAssigned(durationS)
  sessions.record({
    mode: `exam-${mode.value}`,
    name: assigned.value ? `Kiểm tra: ${assigned.value.exam.title}` : `${speedConfig.value.label} · hai đợt`,
    kind: 'letters+digits',
    cpm: speed.value,
    groups: QUESTIONS_PER_STAGE * 2,
    sec: Math.max(1, Math.round((performance.now() - startedAt.value) / 1000)),
    avgMs: avgResponse.value,
    profile: 'clean',
    ...result,
  })
  saved = true
}
// ---- Tự lưu bài làm dở lên máy chủ; cán bộ đóng bài thì hệ thống thu bài, máy học viên dừng ngay.
const closedByTeacher = ref(false)
let autosaveTimer: ReturnType<typeof setInterval> | undefined
let lastSavedKey = ''
const draftPayload = () => ({
  assignment_id: assigned.value!.assignment_id,
  letters: letterResponses.value.map(r => r.answer),
  digits: digitResponses.value.map(r => r.answer),
  response_ms: allResponses.value.map(r => r.responseMs || 0),
  blur_count: blurCount.value,
  duration_s: Math.max(1, Math.round((performance.now() - startedAt.value) / 1000)),
})
async function autosave(force = false) {
  if (!assigned.value || assignResult.value || state.value === 'ready' || state.value === 'finished') return
  const p = draftPayload()
  const key = `${p.letters.join('')}|${p.digits.join('')}|${p.blur_count}`
  if (!force && key === lastSavedKey) {
    // Không có câu mới: vẫn hỏi định kỳ để biết bài đã bị đóng chưa (gửi gọn, cách 15 giây).
    if (Date.now() - lastCheckAt < 15000) return
  }
  lastSavedKey = key; lastCheckAt = Date.now()
  const r = await assignments.progress(p)
  if (r.closed) onClosedByTeacher(r.result ?? null)
}
let lastCheckAt = 0
function onClosedByTeacher(result: SubmitResult | null) {
  if (closedByTeacher.value) return
  closedByTeacher.value = true
  stopAutosave()
  clearTimers()
  player.stop()
  state.value = 'finished'
  focusMode.value = false
  animationCell.value = null
  document.body.classList.remove('exam-focus-active')
  if (result) assignResult.value = result
  else assignError.value = 'Cán bộ đã đóng bài trước khi bạn bắt đầu làm.'
  saved = true
}
function startAutosave() {
  stopAutosave()
  lastSavedKey = ''; lastCheckAt = 0; closedByTeacher.value = false
  autosaveTimer = setInterval(() => { void autosave() }, 5000)
}
function stopAutosave() { if (autosaveTimer) clearInterval(autosaveTimer); autosaveTimer = undefined }
// Lưu ngay sau mỗi câu trả lời (không chờ tới nhịp 5 giây).
watch(() => allResponses.value.length, () => { if (assigned.value) void autosave() })
onBeforeUnmount(stopAutosave)

let lastDuration = 0
async function submitAssigned(durationS: number) {
  if (!assigned.value) return
  if (durationS) lastDuration = durationS
  assignBusy.value = true
  assignError.value = ''
  try {
    const r = await assignments.submit({
      assignment_id: assigned.value.assignment_id,
      letters: letterResponses.value.map(r => r.answer),
      digits: digitResponses.value.map(r => r.answer),
      response_ms: allResponses.value.map(r => r.responseMs || 0),
      blur_count: blurCount.value,
      duration_s: lastDuration,
    })
    if (r) assignResult.value = r
    else assignQueued.value = true
  } catch (e) {
    assignError.value = (e as Error).message
  } finally { assignBusy.value = false }
}
function cellClass(cell: ExamCell) {
  return {
    'is-current': cell.current,
    'is-entering': cell.entering && animatedEntry.value,
    'is-correct': state.value === 'finished' && cell.answer && cell.correct,
    'is-wrong': state.value === 'finished' && cell.answer && !cell.correct,
    'is-empty': !cell.answer,
  }
}
function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
  const target = event.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName) && !target.closest('[data-exam-keyboard]')) return
  if (state.value !== 'answering' || event.key.length !== 1) return
  const key = event.key.toUpperCase()
  const pool = stage.value === 'letters' ? LETTERS : DIGITS
  if (!pool.includes(key)) return
  event.preventDefault()
  answerCharacter(key)
}
function onGlobalFocusExit() {
  if (!focusMode.value) return
  if (['playing', 'answering', 'between'].includes(state.value)) pauseExam()
  focusMode.value = false
}
function returnToExamFocus() {
  focusMode.value = true
  if (state.value === 'paused') resumeExam()
}
onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('morse:exit-focus', onGlobalFocusExit)
  window.addEventListener('blur', onExamBlur)
  void loadAssignment()
})
watch(assignmentId, () => { void loadAssignment() })
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('morse:exit-focus', onGlobalFocusExit)
  window.removeEventListener('blur', onExamBlur)
  assignments.activeAssignment.value = null
  document.body.classList.remove('exam-focus-active')
  clearTimers()
  player.stop()
})
</script>

<template>
  <div class="exam-page flex flex-col gap-5" data-guide="page-root" :class="{ 'is-running': isRunning, 'is-finished': state === 'finished', 'is-mobile': isMobile }">
    <div data-guide="exam-mode-intro"><LayoutPageHead :title="mode === 'basic' ? 'Thi cơ bản' : 'Thi nâng cao'" :desc="mode === 'basic' ? 'Tốc độ 15–45 chữ/phút, mặc định 15. Hai đợt thi: chữ cái rồi chữ số.' : 'Tốc độ 45–250 chữ/phút, mặc định 65. Hai đợt thi: chữ cái rồi chữ số.'">
      <NuxtLink to="/exam" class="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium no-underline hover:bg-muted"><ArrowLeft class="size-3.5" />Chọn bài thi</NuxtLink>
      <NuxtLink to="/exam/stats" class="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium no-underline hover:bg-muted">Thống kê thi <ArrowRight class="size-3.5" /></NuxtLink>
    </LayoutPageHead></div>

    <div class="exam-stage-switch flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="exam-stage-pill" :class="{ 'is-active': stage === 'letters' && state !== 'finished', 'is-done': letterResponses.length === QUESTIONS_PER_STAGE }"><Check v-if="letterResponses.length === QUESTIONS_PER_STAGE" class="size-3.5" /><span v-else>1</span> Chữ cái</span>
        <span class="exam-stage-connector" />
        <span class="exam-stage-pill" :class="{ 'is-active': stage === 'digits' && state !== 'finished', 'is-done': digitResponses.length === QUESTIONS_PER_STAGE }"><Check v-if="digitResponses.length === QUESTIONS_PER_STAGE" class="size-3.5" /><span v-else>2</span> Chữ số</span>
      </div>
      <div class="flex items-center gap-2 text-xs text-muted-foreground"><span class="size-2 rounded-full" :class="isRunning ? 'animate-pulse bg-primary' : state === 'finished' ? 'bg-emerald-500' : 'bg-border'" />{{ statusLabel }}<span v-if="isRunning" class="font-mono">{{ totalAnswered }}/60</span></div>
    </div>

    <div v-if="state === 'ready'" class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" data-guide="exam-mode-setup">
      <Card>
        <CardHeader><CardTitle>Chuẩn bị thi</CardTitle><CardDescription>Nghe từng ký tự và nhập bằng bàn phím. Mỗi ký tự sẽ được ghi tự động vào đúng ô trong bảng điện.</CardDescription></CardHeader>
        <CardContent class="flex flex-col gap-4">
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="rounded-lg border p-4"><div class="text-xs text-muted-foreground">Đợt 1</div><div class="mt-1 font-semibold">30 chữ cái A–Z</div><p class="mt-1 text-xs leading-5 text-muted-foreground">Không hiện đáp án trong lúc thi.</p></div>
            <div class="rounded-lg border p-4"><div class="text-xs text-muted-foreground">Đợt 2</div><div class="mt-1 font-semibold">30 chữ số 0–9</div><p class="mt-1 text-xs leading-5 text-muted-foreground">Mở sau khi hoàn thành đợt chữ cái.</p></div>
          </div>
          <div class="flex items-start gap-3 rounded-lg bg-muted/50 p-3 text-sm"><ShieldCheck class="mt-0.5 size-4 shrink-0 text-primary" /><p class="leading-6">Bài thi chạy trên thiết bị. Kết quả chỉ được lưu sau khi hoàn thành đủ cả hai đợt; có thể tắt hiệu ứng điền để tập trung.</p></div>
          <div data-guide="exam-mode-start"><MorseTransportControls v-if="!assignmentId || assignInfo?.exam" state="idle" mode="activity" :start-label="assignmentId ? 'Bắt đầu làm bài kiểm tra' : 'Bắt đầu thi'" @start="startExam" /></div>
        </CardContent>
      </Card>
      <Card v-if="assignmentId" class="border-primary/40">
        <CardHeader><CardTitle>Bài kiểm tra được giao</CardTitle><CardDescription>Cán bộ trung đội đã đặt sẵn đề và tốc độ. Kết quả gửi thẳng cho cán bộ.</CardDescription></CardHeader>
        <CardContent class="flex flex-col gap-3 text-sm">
          <template v-if="assignInfo?.exam">
            <div class="font-semibold">{{ assignInfo.exam.title }}</div>
            <div class="flex justify-between"><span class="text-muted-foreground">Tốc độ</span><span class="font-mono">{{ assignInfo.exam.speed }} chữ/phút</span></div>
            <div class="flex justify-between"><span class="text-muted-foreground">Số ký tự</span><span class="font-mono">{{ assignInfo.exam.per_stage }} + {{ assignInfo.exam.per_stage }}</span></div>
            <p class="text-xs leading-5 text-muted-foreground">Không rời khỏi cửa sổ trong lúc làm bài: số lần chuyển cửa sổ được ghi lại.</p>
          </template>
          <p v-if="assignError" class="rounded-md bg-destructive/10 p-3 text-destructive">{{ assignError }}</p>
          <p v-if="assignBusy" class="text-muted-foreground">Đang tải đề…</p>
        </CardContent>
      </Card>
      <Card v-else>
        <CardHeader><CardTitle>Thiết lập</CardTitle><CardDescription>Chọn tốc độ trong khoảng cho phép của cấp độ.</CardDescription></CardHeader>
        <CardContent class="flex flex-col gap-5">
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2 text-sm font-medium"><label for="exam-speed">Tốc độ phát</label><span class="font-mono text-xs text-muted-foreground">{{ speedConfig.min }}–{{ speedConfig.max }}</span></div>
            <div class="speed-field-controls">
              <div class="speed-number-stepper">
                <button type="button" class="speed-nudge" :disabled="speed <= speedConfig.min" aria-label="Giảm tốc độ" @click="adjustSpeed(-1)">−</button>
                <input id="exam-speed" :value="speed" type="number" :min="speedConfig.min" :max="speedConfig.max" inputmode="numeric" class="speed-number-input" aria-label="Tốc độ thi, chữ/phút" @change="updateSpeed" @keydown.enter.prevent="updateSpeed" />
                <span class="speed-unit">chữ/phút</span>
                <button type="button" class="speed-nudge" :disabled="speed >= speedConfig.max" aria-label="Tăng tốc độ" @click="adjustSpeed(1)">+</button>
              </div>
              <div class="speed-step-options"><span>Bước</span><button v-for="step in speedSteps" :key="step" type="button" :class="{ 'is-selected': speedStep === step }" :aria-pressed="speedStep === step" @click="speedStep = step">{{ step }}</button></div>
            </div>
            <input :value="speed" type="range" :min="speedConfig.min" :max="speedConfig.max" step="1" class="range" :style="{ '--pct': `${(speed - speedConfig.min) / (speedConfig.max - speedConfig.min) * 100}%` }" aria-label="Thanh tốc độ thi" @input="updateSpeed" />
            <div class="flex justify-between text-[10px] text-muted-foreground"><span>{{ speedConfig.min }} chữ/phút</span><span>{{ speedConfig.max }} chữ/phút</span></div>
          </div>
          <label class="flex items-start justify-between gap-4 border-t pt-4 text-sm"><span><b class="block">Hiệu ứng điền ký tự</b><small class="mt-1 block leading-5 text-muted-foreground">Ký tự trượt vào ô sau mỗi câu trả lời. Tắt để thi tập trung.</small></span><input v-model="animatedEntry" type="checkbox" class="mt-1 size-4 accent-primary" /></label>
          <SwitchRow label="Phát số tắt ở đợt chữ số" hint="Chỉ áp dụng cho 30 ký tự của đợt 2; đợt chữ cái không bị ảnh hưởng." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
        </CardContent>
      </Card>
    </div>

    <div v-else-if="state === 'letters-complete'" class="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5 sm:p-7">
      <div class="flex items-start gap-3"><span class="grid size-10 place-items-center rounded-full bg-emerald-500/10 text-emerald-700"><Check class="size-5" /></span><div class="min-w-0 flex-1"><h2 class="text-lg font-semibold">Đợt 1 hoàn thành</h2><p class="mt-1 text-sm leading-6 text-muted-foreground">Bạn đã điền đủ 30 ô chữ cái. Tiếp theo là 30 chữ số; đáp án vẫn được giữ kín cho đến khi kết thúc toàn bộ bài thi.</p><MorseTransportControls class="mt-4" state="idle" mode="activity" start-label="Bắt đầu đợt chữ số" @start="startDigitsStage" /></div></div>
    </div>

    <div v-else class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3">
        <div><div class="text-sm font-semibold">{{ state === 'finished' ? 'Kết quả bài thi' : stageLabel }}</div><div class="mt-1 text-xs text-muted-foreground">{{ state === 'finished' ? 'Đã lưu vào Thống kê thi và Tiến bộ.' : `Đã điền ${currentResponses.length} / ${QUESTIONS_PER_STAGE} ô của đợt này.` }}</div></div>
        <div class="flex flex-wrap items-center gap-2">
          <Button v-if="isRunning && !focusMode" size="sm" variant="outline" @click="returnToExamFocus">Vào chế độ tập trung</Button>
          <MorseTransportControls v-if="isRunning" :state="state === 'paused' ? 'paused' : 'playing'" mode="activity" size="sm" pause-label="Tạm dừng" resume-label="Tiếp tục" stop-label="Kết thúc thi" @pause="pauseExam" @resume="resumeExam" @stop="exitExam" />
          <MorseTransportControls v-else-if="state === 'finished' && !assigned" state="finished" size="sm" restart-label="Thi lại" @start="startExam" />
        </div>
      </div>

      <div v-if="state !== 'finished'" class="exam-active-stage rounded-xl border bg-card px-4 py-3">
        <div class="flex flex-wrap items-center justify-between gap-3"><span class="flex items-center gap-2 text-sm font-medium"><span class="size-2 rounded-full" :class="state === 'playing' ? 'animate-pulse bg-primary' : state === 'answering' ? 'bg-emerald-500' : 'bg-border'" />{{ state === 'playing' ? 'Đang phát âm thanh' : state === 'answering' ? 'Nhập ký tự bạn vừa nghe' : state === 'paused' ? 'Bài thi tạm dừng' : state === 'between' ? 'Đang ghi đáp án vào bảng điện' : 'Sẵn sàng' }}</span><span class="font-mono text-xs text-muted-foreground">{{ currentResponses.length }} / 30</span></div>
        <div class="exam-waveform" :class="{ 'is-playing': state === 'playing' }" aria-hidden="true"><i v-for="n in 19" :key="n" :style="{ '--wave': `${8 + ((n * 13) % 22)}px`, '--delay': `${n * -45}ms` }" /></div>
        <p class="text-center text-sm text-muted-foreground">{{ state === 'answering' ? (stage === 'letters' ? 'Nhấn phím A–Z trên bàn phím.' : 'Nhấn phím 0–9 trên bàn phím.') : state === 'paused' ? 'Bấm Tiếp tục để phát lại ký tự hiện tại.' : state === 'playing' ? 'Hãy nghe hết tín hiệu rồi nhập một ký tự.' : 'Ký tự sẽ tự điền vào ô tiếp theo.' }}</p>
        <div class="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>Tiến trình đợt</span><span class="font-mono">{{ currentResponses.length }}/30</span></div>
        <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-primary transition-[width] duration-300" :style="{ width: `${stageProgress}%` }" /></div>
      </div>

      <div v-if="state === 'finished' && assigned" class="rounded-xl border p-5" :class="assignResult ? 'border-primary/40 bg-primary/5' : assignQueued ? 'border-amber-500/40 bg-amber-500/5' : 'bg-card'">
        <div class="text-sm font-semibold">{{ assigned.exam.title }}</div>
        <p v-if="assignResult?.auto" class="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <span class="mt-0.5">⏱</span><span><b>Cán bộ đã đóng bài — hệ thống đã thu bài và chấm.</b> Bạn đã làm {{ assignResult.answered ?? 0 }}/60 câu; câu chưa làm được tính sai.</span>
        </p>
        <div v-if="assignResult" class="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <span>Điểm <b class="font-mono text-3xl">{{ Number(assignResult.score).toFixed(1) }}</b><span class="text-muted-foreground"> / 10</span></span>
          <span>Xếp loại <b class="text-lg">{{ assignResult.gradeLabel || gradeLabel(assignResult.grade) }}</b></span>
          <span class="text-sm text-muted-foreground">Đã gửi kết quả cho cán bộ trung đội.</span>
        </div>
        <p v-else-if="assignQueued" class="mt-2 text-sm">Đang mất mạng: bài làm đã được lưu trên máy và <b>sẽ tự gửi</b> khi có mạng trở lại. Đừng đăng xuất trước khi gửi xong.</p>
        <p v-else-if="assignBusy" class="mt-2 text-sm text-muted-foreground">Đang gửi bài…</p>
        <div v-else-if="assignError" class="mt-2 flex flex-wrap items-center gap-3 text-sm text-destructive">{{ assignError }}<Button size="sm" variant="outline" @click="submitAssigned(0)">Gửi lại</Button></div>
      </div>
      <div v-if="state === 'finished'" class="grid gap-3 sm:grid-cols-4">
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Độ chính xác</div><div class="mt-1 font-mono text-2xl font-semibold">{{ Math.round(metrics.acc * 100) }}%</div></div>
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Đúng</div><div class="mt-1 font-mono text-2xl font-semibold">{{ metrics.correct }}<span class="text-sm font-normal text-muted-foreground"> / 60</span></div></div>
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Sai</div><div class="mt-1 font-mono text-2xl font-semibold">{{ metrics.wrong }}</div></div>
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Phản hồi trung bình</div><div class="mt-1 font-mono text-2xl font-semibold">{{ avgResponse }}<span class="text-xs font-normal text-muted-foreground"> ms</span></div></div>
      </div>

      <div class="exam-sheets" :class="{ 'is-mobile': isMobile, 'is-finished': state === 'finished' }">
        <section v-if="showLettersSheet" class="exam-sheet" :class="{ 'is-active': stage === 'letters' && state !== 'finished', 'is-locked': state !== 'finished' && stage !== 'letters', 'is-sheet-mobile': isMobile }" aria-label="Bảng điện chữ cái">
          <header class="exam-sheet-heading"><div><h2>Nhập bản điện chữ thu được</h2><p>Đợt 1 · Chữ cái A–Z</p></div><span class="font-mono text-xs">{{ letterResponses.length }}/30</span></header>
          <div class="exam-sheet-rows">
            <div v-for="row in rowIndices" :key="`letters-row-${row}`" class="exam-grid-row">
              <div v-for="col in 5" :key="`letters-${row}-${col}`" class="exam-cell" :class="cellClass(letterCells[(row - 1) * 5 + col - 1])" :data-exam-cell="(row - 1) * 5 + col - 1">
                <span v-if="letterCells[(row - 1) * 5 + col - 1].answer" class="exam-cell-value" :class="{ 'is-animated': letterCells[(row - 1) * 5 + col - 1].entering }">{{ letterCells[(row - 1) * 5 + col - 1].answer }}</span>
                <small v-if="state === 'finished' && letterCells[(row - 1) * 5 + col - 1].answer && !letterCells[(row - 1) * 5 + col - 1].correct">Đúng: {{ letterCells[(row - 1) * 5 + col - 1].target }}</small>
              </div>
              <span v-if="row % 2 === 0" class="exam-row-count">{{ row * 5 }}</span>
            </div>
          </div>
          <div v-if="state !== 'finished' && stage === 'letters'" class="exam-sheet-footer">{{ state === 'answering' ? 'Đang chờ ký tự tiếp theo' : 'Các đáp án chưa được chấm trong lúc thi.' }}</div>
          <div v-if="state === 'finished'" class="exam-sheet-result">Đúng {{ letterMetrics.correct }}/30 · {{ Math.round(letterMetrics.acc * 100) }}%</div>
        </section>

        <section v-if="showDigitsSheet" class="exam-sheet" :class="{ 'is-active': stage === 'digits' && state !== 'finished', 'is-locked': state !== 'finished' && stage !== 'digits', 'is-sheet-mobile': isMobile }" aria-label="Bảng điện chữ số">
          <header class="exam-sheet-heading"><div><h2>Nhập bản điện số thu được</h2><p>Đợt 2 · Chữ số 0–9</p></div><span class="font-mono text-xs">{{ digitResponses.length }}/30</span></header>
          <div class="exam-sheet-rows">
            <div v-for="row in rowIndices" :key="`digits-row-${row}`" class="exam-grid-row">
              <div v-for="col in 5" :key="`digits-${row}-${col}`" class="exam-cell" :class="cellClass(digitCells[(row - 1) * 5 + col - 1])" :data-exam-cell="(row - 1) * 5 + col - 1">
                <span v-if="digitCells[(row - 1) * 5 + col - 1].answer" class="exam-cell-value" :class="{ 'is-animated': digitCells[(row - 1) * 5 + col - 1].entering }">{{ digitCells[(row - 1) * 5 + col - 1].answer }}</span>
                <small v-if="state === 'finished' && digitCells[(row - 1) * 5 + col - 1].answer && !digitCells[(row - 1) * 5 + col - 1].correct">Đúng: {{ digitCells[(row - 1) * 5 + col - 1].target }}</small>
              </div>
              <span v-if="row % 2 === 0" class="exam-row-count">{{ row * 5 }}</span>
            </div>
          </div>
          <div v-if="state !== 'finished' && stage === 'digits'" class="exam-sheet-footer">{{ state === 'answering' ? 'Đang chờ ký tự tiếp theo' : 'Đợt chữ số mở sau khi hoàn thành đợt chữ cái.' }}</div>
          <div v-if="state === 'finished'" class="exam-sheet-result">Đúng {{ digitMetrics.correct }}/30 · {{ Math.round(digitMetrics.acc * 100) }}%</div>
        </section>
      </div>

      <Card v-if="state === 'finished'">
        <CardHeader><CardTitle class="flex items-center gap-2"><Trophy class="size-5 text-primary" />Hoàn thành bài thi</CardTitle><CardDescription>Kết quả đã được lưu trong Thống kê thi và Tiến bộ cá nhân.</CardDescription></CardHeader>
        <CardContent class="flex flex-wrap gap-2"><AiAskButton :prompt="examAiPrompt" label="Hỏi AI nhận xét bài thi" size="default" /><NuxtLink to="/exam/stats" class="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline"><Trophy class="size-4" />Xem thống kê thi</NuxtLink><NuxtLink to="/progress" class="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium no-underline hover:bg-muted">Tiến bộ <ArrowRight class="size-4" /></NuxtLink></CardContent>
      </Card>

      <div v-if="isMobile && isRunning && state !== 'paused'" class="exam-mobile-dock" data-exam-keyboard>
        <div class="exam-mobile-dock-head"><span>{{ stage === 'letters' ? 'Chữ cái A–Z' : 'Chữ số 0–9' }}</span><span>{{ state === 'answering' ? 'Nhấn ngay khi nhận ra' : state === 'playing' ? 'Đang phát tín hiệu' : 'Đang ghi ô' }}</span></div>
        <div class="exam-mobile-keyboard" :class="stage === 'letters' ? 'is-letters' : 'is-digits'">
          <div v-for="(row, rowIndex) in keyboardRows" :key="row.kind" class="exam-mobile-key-row" :class="row.kind">
            <button v-for="character in row.chars" :key="character" type="button" class="exam-mobile-key" :disabled="state !== 'answering'" @pointerdown.prevent="answerCharacter(character)">{{ character }}</button>
          </div>
        </div>
      </div>
    </div>

    <p v-if="state !== 'finished' && state !== 'ready'" class="text-xs leading-5 text-muted-foreground"><CircleAlert class="mr-1 inline size-3.5" />Không hiển thị đáp án cho đến khi kết thúc bài thi. Phím bấm chỉ được nhận khi tín hiệu đã phát xong.</p>
  </div>
</template>

<style scoped>
.exam-stage-pill { display:inline-flex; align-items:center; gap:.45rem; border:1px solid hsl(var(--border)); border-radius:999px; padding:.4rem .7rem; color:hsl(var(--muted-foreground)); font-size:.75rem; }
.exam-stage-pill > span:first-child, .exam-stage-pill > svg { display:grid; width:1.1rem; height:1.1rem; place-items:center; border-radius:50%; background:hsl(var(--muted)); font-size:.65rem; }
.exam-stage-pill.is-active { border-color:hsl(var(--primary)/.45); background:hsl(var(--primary)/.06); color:hsl(var(--foreground)); }
.exam-stage-pill.is-active > span:first-child { background:hsl(var(--primary)); color:white; }
.exam-stage-pill.is-done { border-color:rgb(16 185 129 / .35); color:rgb(5 150 105); }
.exam-stage-pill.is-done > span:first-child, .exam-stage-pill.is-done > svg { background:rgb(16 185 129 / .12); color:rgb(5 150 105); }
.exam-stage-connector { width:1.3rem; height:1px; background:hsl(var(--border)); }
.exam-active-stage { display:flex; flex-direction:column; gap:.35rem; }
.exam-waveform { display:flex; align-items:center; justify-content:center; gap:4px; height:28px; margin:.25rem auto; }
.exam-waveform i { display:block; width:3px; height:var(--wave); max-height:25px; border-radius:99px; background:hsl(var(--muted-foreground)/.25); }
.exam-waveform.is-playing i { animation: exam-wave .68s ease-in-out infinite alternate; animation-delay:var(--delay); background:hsl(var(--primary)/.65); }
@keyframes exam-wave { from { transform:scaleY(.35); } to { transform:scaleY(1); } }
.exam-sheets { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; align-items:start; }
.exam-sheet { position:relative; min-width:0; overflow:hidden; border:1px solid hsl(var(--border)); border-radius:.85rem; background:hsl(var(--card)); padding:1rem; }
.exam-sheet.is-active { border-color:hsl(var(--primary)/.45); box-shadow:0 0 0 2px hsl(var(--primary)/.06); }
.exam-sheet.is-locked::after { position:absolute; inset:0; display:grid; place-items:center; content:'Mở ở đợt tiếp theo'; background:hsl(var(--background)/.66); color:hsl(var(--muted-foreground)); font-size:.8rem; backdrop-filter:blur(2px); }
.exam-sheet-heading { display:flex; align-items:center; justify-content:space-between; gap:.75rem; margin-bottom:.85rem; }
.exam-sheet-heading h2 { font-weight:600; font-size:.9rem; }
.exam-sheet-heading p { margin-top:.15rem; color:hsl(var(--muted-foreground)); font-size:.7rem; }
.exam-sheet-rows { display:flex; flex-direction:column; gap:.55rem; }
.exam-grid-row { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)) auto; gap:.4rem; align-items:stretch; }
.exam-cell { display:flex; min-width:0; min-height:45px; flex-direction:column; align-items:center; justify-content:center; gap:0; border:1px solid hsl(var(--border)); border-radius:.42rem; background:hsl(var(--background)); color:hsl(var(--foreground)); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:1rem; font-weight:600; font-variant-numeric:tabular-nums; transition:border-color .15s, background-color .15s, box-shadow .15s; }
.exam-cell.is-current { border-color:hsl(var(--primary)/.7); box-shadow:0 0 0 2px hsl(var(--primary)/.1); }
.exam-cell.is-correct { border-color:rgb(16 185 129 / .5); background:rgb(16 185 129 / .07); color:rgb(5 150 105); }
.exam-cell.is-wrong { border-color:hsl(var(--destructive)/.45); background:hsl(var(--destructive)/.055); color:hsl(var(--destructive)); }
.exam-cell small { color:hsl(var(--muted-foreground)); font-family:inherit; font-size:.48rem; font-weight:500; line-height:1.1; }
.exam-cell-value.is-animated { animation:exam-type-in .24s cubic-bezier(.2,.8,.25,1) both; }
@keyframes exam-type-in { from { opacity:0; transform:translateY(-9px) scale(.72); filter:blur(2px); } to { opacity:1; transform:translateY(0) scale(1); filter:blur(0); } }
.exam-row-count { display:flex; min-width:1.4rem; align-items:center; justify-content:center; color:hsl(var(--muted-foreground)); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:.6rem; }
.exam-sheet-footer { margin-top:.75rem; border-top:1px solid hsl(var(--border)); padding-top:.6rem; color:hsl(var(--muted-foreground)); font-size:.65rem; }
.exam-sheet-result { margin-top:.75rem; border-top:1px solid hsl(var(--border)); padding-top:.65rem; font-size:.78rem; font-weight:600; }
.exam-mobile-dock { position:fixed; z-index:70; right:0; bottom:0; left:0; display:flex; height:40dvh; min-height:245px; max-height:44dvh; flex-direction:column; gap:.45rem; overflow:hidden; border-top:1px solid hsl(var(--border)); background:hsl(var(--background)/.96); padding:.55rem .65rem calc(.6rem + env(safe-area-inset-bottom,0px)); box-shadow:0 -12px 36px rgb(0 0 0 / .08); backdrop-filter:blur(22px) saturate(1.4); }
.exam-mobile-dock-head { display:flex; flex:none; justify-content:space-between; gap:.5rem; color:hsl(var(--muted-foreground)); font-size:.63rem; }
.exam-mobile-keyboard { display:flex; min-height:0; flex:1; flex-direction:column; justify-content:center; gap:.35rem; }
.exam-mobile-key-row { display:flex; flex:1 1 0; justify-content:center; gap:clamp(3px,.8vw,6px); min-height:0; }
.exam-mobile-key { flex:1 1 0; min-width:0; min-height:45px; border:1px solid hsl(var(--destructive)/.55); border-radius:8px; background:hsl(var(--card)); box-shadow:0 2px 0 hsl(var(--destructive)/.45); color:hsl(var(--foreground)); font-size:clamp(11px,2.7vw,14px); font-weight:500; touch-action:manipulation; }
.exam-mobile-key:active:not(:disabled) { transform:translateY(1px); background:hsl(var(--primary)/.08); box-shadow:0 1px 0 hsl(var(--destructive)/.4); }
.exam-mobile-key:disabled { opacity:.55; }
.exam-mobile-key-row.letters-middle { padding-inline:5%; }
.exam-mobile-key-row.letters-bottom { padding-inline:15%; }
.exam-mobile-key-row.digits-top, .exam-mobile-key-row.digits-bottom { padding-inline:9%; }
.exam-page.is-running { padding-bottom:1rem; }
:global(body.exam-focus-active .layout-bottom-nav) { display:none !important; }
@media (max-width:760px) {
  .exam-page { gap:.7rem; }
  .exam-page :deep(.page-heading) { gap:.55rem; padding-bottom:.65rem; }
  .exam-page :deep(.page-heading h1) { font-size:1.65rem; }
  .exam-stage-switch { padding:.55rem .65rem; }
  .exam-sheets { grid-template-columns:minmax(0,1fr); gap:.7rem; }
  .exam-sheet { padding:.7rem; }
  .exam-sheet-heading { margin-bottom:.55rem; }
  .exam-sheet-rows { gap:.35rem; }
  .exam-grid-row { gap:.28rem; }
  .exam-cell { min-height:40px; border-radius:.35rem; font-size:.88rem; }
  .exam-row-count { min-width:1rem; font-size:.52rem; }
  .exam-page.is-running { padding-bottom:calc(41dvh + env(safe-area-inset-bottom,0px)); }
  .exam-mobile-key { min-height:47px; }
}
@media (max-height:650px) and (max-width:760px) {
  .exam-mobile-dock { height:42dvh; min-height:220px; max-height:46dvh; gap:.25rem; padding-top:.35rem; }
  .exam-mobile-keyboard { gap:.22rem; }
  .exam-mobile-key { min-height:40px; }
  .exam-page.is-running { padding-bottom:calc(43dvh + env(safe-area-inset-bottom,0px)); }
}
@media (prefers-reduced-motion:reduce) {
  .exam-waveform.is-playing i, .exam-cell-value.is-animated { animation:none !important; }
}
</style>
