<script setup lang="ts">
import { ArrowLeft, Check, Clock, Pause, Play, ArrowRight } from '@lucide/vue'
import { buildTimeline } from '~/utils/morse'
import { toPlayOpts } from '~/utils/audio'
import { EXAM_AI_LOCK } from '~/utils/ai-prompts'
import { cleanCell, gradeStandardExam, makeStandardExam, standardPlayText, standardTiming, STANDARD_EXAM, type StandardExam, type StandardSpeed } from '~/utils/stats'

useHead({ title: 'Thi chuẩn như bản gốc' })
type Stage = 'setup' | 'listen' | 'entry' | 'result'

const settings = useSettingsStore()
const sessions = useSessionsStore()
const player = useMorsePlayer()
const { push } = useToast()

const speed = ref<StandardSpeed>(75)
const exam = ref<StandardExam | null>(null)
const stage = ref<Stage>('setup')
const phaseIdx = ref(0)
const msgIdx = ref(0)
const phaseDone = ref(false)
const startedAt = ref(0)
const entryStartedAt = ref(0)
const secLeft = ref(STANDARD_EXAM.entryMinutes * 60)
const typedLetters = ref<string[]>(Array(STANDARD_EXAM.officialGroups).fill(''))
const typedDigits = ref<string[]>(Array(STANDARD_EXAM.officialGroups).fill(''))
const showAnswer = ref(false)
let ticker: ReturnType<typeof setInterval> | undefined
let saved = false

const phase = computed(() => exam.value?.phases[phaseIdx.value])
const message = computed(() => phase.value?.messages[msgIdx.value] ?? [])
const phaseLabel = computed(() => {
  const p = phase.value
  if (!p) return ''
  return p.official ? p.title : `${p.title} ${msgIdx.value + 1}/${p.messages.length}`
})
const letterAnswer = computed(() => exam.value?.phases.find(p => p.id === 'letters')?.messages[0] ?? [])
const digitAnswer = computed(() => exam.value?.phases.find(p => p.id === 'digits')?.messages[0] ?? [])
const standardAiPrompt = computed(() => grade.value ? `Nhận xét bài thi chuẩn vừa rồi của mình ở tốc độ ${speed.value} chữ/phút: điểm chữ ${grade.value.letters.score.toFixed(1)} (${grade.value.letters.exact}/${grade.value.letters.groups} nhóm đúng), điểm số ${grade.value.digits.score.toFixed(1)} (${grade.value.digits.exact}/${grade.value.digits.groups} nhóm đúng), trung bình ${grade.value.average.toFixed(1)}, độ chính xác ký tự ${Math.round(grade.value.align.acc * 100)}%. Mình nên luyện gì để tăng điểm?` : '')
const grade = computed(() => stage.value === 'result' ? gradeStandardExam({ letters: letterAnswer.value, digits: digitAnswer.value }, { letters: typedLetters.value, digits: typedDigits.value }) : null)
const clock = computed(() => `${String(Math.floor(secLeft.value / 60)).padStart(2, '0')}:${String(secLeft.value % 60).padStart(2, '0')}`)
const filled = computed(() => typedLetters.value.filter(Boolean).length + typedDigits.value.filter(Boolean).length)
const speedOptions = STANDARD_EXAM.speeds.map(s => ({ value: String(s), label: `${s} chữ/phút` }))
const speedModel = computed({ get: () => String(speed.value), set: (v: string) => { if (stage.value === 'setup') speed.value = Number(v) as StandardSpeed } })

function start() {
  exam.value = makeStandardExam(speed.value)
  typedLetters.value = Array(STANDARD_EXAM.officialGroups).fill('')
  typedDigits.value = Array(STANDARD_EXAM.officialGroups).fill('')
  showAnswer.value = false; saved = false
  phaseIdx.value = 0; msgIdx.value = 0; stage.value = 'listen'; startedAt.value = performance.now()
  void playCurrent()
}
async function playCurrent() {
  const p = phase.value
  if (!p) return
  phaseDone.value = false
  const tl = buildTimeline(standardPlayText(message.value), standardTiming(exam.value!.speed, p.digits))
  // Phòng thi chuẩn: tín hiệu sạch, không nhiễu, không ngẫu nhiên hóa; âm sắc/âm lượng theo cài đặt cá nhân.
  const opts = toPlayOpts({ ...settings.s, profile: 'clean', noiseVol: 0, pitchJitter: 0, distortion: 0, randomize: false })
  await player.play(tl, opts, () => { phaseDone.value = true })
}
function stopPlaying() { player.stop(); phaseDone.value = true }
function next() {
  const p = phase.value
  if (!p || !exam.value) return
  player.stop()
  if (msgIdx.value + 1 < p.messages.length) { msgIdx.value++; void playCurrent(); return }
  if (phaseIdx.value + 1 < exam.value.phases.length) { phaseIdx.value++; msgIdx.value = 0; void playCurrent(); return }
  beginEntry()
}
function skipSamples() {
  if (!exam.value) return
  player.stop()
  const p = phase.value
  if (!p || p.official) return
  // bỏ qua phần mẫu: nhảy tới bản điện chính thức kế tiếp
  const to = exam.value.phases.findIndex((x, i) => i > phaseIdx.value && x.official)
  if (to >= 0) { phaseIdx.value = to; msgIdx.value = 0; void playCurrent() }
}
function beginEntry() {
  stage.value = 'entry'; entryStartedAt.value = performance.now(); secLeft.value = STANDARD_EXAM.entryMinutes * 60
  clearInterval(ticker)
  ticker = setInterval(() => {
    secLeft.value = Math.max(0, STANDARD_EXAM.entryMinutes * 60 - Math.floor((performance.now() - entryStartedAt.value) / 1000))
    if (secLeft.value === 0) { push('Hết giờ nhập bản điện.', 'info'); finish() }
  }, 500)
}
function onCell(kind: 'letters' | 'digits', i: number, e: Event) {
  const el = e.target as HTMLInputElement
  const v = cleanCell(el.value, kind === 'digits')
  el.value = v
  ;(kind === 'letters' ? typedLetters : typedDigits).value[i] = v
  if (v.length === STANDARD_EXAM.groupSize) document.querySelector<HTMLInputElement>(`[data-cell="${kind}-${i + 1}"]`)?.focus()
}
function onCellKey(kind: 'letters' | 'digits', i: number, e: KeyboardEvent) {
  const move = (n: number) => document.querySelector<HTMLInputElement>(`[data-cell="${kind}-${n}"]`)?.focus()
  if (e.key === 'ArrowDown') { e.preventDefault(); move(i + 5) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); move(i - 5) }
  else if (e.key === 'Enter' || (e.key === ' ' && !e.shiftKey)) { e.preventDefault(); move(i + 1) }
  else if (e.key === 'Backspace' && !(e.target as HTMLInputElement).value) { e.preventDefault(); move(i - 1) }
}
function finish() {
  clearInterval(ticker); player.stop()
  if (stage.value === 'result') return
  stage.value = 'result'
  const g = gradeStandardExam({ letters: letterAnswer.value, digits: digitAnswer.value }, { letters: typedLetters.value, digits: typedDigits.value })
  if (saved || !filled.value) return
  sessions.record({
    mode: 'exam-self', name: `Thi chuẩn ${exam.value!.speed} chữ/phút · ${g.average.toFixed(1)}/10`, kind: 'letters+digits', cpm: exam.value!.speed,
    groups: STANDARD_EXAM.officialGroups * 2, sec: Math.max(1, Math.round((performance.now() - startedAt.value) / 1000)),
    sL: g.letters.score, sD: g.digits.score, avg: g.average, profile: 'clean', ...g.align,
  })
  saved = true
}
function again() { stage.value = 'setup'; exam.value = null; secLeft.value = STANDARD_EXAM.entryMinutes * 60 }
// AI ở mọi trang: khóa khi đang nghe/nhập bản điện; khi có điểm thì trợ lý thấy kết quả.
useAiPageContext(() => stage.value === 'setup' ? {}
  : grade.value ? { data: { exam: 'standard', speed: speed.value, lettersScore: grade.value.letters.score, digitsScore: grade.value.digits.score, average: grade.value.average, accuracyPercent: Math.round(grade.value.align.acc * 100) }, suggestions: ['Nhận xét bài thi chuẩn vừa rồi'] }
    : { locked: EXAM_AI_LOCK })
async function leave() { clearInterval(ticker); player.stop(); await navigateTo('/exam') }
onBeforeUnmount(() => { clearInterval(ticker); player.stop() })
</script>

<template>
  <div class="flex flex-col gap-5" data-guide="page-root">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button type="button" class="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium hover:bg-muted" @click="leave"><ArrowLeft class="size-3.5" />Chọn bài thi</button>
      <Badge variant="outline">Theo quy trình bản gốc</Badge>
    </div>
    <LayoutPageHead title="Thi chuẩn như bản gốc" desc="Hai bản điện mẫu rồi bản điện chính thức, chữ rồi số: 50 nhóm mỗi phần, có đầu điện, nhập lại trong 30 phút, chấm theo nhóm." />

    <Card v-if="stage === 'setup'">
      <CardHeader><CardTitle>Chuẩn bị</CardTitle><CardDescription>Bài thi không thể làm lại giữa chừng: mỗi bản điện chỉ phát một lần.</CardDescription></CardHeader>
      <CardContent class="flex flex-col gap-4">
        <div class="flex flex-col gap-2"><span class="text-sm font-medium">Tốc độ phát</span><Segmented v-model="speedModel" :options="speedOptions" /></div>
        <ol class="list-decimal space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
          <li>Nghe {{ STANDARD_EXAM.sampleCount }} bản điện chữ mẫu ({{ STANDARD_EXAM.sampleGroups }} nhóm), có thể bỏ qua.</li>
          <li>Nghe bản điện chữ chính thức ({{ STANDARD_EXAM.officialGroups }} nhóm 5 chữ cái).</li>
          <li>Nghe {{ STANDARD_EXAM.sampleCount }} bản điện số mẫu, rồi bản điện số chính thức ({{ STANDARD_EXAM.officialGroups }} nhóm 5 chữ số, phát bằng số tắt).</li>
          <li>Nhập lại hai bản điện vào phiếu trong tối đa {{ STANDARD_EXAM.entryMinutes }} phút. Điểm = số nhóm đúng hoàn toàn ÷ tổng nhóm × 10.</li>
        </ol>
        <Button size="lg" class="self-start" @click="start"><Play class="size-4" />Bắt đầu</Button>
      </CardContent>
    </Card>

    <Card v-else-if="stage === 'listen'">
      <CardHeader>
        <div class="flex flex-wrap items-center justify-between gap-2"><CardTitle>{{ phaseLabel }}</CardTitle><Badge :variant="phase?.official ? 'default' : 'secondary'">{{ phase?.official ? 'Chính thức' : 'Mẫu' }} · {{ exam?.speed }} chữ/phút</Badge></div>
        <CardDescription>{{ phase?.official ? 'Ghi lại bản điện bằng giấy hoặc nhớ để nhập sau. Bản điện này chỉ phát một lần.' : 'Bản điện mẫu để làm quen với nhịp phát; không tính điểm.' }}</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        <MorseLamp :on="player.lamp.value" />
        <MorsePlayProgress :elapsed="player.elapsed.value" :total="player.total.value" />
        <div v-if="!phase?.official" class="rounded-lg border bg-muted/40 p-3 font-mono text-sm tracking-wider">{{ message.join(' ') }}</div>
        <div class="flex flex-wrap gap-2">
          <Button v-if="!phaseDone" variant="outline" @click="stopPlaying"><Pause class="size-4" />Dừng</Button>
          <Button v-if="phaseDone" @click="next"><ArrowRight class="size-4" />{{ phaseIdx === (exam?.phases.length ?? 0) - 1 && msgIdx + 1 >= (phase?.messages.length ?? 1) ? 'Sang phần nhập bản điện' : 'Phần tiếp theo' }}</Button>
          <Button v-if="phase && !phase.official" variant="ghost" @click="skipSamples">Bỏ qua bản mẫu</Button>
        </div>
      </CardContent>
    </Card>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
        <div v-if="stage === 'entry'" class="flex items-center gap-2 font-mono text-lg" :class="secLeft < 300 ? 'text-destructive' : ''"><Clock class="size-4" />{{ clock }}<span class="text-xs text-muted-foreground">còn lại · đã nhập {{ filled }}/{{ STANDARD_EXAM.officialGroups * 2 }} nhóm</span></div>
        <div v-else class="text-sm text-muted-foreground">Kết quả bài thi chuẩn</div>
        <Button v-if="stage === 'entry'" @click="finish"><Check class="size-4" />Nộp bài</Button>
      </div>

      <Card v-if="grade">
        <CardHeader><CardTitle>Điểm</CardTitle><CardDescription>Thang 10, tính theo số nhóm đúng hoàn toàn.</CardDescription></CardHeader>
        <CardContent class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-lg border p-4"><span class="text-xs text-muted-foreground">Điểm chữ</span><div class="mt-1 font-mono text-2xl font-semibold">{{ grade.letters.score.toFixed(1) }}</div><span class="text-xs text-muted-foreground">{{ grade.letters.exact }}/{{ grade.letters.groups }} nhóm đúng</span></div>
          <div class="rounded-lg border p-4"><span class="text-xs text-muted-foreground">Điểm số</span><div class="mt-1 font-mono text-2xl font-semibold">{{ grade.digits.score.toFixed(1) }}</div><span class="text-xs text-muted-foreground">{{ grade.digits.exact }}/{{ grade.digits.groups }} nhóm đúng</span></div>
          <div class="rounded-lg border p-4"><span class="text-xs text-muted-foreground">Điểm trung bình</span><div class="mt-1 font-mono text-2xl font-semibold">{{ grade.average.toFixed(1) }}</div><span class="text-xs text-muted-foreground">độ chính xác ký tự {{ Math.round(grade.align.acc * 100) }}%</span></div>
        </CardContent>
        <CardFooter class="flex flex-wrap gap-2">
          <Button variant="outline" @click="showAnswer = !showAnswer">{{ showAnswer ? 'Ẩn đáp án' : 'Xem đáp án' }}</Button>
          <Button @click="again">Thi lại</Button>
          <AiAskButton v-if="standardAiPrompt" :prompt="standardAiPrompt" label="Hỏi AI nhận xét" size="default" />
        </CardFooter>
      </Card>

      <section v-for="part in [{ key: 'letters', title: 'Phiếu nhập bản điện chữ', digits: false }, { key: 'digits', title: 'Phiếu nhập bản điện số', digits: true }] as const" :key="part.key" class="rounded-xl border bg-card p-4">
        <h2 class="mb-1 text-sm font-semibold">{{ part.title }}</h2>
        <p class="mb-3 font-mono text-xs text-muted-foreground">MSG {{ part.digits ? '%' : 'ENG' }} NR {{ (exam?.nr ?? '').padStart(5, '0') }} {{ STANDARD_EXAM.officialGroups }} =</p>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <div v-for="i in STANDARD_EXAM.officialGroups" :key="i" class="flex flex-col gap-0.5">
            <span class="text-[10px] text-muted-foreground">{{ i }}</span>
            <input
              :data-cell="`${part.key}-${i - 1}`" :value="(part.key === 'letters' ? typedLetters : typedDigits)[i - 1]" :disabled="stage !== 'entry'" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"
              :inputmode="part.digits ? 'numeric' : 'text'" :aria-label="`${part.title}, nhóm ${i}`"
              class="h-10 w-full rounded-md border bg-background px-2 text-center font-mono uppercase tracking-widest disabled:opacity-100"
              :class="stage === 'result' ? ((part.key === 'letters' ? typedLetters : typedDigits)[i - 1] === (part.key === 'letters' ? letterAnswer : digitAnswer)[i - 1] ? 'border-success bg-success/10' : 'border-destructive bg-destructive/10') : ''"
              @input="onCell(part.key, i - 1, $event)" @keydown="onCellKey(part.key, i - 1, $event)"
            >
            <span v-if="showAnswer && stage === 'result'" class="text-center font-mono text-[11px] tracking-widest text-muted-foreground">{{ (part.key === 'letters' ? letterAnswer : digitAnswer)[i - 1] }}</span>
          </div>
        </div>
        <p class="mt-3 text-xs text-muted-foreground">Dấu "=" đứng trước và "+" đứng sau bản điện khi phát; ô nhập chỉ gồm các nhóm ở giữa.</p>
      </section>
    </template>
  </div>
</template>
