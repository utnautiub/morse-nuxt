const STORAGE_KEY = 'morse:ai-sharing-consent'

/** Quyền gửi dữ liệu cho AI được lưu riêng trên thiết bị, không đồng bộ sang máy khác. */
export function useAiConsent() {
  const enabled = useState<boolean>('morse-ai-sharing-consent-enabled', () => false)
  const initialized = useState<boolean>('morse-ai-sharing-consent-loaded', () => false)

  function load() {
    if (!import.meta.client || initialized.value) return
    enabled.value = localStorage.getItem(STORAGE_KEY) === '1'
    initialized.value = true
  }

  function setEnabled(value: boolean) {
    enabled.value = value
    initialized.value = true
    if (import.meta.client) {
      if (value) localStorage.setItem(STORAGE_KEY, '1')
      else localStorage.removeItem(STORAGE_KEY)
    }
  }

  onMounted(load)
  return { enabled, initialized, load, setEnabled }
}
