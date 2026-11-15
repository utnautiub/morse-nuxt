import type { TrainingState } from '~/composables/useTraining'
import { buildInkSlots, flyInk, heardCount, nextSlot, typedFromGrades, type InkSlot } from '~/utils/ink'
import { gradeHandwriting, requestHandwritingRead, UNREADABLE } from '~/utils/handwriting'

/** Cách hiện bảng viết tay: 'popup' chỉ hiện khi có ký tự vừa nghe xong cần viết; 'dock' luôn hiện. */
export type InkMode = 'off' | 'popup' | 'dock'
/** Một ô đã viết: `svg` để hiển thị trên bảng điện, `png` để nhờ AI đọc. `landed` = nét chữ đã bay tới nơi. */
export interface InkCell { svg: string; png: string; skipped: boolean; landed: boolean }

/**
 * Nhập bản thu bằng chữ viết tay (Beta) cho trang luyện thu: nghe xong ký tự nào thì viết ký tự đó vào bảng vẽ,
 * nét chữ bay xuống ô tương ứng của bảng điện. Ô được điền theo thứ tự (hàng đợi), nên viết chậm hơn tín hiệu vẫn không lệch ô.
 * Chấm bài: AI đọc chữ viết (nếu bật) hoặc tự đánh dấu đúng/sai; kết quả đưa về `t.typed` rồi dùng đường chấm sẵn có.
 */
export function useInkEntry(t: TrainingState) {
  const mode = useLocalRef<InkMode>('ink-mode', 'off')
  const autoSend = useLocalRef('ink-auto-send', true)
  /** Gợi ý (dùng chung với trang /write): hiện mã chấm–gạch và/hoặc chính ký tự cần viết. */
  const hintMorse = useLocalRef('write-hint-morse', false)
  const hintChar = useLocalRef('write-hint-char', false)
  const consent = useAiConsent()
  const aiSettings = useAiChatSettings()

  const enabled = computed(() => mode.value !== 'off')
  const slots = computed<InkSlot[]>(() => buildInkSlots(t.playText, t.useHeader))
  const bodySlots = computed(() => slots.value.filter(s => s.kind === 'body'))
  const cells = ref<Record<number, InkCell>>({})
  const phase = ref<'write' | 'review'>('write')
  const marks = ref<Record<number, boolean>>({})
  const reads = ref<Record<number, string>>({})
  const aiBusy = ref(false)
  const aiError = ref('')
  const drawing = ref(false)
  const armed = ref(false)

  const done = computed(() => slots.value.map(s => !!cells.value[s.n]))
  /** Ô sẽ nhận nét chữ kế tiếp; -1 nếu đã đủ. */
  const cursor = computed(() => nextSlot(done.value))
  const current = computed<InkSlot | null>(() => cursor.value < 0 ? null : slots.value[cursor.value] ?? null)
  /** Số ký tự đã nghe xong hẳn (chỉ tính sau khi bài này đã được phát). */
  const heard = computed(() => armed.value ? heardCount(t.tl.chars, t.player.elapsed) : 0)
  const pending = computed(() => Math.max(0, Math.min(heard.value, slots.value.length) - (cursor.value < 0 ? slots.value.length : cursor.value)))
  const writtenCount = computed(() => bodySlots.value.filter(s => cells.value[s.n]?.svg).length)
  const graded = computed(() => phase.value === 'review' && !!t.res)
  const aiReady = computed(() => consent.enabled.value && !!aiSettings.value.apiKey.trim())
  const padVisible = computed(() => enabled.value && phase.value === 'write' && !t.res && cursor.value >= 0 && (mode.value === 'dock' || pending.value > 0 || drawing.value))

  function reset() { cells.value = {}; marks.value = {}; reads.value = {}; phase.value = 'write'; aiError.value = ''; drawing.value = false; armed.value = false }
  watch(() => t.playText, reset)
  watch(() => t.player.playing, (on) => { if (on) armed.value = true })
  // Chấm xong rồi mà bản điện được tạo mới thì t.res bị xóa: quay lại chế độ viết.
  watch(() => t.res, (r) => { if (!r && phase.value === 'review' && !Object.keys(cells.value).length) phase.value = 'write' })

  function setMode(next: InkMode) {
    mode.value = next
    if (next !== 'off' && t.P.waterfall) t.setP({ waterfall: false })
    if (next === 'off') reset()
  }

  /** Cuộn bảng điện để ô đích nằm trong vùng nhìn thấy (CSS `scroll-margin` chừa chỗ cho bảng vẽ). */
  function reveal(el: Element) { if (typeof (el as HTMLElement).scrollIntoView === 'function') (el as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' }) }

  /** Nhận nét chữ vừa viết: giữ chỗ ngay (để ký tự sau vào ô kế tiếp) rồi cho nét bay xuống, đáp xong mới hiện trong ô. */
  async function submit(cell: { svg: string; png: string }, from: DOMRect) {
    const at = cursor.value
    if (at < 0) return
    cells.value = { ...cells.value, [at]: { ...cell, skipped: false, landed: false } }
    const target = typeof document === 'undefined' ? null : document.querySelector(`[data-ink-slot="${at}"]`)
    if (target) {
      reveal(target)
      await nextTick()
      await flyInk(cell.svg, from, target)
    }
    const c = cells.value[at]
    if (c) cells.value = { ...cells.value, [at]: { ...c, landed: true } }
  }
  /** Bỏ qua ký tự hiện tại (không kịp nghe/viết): ô để trống, con trỏ sang ô kế tiếp. */
  function skip() {
    const at = cursor.value
    if (at < 0) return
    cells.value = { ...cells.value, [at]: { svg: '', png: '', skipped: true, landed: true } }
  }

  // --- chấm ---
  function review() { if (writtenCount.value) phase.value = 'review' }
  function backToWrite() { if (!t.res) phase.value = 'write' }
  /** Chạm một ô đã viết để đổi nhãn: chưa chấm → đúng → sai → chưa chấm. */
  function cycleMark(body: number) {
    if (graded.value) return
    const m = { ...marks.value }
    if (!(body in m)) m[body] = true
    else if (m[body]) m[body] = false
    else delete m[body]
    marks.value = m
  }
  /** Nhận xét hiện tại của một ô thân (để tô màu): 'ok' | 'bad' | 'none'. */
  function markOf(body: number): 'ok' | 'bad' | 'none' {
    if (body in marks.value) return marks.value[body] ? 'ok' : 'bad'
    const r = reads.value[body]
    const s = bodySlots.value[body]
    if (r && s && r !== UNREADABLE) return r.toUpperCase() === s.ch ? 'ok' : 'bad'
    return 'none'
  }
  async function askAi() {
    aiError.value = ''
    const idx = bodySlots.value.filter(s => cells.value[s.n]?.svg)
    if (!idx.length) { aiError.value = 'Chưa có ký tự nào được viết.'; return }
    aiBusy.value = true
    try {
      const out = await requestHandwritingRead({ apiKey: aiSettings.value.apiKey, model: aiSettings.value.model, images: idx.map(s => cells.value[s.n]!.png), pool: 'both' })
      const next: Record<number, string> = {}
      idx.forEach((s, k) => { next[s.body] = out[k] ?? UNREADABLE })
      reads.value = next
    } catch (error) { aiError.value = error instanceof Error ? error.message : 'Không gọi được AI.' }
    finally { aiBusy.value = false }
  }
  /** Chốt điểm: đổi kết quả từng ô thành chuỗi nhập rồi dùng đường chấm chung của trang luyện. */
  function grade() {
    const g = gradeHandwriting(
      bodySlots.value.map(s => s.ch),
      bodySlots.value.map((s, i) => reads.value[i]),
      bodySlots.value.map((_, i) => (i in marks.value ? marks.value[i] : null)),
      bodySlots.value.map(s => !!cells.value[s.n]?.svg),
    )
    t.typed = typedFromGrades(slots.value, g.verdicts, bodySlots.value.map((_, i) => reads.value[i]))
    if (t.typed.trim()) t.check()
    else t.typed = ''
  }

  return reactive({
    mode, autoSend, hintMorse, hintChar, abbrev: computed(() => !!t.timing.abbrev), enabled, slots, cells, phase, marks, reads, aiBusy, aiError, aiReady, drawing,
    cursor, current, pending, writtenCount, graded, padVisible, bodySlots,
    setMode, submit, skip, review, backToWrite, cycleMark, markOf, askAi, grade, reset,
  })
}
export type InkEntry = ReturnType<typeof useInkEntry>
