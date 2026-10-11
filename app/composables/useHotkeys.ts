export type HotkeyMap = Partial<Record<'space' | 'r' | 'enter' | 'esc' | 'up' | 'down' | 'left' | 'right' | 'ctrl+enter', (e: KeyboardEvent) => void>>

/**
 * Phím tắt cho trang hiện tại. Bỏ qua khi đang gõ trong ô nhập (trừ Esc và Ctrl+Enter)
 * và khi đang mở hộp thoại. Truyền hàm trả về map để luôn dùng trạng thái mới nhất.
 */
export function useHotkeys(map: () => HotkeyMap, enabled: () => boolean = () => true) {
  const handler = (e: KeyboardEvent) => {
    if (!enabled() || e.metaKey || e.altKey || document.querySelector('[data-dialog-open]')) return
    const t = e.target as HTMLElement | null
    const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
    let k = e.key === ' ' ? 'space' : e.key.toLowerCase()
    k = ({ escape: 'esc', arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' } as Record<string, string>)[k] || k
    if (e.ctrlKey) { if (k === 'enter') k = 'ctrl+enter'; else return }
    if (typing && k !== 'esc' && k !== 'ctrl+enter') return
    const fn = (map() as Record<string, ((e: KeyboardEvent) => void) | undefined>)[k]
    if (!fn) return
    e.preventDefault()
    if (!typing && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
    fn(e)
  }
  onMounted(() => window.addEventListener('keydown', handler))
  onBeforeUnmount(() => window.removeEventListener('keydown', handler))
}
