interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
interface PwaApi { needRefresh?: boolean; offlineReady?: boolean; updateServiceWorker?: (reload?: boolean) => Promise<void> }

const online = ref(true)
const installed = ref(false)
const canInstall = ref(false)
const storage = ref<{ usage: number | null; quota: number | null; persisted: boolean | null }>({ usage: null, quota: null, persisted: null })
const offlinePreparing = ref(false)
const offlinePrepareMessage = ref('')
const offlineCachedEntries = ref(0)
let deferred: InstallEvent | null = null
let wired = false

export const isIOS = (): boolean =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Trạng thái PWA: mạng, đã cài chưa, nút cài đặt, bản mới, bộ nhớ. */
export function usePwa() {
  const pwa = (useNuxtApp() as unknown as { $pwa?: PwaApi }).$pwa

  const refreshStorage = async () => {
    try {
      const persisted = (await navigator.storage?.persisted?.()) ?? null
      const est = (await navigator.storage?.estimate?.()) ?? {}
      storage.value = { persisted, usage: est.usage ?? null, quota: est.quota ?? null }
    } catch { /* bỏ qua */ }
  }

  onMounted(() => {
    if (wired) return
    wired = true
    online.value = navigator.onLine !== false
    installed.value = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
    window.addEventListener('online', () => { online.value = true })
    window.addEventListener('offline', () => { online.value = false })
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; canInstall.value = true })
    window.addEventListener('appinstalled', () => { deferred = null; installed.value = true; canInstall.value = false })
    void refreshStorage()
  })

  async function install(): Promise<boolean> {
    if (!deferred) return false
    await deferred.prompt()
    const r = await deferred.userChoice
    deferred = null; canInstall.value = false
    return r.outcome === 'accepted'
  }
  async function askPersist() { try { await navigator.storage?.persist?.() } catch { /* bỏ qua */ } await refreshStorage() }
  const unwrapFlag = (value: unknown): boolean => {
    if (value && typeof value === 'object' && 'value' in value) return Boolean((value as { value?: unknown }).value)
    return Boolean(value)
  }
  const needRefresh = computed(() => unwrapFlag(pwa?.needRefresh))
  const offlineReady = computed(() => unwrapFlag(pwa?.offlineReady) || offlineCachedEntries.value > 0)
  const updateApp = async () => { if (pwa?.updateServiceWorker) await pwa.updateServiceWorker(true); else location.reload() }

  async function inspectPrecache() {
    if (!('caches' in window)) return { count: 0, names: 0 }
    const names = (await caches.keys()).filter(name => /precache/i.test(name))
    let count = 0
    for (const name of names) {
      try { count += (await (await caches.open(name)).keys()).length } catch { /* cache cũ có thể đã bị xóa */ }
    }
    return { count, names: names.length }
  }

  /** Kiểm tra và hoàn tất chuẩn bị PWA khi có mạng; không phụ thuộc API AI. */
  async function prepareOffline(): Promise<boolean> {
    if (!import.meta.client || offlinePreparing.value) return false
    offlinePreparing.value = true
    offlinePrepareMessage.value = ''
    try {
      await askPersist()
      if (!('serviceWorker' in navigator) || !('caches' in window)) {
        offlinePrepareMessage.value = 'Trình duyệt này chưa hỗ trợ lưu ứng dụng ngoại tuyến. Hãy mở bằng trình duyệt hiện đại trên HTTPS.'
        return false
      }
      let registration = await navigator.serviceWorker.getRegistration()
      if (!registration) {
        offlinePrepareMessage.value = navigator.onLine
          ? 'Chưa có Service Worker. Hãy mở bản đã triển khai HTTPS và tải lại trang sau khi cài đặt bản production.'
          : 'Chưa có tài nguyên ngoại tuyến trên thiết bị này. Hãy kết nối mạng và mở ứng dụng ít nhất một lần trước.'
        return false
      }
      if (navigator.onLine) {
        // Workbox precache toàn bộ chunk JS/CSS và tài nguyên đã liệt kê trong build manifest.
        // Cập nhật registration kích hoạt kiểm tra manifest mới nếu máy chủ có phiên bản khác.
        try { await registration.update() } catch { /* không ảnh hưởng bản cache hiện có */ }
      }
      registration = await navigator.serviceWorker.ready
      if (!registration.active) {
        offlinePrepareMessage.value = 'Service Worker chưa hoạt động. Hãy tải lại ứng dụng khi có mạng rồi thử lại.'
        return false
      }
      let result = await inspectPrecache()
      // Lần cài đầu, Workbox có thể đang tải các chunk trong nền. Đợi tối đa 6 giây để xác minh.
      if (!result.count && navigator.onLine) {
        for (let attempt = 0; attempt < 24 && !result.count; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 250))
          result = await inspectPrecache()
        }
      }
      offlineCachedEntries.value = result.count
      if (!result.count) {
        offlinePrepareMessage.value = navigator.onLine
          ? 'Service Worker đã chạy nhưng chưa thấy bộ nhớ tài nguyên của Workbox. Tải lại ứng dụng khi có mạng rồi thử lại.'
          : 'Chưa tìm thấy bộ tài nguyên đã lưu. Cần kết nối mạng để chuẩn bị ngoại tuyến lần đầu.'
        return false
      }
      offlinePrepareMessage.value = `Đã kiểm tra ${result.count} tài nguyên đã lưu trên thiết bị. Bảng mã, luyện tập và trò chơi có thể tiếp tục dùng khi mất mạng; AI và đồng bộ vẫn cần Internet.`
      await refreshStorage()
      return true
    } catch (error) {
      offlinePrepareMessage.value = error instanceof Error ? `Chưa thể chuẩn bị ngoại tuyến: ${error.message}` : 'Chưa thể kiểm tra tài nguyên ngoại tuyến. Hãy thử lại khi có mạng.'
      return false
    } finally {
      offlinePreparing.value = false
    }
  }

  return { online, installed, canInstall, storage, install, askPersist, needRefresh, offlineReady, updateApp, refreshStorage, prepareOffline, offlinePreparing, offlinePrepareMessage, offlineCachedEntries }
}
