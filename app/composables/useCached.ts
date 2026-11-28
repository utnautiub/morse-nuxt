// Dữ liệu tải từ máy chủ có bộ nhớ đệm theo khóa (stale-while-revalidate):
// chuyển qua lại giữa các trang/tab hiện NGAY dữ liệu lần trước, đồng thời tải bản mới ở nền.
const store = new Map<string, unknown>()

/** Xóa toàn bộ bộ nhớ đệm (gọi khi đăng xuất để không lộ dữ liệu sang tài khoản khác). */
export function clearCached(): void { store.clear() }

export function useCached<T>(key: () => string | null | undefined | false, fetcher: () => Promise<T>) {
  const data = shallowRef<T | undefined>()
  /** Đang tải (kể cả tải nền khi đã có dữ liệu cũ). */
  const loading = ref(false)
  const error = ref('')
  let seq = 0

  async function refresh(): Promise<void> {
    const k = key()
    if (!k) return
    const my = ++seq
    loading.value = true
    try {
      const v = await fetcher()
      if (my !== seq) return
      data.value = v
      store.set(k, v)
      error.value = ''
    } catch (e) {
      if (my === seq) error.value = (e as Error).message || 'Không tải được dữ liệu.'
    } finally {
      if (my === seq) loading.value = false
    }
  }

  watch(() => key() || '', (k) => {
    data.value = k ? store.get(k) as T | undefined : undefined
    if (k) void refresh()
  }, { immediate: true })

  /** Chưa có dữ liệu nào để hiện (lần đầu) → hiện khung chờ. */
  const pending = computed(() => data.value === undefined && !error.value && (loading.value || !!key()))
  return { data, loading, pending, error, refresh }
}
