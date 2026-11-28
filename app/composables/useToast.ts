/**
 * Thông báo ngắn dùng chung cho cả ứng dụng (singleton), hiển thị bởi <Toaster />.
 *
 *   const toast = useToast()
 *   toast.success('Đã lưu.')
 *   toast.error('Không kết nối được máy chủ.', { action: { label: 'Thử lại', run: retry } })
 *   toast.push('Thông báo', 'warn', { title: 'Lưu ý' })      // cách gọi cũ vẫn dùng được
 */
export type ToastKind = 'info' | 'ok' | 'warn' | 'error'
export interface ToastAction { label: string; run: () => void }
export interface ToastOptions { title?: string; duration?: number; action?: ToastAction }
export interface ToastItem {
  id: number; msg: string; kind: ToastKind; title?: string; action?: ToastAction
  duration: number; remaining: number; startedAt: number; paused: boolean
}

const items = ref<ToastItem[]>([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
let seq = 0
const MAX = 4
/** Lỗi / lưu ý hiện lâu hơn để kịp đọc. */
const DURATION: Record<ToastKind, number> = { ok: 3500, info: 4500, warn: 6000, error: 7000 }

function dismiss(id: number) {
  clearTimeout(timers.get(id)); timers.delete(id)
  items.value = items.value.filter(x => x.id !== id)
}
function schedule(t: ToastItem) {
  clearTimeout(timers.get(t.id))
  t.startedAt = Date.now()
  timers.set(t.id, setTimeout(() => dismiss(t.id), t.remaining))
}
function pause(id: number) {
  const t = items.value.find(x => x.id === id)
  if (!t || t.paused) return
  clearTimeout(timers.get(id))
  t.remaining = Math.max(600, t.remaining - (Date.now() - t.startedAt))
  t.paused = true
}
function resume(id: number) {
  const t = items.value.find(x => x.id === id)
  if (!t || !t.paused) return
  t.paused = false
  schedule(t)
}

function push(msg: string, kind: ToastKind = 'info', opts: ToastOptions = {}): number {
  const text = String(msg ?? '').trim()
  if (!text) return 0
  // Cùng nội dung đang hiện → làm mới thay vì xếp chồng.
  const same = items.value.find(x => x.msg === text && x.kind === kind)
  if (same) { same.remaining = same.duration; schedule(same); return same.id }
  const id = ++seq
  const duration = opts.duration ?? DURATION[kind]
  const t = reactive<ToastItem>({ id, msg: text, kind, title: opts.title, action: opts.action, duration, remaining: duration, startedAt: Date.now(), paused: false })
  const overflow = items.value.length - (MAX - 1)
  if (overflow > 0) items.value.slice(0, overflow).forEach(x => dismiss(x.id))
  items.value = [...items.value, t]
  schedule(t)
  return id
}

export function useToast() {
  return {
    items, push, dismiss, pause, resume,
    success: (msg: string, opts?: ToastOptions) => push(msg, 'ok', opts),
    error: (msg: string, opts?: ToastOptions) => push(msg, 'error', opts),
    warn: (msg: string, opts?: ToastOptions) => push(msg, 'warn', opts),
    info: (msg: string, opts?: ToastOptions) => push(msg, 'info', opts),
  }
}
