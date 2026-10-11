const KEY = 'morse:dark'
const dark = ref(false)
let inited = false

/** Giao diện sáng/tối; lưu theo thiết bị, mặc định theo hệ điều hành. */
export function useAppTheme() {
  const apply = () => {
    document.documentElement.classList.toggle('dark', dark.value)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark.value ? '#0b1118' : '#165f5f')
  }
  const init = () => {
    if (inited) return
    inited = true
    const saved = localStorage.getItem(KEY)
    dark.value = saved == null ? window.matchMedia('(prefers-color-scheme: dark)').matches : saved === '1'
    apply()
  }
  const toggle = () => { dark.value = !dark.value; localStorage.setItem(KEY, dark.value ? '1' : '0'); apply() }
  return { dark, init, toggle }
}
