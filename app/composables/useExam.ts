import type { AlignResult, GroupGrade, Settings } from '~/types'
import { EXAM_CONFIG, EXAM_STEPS, limitFor, type ExamMode } from '~/config/exam'
import { alignGroups, buildTimeline, DIGITS, gradeGroups, LETTERS, mergeAlign, randomGroups } from '~/utils/morse'
import { frame, newNr } from '~/utils/messages'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'

export interface ExamBank { letters: string[]; digits: string[] }
export interface ExamAnswers { letters: string[]; digits: string[]; sampL: string[]; sampD: string[]; nr: string }
export interface ExamOutcome { gL: GroupGrade; gD: GroupGrade; tot: AlignResult; avg: number; used: number }
export type ExamPhase = 'login' | 'intro' | 'run' | 'result'

const makeAnswers = (bank: ExamBank | null, n: number): ExamAnswers => ({
  letters: bank ? bank.letters : randomGroups(n, LETTERS), digits: bank ? bank.digits : randomGroups(n, DIGITS),
  sampL: randomGroups(6, LETTERS), sampD: randomGroups(6, DIGITS), nr: newNr(),
})

/** Toàn bộ trạng thái và hành động của phòng thi (5 bước, đồng hồ, chấm điểm, ghi lịch sử). */
export function useExam(mode: ExamMode) {
  const M = EXAM_CONFIG[mode]
  const settings = useSettingsStore()
  const sessions = useSessionsStore()
  const { push } = useToast()
  const player = useMorsePlayer()
  const user = useLocalRef('exam-user', { name: '', pass: '' })
  const bank = useSyncedRecord<ExamBank | null>('bank', 'pref', null)

  const phase = ref<ExamPhase>(M.official ? 'login' : 'intro')
  const pick = ref(20)
  const count = computed(() => (bank.value ? bank.value.letters.length : pick.value))
  const limit = computed(() => limitFor(count.value))
  const teacherOpen = ref(false)
  const ans = ref<ExamAnswers | null>(null)
  const step = ref(0)
  const done = ref<Record<string, boolean>>({})
  const typed = ref<{ letters: string[]; digits: string[] }>({ letters: [], digits: [] })
  const left = ref(limit.value)
  const result = ref<ExamOutcome | null>(null)
  let listenSec = 0

  // Tốc độ: lấy từ cài đặt chung nhưng không thấp hơn mức tối thiểu của bài (mức nâng cao ≥ 60 ký tự/phút).
  const gpm = computed(() => Math.max(M.minGpm, settings.s.gpm))
  const cpm = computed(() => gpm.value * 5)
  const raised = computed(() => settings.s.gpm < M.minGpm)
  // Bài thi luôn dùng giãn cách chuẩn; bài chính thức không lệch cao độ/méo để công bằng giữa thí sinh.
  const aud = computed<Settings>(() => M.official
    ? { ...settings.s, charSpace: 1, wordSpace: 1, pitchJitter: 0, distortion: 0, profile: M.profile!, randomize: true, noiseVol: 30 }
    : { ...settings.s, charSpace: 1, wordSpace: 1 })

  function start() {
    ans.value = makeAnswers(bank.value, count.value)
    step.value = 0; done.value = {}; typed.value = { letters: [], digits: [] }; result.value = null
    left.value = limit.value; listenSec = 0; phase.value = 'run'
  }
  const reset = () => { player.stop(); phase.value = M.official ? 'login' : 'intro' }

  // Đồng hồ nhập số liệu: hết giờ thì tự nộp bài.
  let timer: ReturnType<typeof setInterval> | undefined
  watch([phase, step], () => {
    clearInterval(timer)
    if (phase.value !== 'run' || step.value !== 4) return
    timer = setInterval(() => {
      if (left.value <= 1) { clearInterval(timer); left.value = 0; submit(true); return }
      left.value--
    }, 1000)
  })
  onBeforeUnmount(() => clearInterval(timer))

  function submit(auto = false) {
    const a = ans.value!
    clearInterval(timer)
    const gL = gradeGroups(a.letters, typed.value.letters), gD = gradeGroups(a.digits, typed.value.digits)
    const tot = mergeAlign([alignGroups(a.letters, typed.value.letters), alignGroups(a.digits, typed.value.digits)])
    const used = limit.value - left.value
    const r: ExamOutcome = { gL, gD, tot, avg: Math.round((gL.score + gD.score) * 50) / 100, used }
    result.value = r; phase.value = 'result'
    sessions.record({ mode: 'exam-' + mode, cpm: cpm.value, groups: count.value * 2, sec: Math.round(used + listenSec), profile: aud.value.profile, name: user.value.name || '', sL: gL.score, sD: gD.score, avg: r.avg, ...tot })
    if (auto) push('Hết giờ — bài đã được nộp tự động.')
  }

  // --- các bước nghe ---
  const stepDef = computed(() => EXAM_STEPS[step.value]!)
  const played = computed(() => !!done.value[stepDef.value.key])
  const locked = computed(() => M.official && played.value && !stepDef.value.key.startsWith('samp'))
  function playStep() {
    const s = stepDef.value, a = ans.value!
    if (s.key === 'enter') return
    const g = a[s.key].join(' ')
    const text = s.key === 'letters' ? frame(g, { header: true, nr: a.nr, kind: 'letters' }) : s.key === 'digits' ? frame(g, { header: true, nr: a.nr, kind: 'digits' }) : g
    const tl = buildTimeline(text, toTimingOpts({ ...settings.s, gpm: gpm.value, charSpace: 1, wordSpace: 1 }, { abbrev: s.key === 'sampD' || s.key === 'digits' }))
    void player.play(tl, toPlayOpts(aud.value), () => { listenSec += tl.total; done.value = { ...done.value, [s.key]: true } })
  }
  const next = () => { player.stop(); step.value++ }

  useHotkeys(() => {
    if (phase.value === 'intro') return { enter: start }
    if (phase.value === 'run' && step.value < 4) {
      return {
        space: () => { if (player.playing.value) player.stop(); else if (!locked.value) playStep() },
        enter: () => { if (player.playing.value) return; if (played.value) next(); else playStep() },
        esc: () => player.stop(),
        r: () => { if (!locked.value && !player.playing.value) playStep() },
      }
    }
    if (phase.value === 'run') return { 'ctrl+enter': () => submit(false) }
    return {}
  })

  return reactive({
    mode, M, user, bank, phase, pick, count, limit, teacherOpen, ans, step, done, typed, left, result,
    gpm, cpm, raised, aud, player, stepDef, played, locked,
    start, reset, submit, playStep, next,
  })
}
export type ExamState = ReturnType<typeof useExam>
