import type { AlignResult } from '~/types'
import { TIMING_CALIBRATION, type TrainVariant } from '~/config/training'
import { alignStats, buildTimeline, DIGITS, KOCH, LETTERS, normalizeKochFocusCharacters, randomGroups } from '~/utils/morse'
import { frame, FRAME_TOKENS, generate, GROUP_KINDS, DIGIT_KINDS, kindOf, newNr } from '~/utils/messages'
import { adaptiveWeights, buildReflexMemory, weightedGroups } from '~/utils/stats'
import { encodeMp3, loadLame, renderPCM, toPlayOpts, toTimingOpts } from '~/utils/audio'
import { makeZip, saveFile } from '~/utils/files'
import { DEFAULT_NAMES } from '~/config/names'

/** Tham số của một trang luyện (được nhớ riêng cho từng phương pháp). */
export interface TrainParams {
  kind: string; count: number; ramp: boolean; rampFrom: number; rampTo: number
  autoNext: boolean; level: number; pool: 'both' | 'letters' | 'digits' | 'koch'; waterfall: boolean
}
const POOLS: Record<string, string[]> = { both: [...LETTERS, ...DIGITS], letters: LETTERS, digits: DIGITS }

/**
 * Toàn bộ trạng thái và hành động của một trang luyện thu: tạo bản điện, phát, chấm, ghi lịch sử, đọc lại, ghi tệp.
 * Giao diện chỉ việc hiển thị (components/training/*). Trả về `reactive` nên template dùng `t.text`, `t.play()`… không cần `.value`.
 */
export function useTraining(variant: TrainVariant) {
  const settings = useSettingsStore()
  const sessions = useSessionsStore()
  const route = useRoute()
  const { push } = useToast()
  const player = useMorsePlayer()
  const speaker = useSpeaker()

  // --- tham số (nhớ theo phương pháp, được đồng bộ) ---
  const defaults: TrainParams = { kind: 'letters', count: variant === 'koch' ? 10 : 20, ramp: false, rampFrom: 10, rampTo: 30, autoNext: false, level: 1, pool: 'both', waterfall: false }
  const stored = useSyncedRecord<Partial<TrainParams>>('tr-' + variant, 'pref', {})
  const P = computed<TrainParams>(() => ({ ...defaults, ...stored.value }))
  const setP = (patch: Partial<TrainParams>) => { stored.value = { ...P.value, ...patch } }
  // Lộ trình tùy chỉnh có thể bật chế độ thu nước chảy qua query; lưu lại để giữ lựa chọn khi quay lại trang.
  watch(() => route.query.waterfall, (value) => { if (value === '1' && !P.value.waterfall) setP({ waterfall: true }) }, { immediate: true })

  const kindId = computed(() => (variant === 'koch' ? 'letters' : variant === 'adaptive' ? 'mixed5' : P.value.kind))
  const K = computed(() => kindOf(kindId.value))
  const isGroup = computed(() => GROUP_KINDS.includes(kindId.value))
  const digitsOnly = computed(() => DIGIT_KINDS.includes(kindId.value))
  // Thiết lập đầu bản điện dùng chung toàn ứng dụng, không còn tách theo từng phương pháp.
  const useHeader = computed(() => settings.s.header)
  const pool = computed(() => (P.value.pool === 'koch' ? KOCH.slice(0, P.value.level + 1) : POOLS[P.value.pool] || POOLS.both!))
  /** Ký tự do Huấn luyện viên đề xuất; khi có query chars, mọi phương pháp chỉ tạo bản điện từ nhóm này. */
  const focusCharacters = computed(() => normalizeKochFocusCharacters(route.query.chars))
  const customKochChars = computed(() => variant === 'koch' ? focusCharacters.value : [])

  /** Tạo nội dung bản điện mới theo phương pháp. */
  function gen(pp: TrainParams = P.value): string {
    if (focusCharacters.value.length) return randomGroups(pp.count, focusCharacters.value).join(' ')
    if (variant === 'koch') return randomGroups(pp.count, customKochChars.value.length ? customKochChars.value : KOCH.slice(0, pp.level + 1)).join(' ')
    if (variant === 'adaptive') {
      const pl = pp.pool === 'koch' ? KOCH.slice(0, pp.level + 1) : POOLS[pp.pool] || POOLS.both!
      return weightedGroups(pp.count, adaptiveWeights(pl, sessions.table, buildReflexMemory(sessions.all, Date.now()))).join(' ')
    }
    return generate(pp.kind, pp.count)
  }

  // --- bản điện hiện tại và lịch sử các bài đã tạo ---
  const text = ref(gen())
  const hasDigits = computed(() => ['digits', 'num3', 'mixed5', 'military', 'stamp'].includes(kindId.value) || /\d/.test(text.value) || focusCharacters.value.some(character => /\d/.test(character)) || (variant === 'koch' && KOCH.slice(0, P.value.level + 1).some(character => /\d/.test(character))))
  const nr = ref(newNr())
  const hist = ref<{ text: string; nr: string }[]>([{ text: text.value, nr: nr.value }])
  const hi = ref(0)
  const editing = ref(false)
  const show = ref(!settings.s.hideAnswerByDefault)
  const focusMode = ref(false)
  watch(() => route.query.waterfall, (value) => { if (value === '1') show.value = false }, { immediate: true })
  const typed = ref('')
  const res = ref<AlignResult | null>(null)

  watch(() => settings.s.hideAnswerByDefault, (hide) => {
    // Cài đặt thay đổi áp dụng ngay khi chưa vào chế độ tập trung; giữa bài chỉ áp dụng lượt sau.
    if (!focusMode.value) show.value = !hide
  })

  watch(focusMode, (active) => {
    if (typeof document === 'undefined') return
    document.body.classList.toggle('training-focus-active', active)
  }, { flush: 'post' })
  onBeforeUnmount(() => {
    if (typeof document !== 'undefined') document.body.classList.remove('training-focus-active')
  })

  function splitAtNonSpace(value: string, maxChars: number): { visible: string; pending: string } {
    if (maxChars <= 0) return { visible: '', pending: value }
    let cursor = 0
    let committed = 0
    while (cursor < value.length && committed < maxChars) {
      const ch = value[cursor]!
      cursor++
      if (!/\s/.test(ch)) committed++
    }
    return { visible: value.slice(0, cursor), pending: value.slice(cursor) }
  }
  const waterfallSignalCount = computed(() => {
    if (player.idx.value < 0) return 0
    const start = playText.value.indexOf(text.value)
    if (start < 0) return 0
    const end = start + text.value.length
    return tl.value.chars.slice(0, player.idx.value + 1).filter(char => char.idx >= start && char.idx < end).length
  })
  const waterfallDisplay = computed(() => {
    if (!P.value.waterfall) return { visible: typed.value, pending: '' }
    return splitAtNonSpace(typed.value, Math.max(0, waterfallSignalCount.value - 1))
  })

  const playText = computed(() => frame(text.value, { header: useHeader.value, nr: nr.value, kind: kindId.value }))
  const skip = computed(() => (useHeader.value ? FRAME_TOKENS : 0))
  function timingFor(body: string) {
    const kindCanContainDigits = ['digits', 'num3', 'mixed5', 'military', 'stamp'].includes(kindId.value)
    // Khớp quy ước phần mềm luyện bản điện cũ: nhóm 5 chữ (hoặc 3 số)
    // ngăn nhau bằng khoảng nghỉ xấp xỉ 12 đơn vị; nội dung văn bản thường
    // vẫn dùng chuẩn 7 đơn vị. 11.9 bù sai số làm tròn thời lượng của bản cũ.
    const groupSize = GROUP_KINDS.includes(kindId.value) ? 5 : kindId.value === 'num3' ? 3 : undefined
    return toTimingOpts(settings.s, {
      abbrev: settings.s.abbrev && (kindCanContainDigits || /\d/.test(body)),
      groupSize,
      groupSpaceUnits: groupSize ? TIMING_CALIBRATION.groupSpaceUnits : undefined,
      frameGapUnits: TIMING_CALIBRATION.frameGapUnits,
      ramp: variant === 'speed' && P.value.ramp ? { from: P.value.rampFrom * 5, to: P.value.rampTo * 5 } : null,
    })
  }
  const timing = computed(() => timingFor(text.value))
  const tl = computed(() => buildTimeline(playText.value, timing.value))
  const tokenCount = computed(() => text.value.split(' ').filter(Boolean).length)
  const curSrc = computed(() => {
    const c = tl.value.chars[player.idx.value]
    // MorseMessageView dùng chỉ số nguồn zero-based; không cộng 1 kẻo tô trước một ký tự.
    return player.idx.value >= 0 && c ? c.idx : -1
  })
  /** Vị trí ký tự đang được tô (theo giọng đọc nếu đang đọc, ngược lại theo tín hiệu). */
  const curSrcAll = computed(() => (speaker.speaking.value && speaker.idx.value >= 0 ? Math.max(0, playText.value.indexOf(text.value)) + speaker.idx.value : curSrc.value))
  const progress = computed(() => (player.playing.value || player.elapsed.value ? { elapsed: player.elapsed.value, total: player.total.value } : { elapsed: 0, total: tl.value.total }))

  function remember(t: string, n: string) {
    const nh = [...hist.value.slice(0, hi.value + 1), { text: t, nr: n }].slice(-30)
    hist.value = nh; hi.value = nh.length - 1
  }
  /** Tạo bản điện mới (không phát). */
  function makeMsg(patch: Partial<TrainParams> = {}): string {
    if (Object.keys(patch).length) setP(patch)
    const t = gen({ ...P.value, ...patch }), n = newNr()
    text.value = t; nr.value = n; typed.value = ''; res.value = null
    show.value = !settings.s.hideAnswerByDefault
    remember(t, n)
    return t
  }

  watch(focusCharacters, (next, previous) => {
    if (next.join('') !== (previous || []).join('')) makeMsg()
  })

  // --- phát ---
  function playNow(t: string, n: string) {
    const tlx = buildTimeline(frame(t, { header: useHeader.value, nr: n, kind: kindId.value }), timingFor(t))
    void player.play(tlx, toPlayOpts(settings.s), () => {
      if (!P.value.autoNext) return
      const nt = gen(), nn = newNr()
      text.value = nt; nr.value = nn; typed.value = ''; res.value = null; remember(nt, nn)
      setTimeout(() => playNow(nt, nn), 900)
    })
  }
  function play() {
    if (!text.value.trim()) { push('Chưa có bản điện để phát.', 'warn'); return }
    focusMode.value = true
    if (settings.s.hideAnswerByDefault) show.value = false
    speaker.stop(); playNow(text.value, nr.value)
  }
  const toggle = () => (player.playing.value ? player.stop() : play())
  const replay = () => { speaker.stop(); player.stop(); setTimeout(play, 30) }
  function newAndPlay() {
    speaker.stop()
    focusMode.value = true
    if (settings.s.hideAnswerByDefault) show.value = false
    const t = makeMsg()
    setTimeout(() => playNow(t, nr.value), 60)
  }
  const stopAll = () => { player.stop(); speaker.stop(); focusMode.value = false }
  const exitFocusMode = () => { player.stop(); speaker.stop(); focusMode.value = false }
  const enterFocusMode = () => { focusMode.value = true }
  const onGlobalFocusExit = () => { if (focusMode.value) exitFocusMode() }
  onMounted(() => window.addEventListener('morse:exit-focus', onGlobalFocusExit))
  onBeforeUnmount(() => window.removeEventListener('morse:exit-focus', onGlobalFocusExit))
  /** Bài trước (d = -1) / bài sau (d = +1); ở cuối danh sách thì tạo bài mới và phát. */
  function go(d: number) {
    const j = hi.value + d
    if (j < 0) return
    if (j >= hist.value.length) { newAndPlay(); return }
    player.stop(); hi.value = j
    text.value = hist.value[j]!.text; nr.value = hist.value[j]!.nr; typed.value = ''; res.value = null
  }

  // --- chấm bài thu của người dùng và ghi lịch sử ---
  function check() {
    if (!typed.value.trim()) return
    const r = alignStats(text.value, typed.value)
    res.value = r
    focusMode.value = false
    sessions.record({ mode: variant, kind: kindId.value, cpm: timing.value.cpm, groups: tokenCount.value, sec: Math.round(player.elapsed.value || tl.value.total), profile: settings.s.profile, ...r })
    const a = Math.round(r.acc * 100)
    if (variant === 'koch') {
      if (r.acc >= 0.9 && P.value.level < KOCH.length - 1) push(`Chính xác ${a}% — bạn có thể lên mức ${P.value.level + 1}.`, 'ok')
      else if (r.acc >= 0.9) push('Bạn đã học hết bảng ký tự!', 'ok')
      else push(`Chính xác ${a}% — cần trên 90% để lên mức.`)
    } else push(`Chính xác ${a}% — đã lưu vào lịch sử.`, 'ok')
  }
  const nextLevel = () => makeMsg({ level: Math.min(KOCH.length - 1, P.value.level + 1) })
  const prevLevel = () => makeMsg({ level: Math.max(1, P.value.level - 1) })

  // --- đọc lại bằng giọng nói ---
  const readCpm = ref(60)
  const readStyle = ref<'voice' | 'names'>('voice')
  const names = useSyncedRecord<Record<string, string> | null>('names', 'pref', null)
  const hasNames = computed(() => !!names.value && Object.keys(names.value).some(k => /[A-Z]/.test(k) && names.value![k]))
  function read() {
    player.stop()
    void speaker.speak(text.value, readCpm.value, settings.s.vol / 100, readStyle.value === 'names' ? { ...DEFAULT_NAMES, ...(names.value || {}) } : null)
  }

  // --- ghi bản điện ra tệp (.zip chỉ chứa MP3 và đáp án) ---
  const exp = ref({ count: 1, name: 'ban_dien', answers: true })
  const busy = ref(false)
  async function exportFiles() {
    busy.value = true
    try {
      const lame = await loadLame()
      if (!lame) throw new Error('Bộ mã hóa MP3 chưa sẵn sàng trong tài nguyên cục bộ. Hãy mở ứng dụng khi có mạng để cập nhật/cache tài nguyên rồi thử lại; ứng dụng sẽ không xuất tệp WAV thay thế.')
      const files: { name: string; data: string | Uint8Array }[] = [], lines: string[] = []
      for (let i = 0; i < exp.value.count; i++) {
        const t = i === 0 ? text.value : gen(), n = newNr()
        const { data, rate } = await renderPCM(buildTimeline(frame(t, { header: useHeader.value, nr: n, kind: kindId.value }), timingFor(t)), toPlayOpts(settings.s))
        files.push({ name: `${exp.value.name}_${i + 1}.mp3`, data: encodeMp3(lame, data, rate) })
        const gs = t.split(' ')
        let body = ''
        for (let k = 0; k < gs.length; k += 5) body += gs.slice(k, k + 5).join(' ') + '\n'
        lines.push(`Bản điện ${i + 1} — ${gs.length} ${K.value.unit}, ${timing.value.cpm} chữ/phút${settings.s.charSpace > 1 ? ', giãn cách x' + settings.s.charSpace : ''}\n${body}`)
      }
      if (exp.value.answers) files.push({ name: `${exp.value.name}_dap_an.txt`, data: lines.join('\n') })
      saveFile(`${exp.value.name}.zip`, makeZip(files))
      push('Đã tạo tệp nén chứa các bản điện MP3.', 'ok')
    } catch (e) { push('Không thể ghi tệp: ' + ((e as Error)?.message || 'lỗi không xác định'), 'error') }
    busy.value = false
  }

  useHotkeys(() => ({
    space: toggle, r: replay, enter: newAndPlay, esc: stopAll,
    up: () => settings.set({ gpm: Math.min(50, settings.s.gpm + 1) }),
    down: () => settings.set({ gpm: Math.max(3, settings.s.gpm - 1) }),
    left: () => go(-1), right: () => go(1), 'ctrl+enter': check,
  }))

  return reactive({
    variant, P, setP, kindId, K, isGroup, digitsOnly, hasDigits, useHeader, pool, customKochChars, focusCharacters,
    text, nr, hist, hi, editing, show, focusMode, typed, res, waterfallDisplay, playText, skip, timing, tl, tokenCount, curSrcAll, progress,
    player, speaker, makeMsg, play, toggle, newAndPlay, stopAll, go, check, nextLevel, prevLevel,
    enterFocusMode, exitFocusMode,
    readCpm, readStyle, hasNames, read, exp, busy, exportFiles,
  })
}
export type TrainingState = ReturnType<typeof useTraining>
