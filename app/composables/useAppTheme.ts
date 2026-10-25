const PALETTE_KEY = 'morse:palette'
const SCALE_KEY = 'morse:font-scale'
export type PaletteId = 'light' | 'cream' | 'signal' | 'dark'
const palette = ref<PaletteId>('signal')
const fontScale = ref(1)
let inited = false

/** Giao diện, bảng màu và cỡ chữ; lưu cục bộ theo thiết bị. */
export function useAppTheme() {
  const dark = computed(() => palette.value === 'dark')

  const apply = () => {
    const root = document.documentElement
    root.classList.toggle('dark', palette.value === 'dark')
    root.dataset.palette = palette.value
    root.style.setProperty('--type-scale', String(fontScale.value))
    const colors: Record<PaletteId, string> = { light: '#fafafa', cream: '#f8f4e9', signal: '#fff8e5', dark: '#0b0b0c' }
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', colors[palette.value])
  }

  const init = () => {
    if (inited) return
    inited = true
    const savedPalette = localStorage.getItem(PALETTE_KEY)
    if (savedPalette === 'light' || savedPalette === 'cream' || savedPalette === 'signal' || savedPalette === 'dark') palette.value = savedPalette
    else {
      // Bản cài mới dùng màu Sĩ quan Thông tin. Chỉ giữ lựa chọn tối cũ nếu người dùng đã bật rõ ràng.
      const legacyDark = localStorage.getItem('morse:dark')
      palette.value = legacyDark === '1' ? 'dark' : 'signal'
    }
    const savedScale = Number(localStorage.getItem(SCALE_KEY))
    fontScale.value = Number.isFinite(savedScale) && savedScale >= 0.9 && savedScale <= 1.2 ? savedScale : 1
    apply()
  }

  const setPalette = (value: PaletteId) => {
    palette.value = value
    localStorage.setItem(PALETTE_KEY, value)
    localStorage.setItem('morse:dark', value === 'dark' ? '1' : '0')
    apply()
  }
  const setFontScale = (value: number) => {
    fontScale.value = Math.max(0.9, Math.min(1.2, Math.round(value * 100) / 100))
    localStorage.setItem(SCALE_KEY, String(fontScale.value))
    apply()
  }
  const toggle = () => setPalette(palette.value === 'dark' ? 'light' : 'dark')

  return { palette, fontScale, dark, init, apply, setPalette, setFontScale, toggle }
}
