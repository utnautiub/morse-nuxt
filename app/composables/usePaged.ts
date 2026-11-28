import type { Ref } from 'vue'

export const PAGE_SIZES = [10, 20, 50, 100]

/**
 * Phân trang trên máy cho một danh sách (đã lọc / sắp xếp).
 * - `key`: nhớ số dòng mỗi trang của từng bảng (localStorage).
 * - Trang tự lùi về trang cuối khi danh sách ngắn lại; gọi `reset()` khi đổi bộ lọc.
 * - Không tự về trang 1 khi dữ liệu làm mới (VD trạng thái online cập nhật mỗi 5 giây) để không giật trang đang xem.
 */
export function usePaged<T>(list: Ref<T[]>, opts: { key?: string; size?: number } = {}) {
  const storeKey = opts.key ? `morse:page-size:${opts.key}` : ''
  const saved = storeKey && import.meta.client ? Number(localStorage.getItem(storeKey)) : 0
  const size = ref<number>(PAGE_SIZES.includes(saved) ? saved : opts.size ?? 20)
  const page = ref(1)
  const total = computed(() => list.value.length)
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / size.value)))
  const rows = computed<T[]>(() => list.value.slice((page.value - 1) * size.value, page.value * size.value))
  /** Số thứ tự (bắt đầu từ 1) của dòng thứ `i` trong trang hiện tại. */
  const indexOf = (i: number) => (page.value - 1) * size.value + i + 1

  watch(pageCount, (c) => { if (page.value > c) page.value = c })
  watch(size, (v) => {
    page.value = 1
    if (storeKey && import.meta.client) { try { localStorage.setItem(storeKey, String(v)) } catch { /* bộ nhớ đầy / chế độ riêng tư */ } }
  })
  const reset = () => { page.value = 1 }
  return { page, size, total, pageCount, rows, indexOf, reset }
}
