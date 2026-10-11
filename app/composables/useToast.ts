export interface ToastItem { id: number; msg: string; kind: 'info' | 'ok' }
const items = ref<ToastItem[]>([])
let seq = 0

/** Thông báo ngắn ở góc màn hình (singleton cho cả ứng dụng). */
export function useToast() {
  const push = (msg: string, kind: ToastItem['kind'] = 'info') => {
    const id = ++seq
    items.value = [...items.value.slice(-2), { id, msg, kind }]
    setTimeout(() => { items.value = items.value.filter(x => x.id !== id) }, 3600)
  }
  return { items, push }
}
