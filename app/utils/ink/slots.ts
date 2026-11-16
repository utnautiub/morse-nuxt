// Ô viết tay theo từng ký tự của bản điện đang phát: ký tự thứ k trong tín hiệu ↔ ô nào trên bảng điện.
// Hàm thuần để kiểm thử được; giao diện chỉ việc hiển thị.

export type InkSlotKind = 'open' | 'body' | 'close'
export interface InkSlot {
  /** Thứ tự trong chuỗi phát (kể cả dấu mở "=" và kết "+"). */
  n: number
  /** Chỉ số ký tự trong chuỗi phát (khớp `Timeline.chars[n].idx`). */
  src: number
  ch: string
  kind: InkSlotKind
  /** Nhóm chứa ký tự (chỉ với kind = 'body'), tính từ 0. */
  group: number
  /** Vị trí trong nhóm, từ 0. */
  pos: number
  /** Thứ tự trong phần thân (không tính "=" "+"), từ 0; -1 nếu là dấu khung. */
  body: number
}

/**
 * Tách chuỗi phát thành các ô. Khi `framed` (có đầu điện) thì token đầu "=" và token cuối "+" là ô khung.
 * Ký tự ngoài khoảng trắng đều là một ô, đúng với cách `buildTimeline` đánh số ký tự.
 */
export function buildInkSlots(playText: string, framed: boolean): InkSlot[] {
  const slots: InkSlot[] = []
  const tokens: { text: string; start: number }[] = []
  const re = /\S+/g
  for (let m = re.exec(playText); m; m = re.exec(playText)) tokens.push({ text: m[0], start: m.index })
  let body = 0
  tokens.forEach((tok, ti) => {
    const open = framed && ti === 0 && tok.text === '='
    const close = framed && ti === tokens.length - 1 && ti > 0 && tok.text === '+'
    const group = framed ? ti - 1 : ti
    ;[...tok.text].forEach((ch, pos) => {
      const kind: InkSlotKind = open ? 'open' : close ? 'close' : 'body'
      slots.push({ n: slots.length, src: tok.start + pos, ch, kind, group: kind === 'body' ? group : -1, pos, body: kind === 'body' ? body++ : -1 })
    })
  })
  return slots
}

/** Số ký tự đã phát xong hẳn tại thời điểm `elapsed` (giây): các ký tự có thời điểm kết thúc ≤ elapsed. */
export function heardCount(chars: { e: number }[], elapsed: number): number {
  let lo = 0, hi = chars.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (chars[m]!.e <= elapsed) lo = m + 1; else hi = m }
  return lo
}

/** Ô cần viết tiếp theo = ô đầu tiên chưa có nét (cũng chưa bị bỏ qua). -1 nếu đã đủ. */
export function nextSlot(done: ReadonlyArray<boolean>): number {
  const i = done.findIndex(v => !v)
  return i < 0 ? -1 : i
}

/** Gom các ô thân thành từng nhóm (để dựng bảng và chuỗi nhập sau khi chấm). */
export function bodyGroups(slots: InkSlot[]): InkSlot[][] {
  const out: InkSlot[][] = []
  for (const s of slots) if (s.kind === 'body') (out[s.group] ||= []).push(s)
  return out.filter(Boolean)
}

/** Ghép chuỗi nhập từ kết quả từng ô thân: chuỗi theo nhóm, ô trống bỏ qua, ô sai lấy chữ AI đọc hoặc "?". */
export function typedFromGrades(slots: InkSlot[], verdicts: ('ok' | 'bad' | 'blank')[], reads: (string | undefined)[]): string {
  return bodyGroups(slots).map(g => g.map((s) => {
    const v = verdicts[s.body]
    if (v === 'ok') return s.ch
    if (v === 'blank' || v == null) return ''
    const r = reads[s.body]?.toUpperCase()
    return r && r !== '?' && r !== s.ch ? r : '?'
  }).join('')).join(' ').replace(/ +$/, '')
}
