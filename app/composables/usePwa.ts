interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
interface PwaApi { needRefresh?: boolean; offlineReady?: boolean; updateServiceWorker?: (reload?: boolean) => Promise<void> }

const online = ref(true)
const installed = ref(false)
const canInstall = ref(false)
const storage = ref<{ usage: number | null; quota: number | null; persisted: boolean | null }>({ usage: null, quota: null, persisted: null })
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
  const needRefresh = computed(() => !!pwa?.needRefresh)
  const offlineReady = computed(() => !!pwa?.offlineReady)
  const updateApp = async () => { if (pwa?.updateServiceWorker) await pwa.updateServiceWorker(true); else location.reload() }

  return { online, installed, canInstall, storage, install, askPersist, needRefresh, offlineReady, updateApp, refreshStorage }
}
