import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'

interface BottomSheetDragOptions {
  open: Readonly<Ref<boolean>>
  panel: Ref<HTMLElement | null>
  dismiss: () => void
  backdropOpacity?: number
  breakpoint?: number
  settleDuration?: number
}

/**
 * Gesture dùng chung cho các bottom sheet trên mobile.
 * Chỉ bắt đầu kéo từ tay nắm, tránh xung đột với vùng nội dung cuộn.
 */
export function useBottomSheetDrag(options: BottomSheetDragOptions) {
  const offset = ref(0)
  const dragging = ref(false)
  const entered = ref(false)
  const closing = ref(false)
  const offscreen = ref(false)
  const progress = computed(() => {
    const height = options.panel.value?.getBoundingClientRect().height || (typeof window !== 'undefined' ? window.innerHeight * 0.75 : 600)
    return Math.max(0, Math.min(1, offset.value / Math.max(1, height)))
  })
  const panelStyle = computed(() => ({
    '--sheet-drag-y': `${offset.value}px`,
    ...(dragging.value ? { transition: 'none', willChange: 'transform' } : {}),
  }) as Record<string, string>)
  const backdropStyle = computed(() => {
    const opacity = (options.backdropOpacity ?? 0.34) * (1 - progress.value)
    return { backgroundColor: `rgba(20, 17, 13, ${Math.max(0, opacity).toFixed(3)})` }
  })

  let pointerId: number | null = null
  let startY = 0
  let lastY = 0
  let lastTime = 0
  let velocityY = 0
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  let enterTimer: ReturnType<typeof setTimeout> | undefined

  const isMobile = () => typeof window !== 'undefined' && window.matchMedia(`(max-width: ${options.breakpoint ?? 640}px)`).matches
  const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const clearTimers = () => {
    if (closeTimer) clearTimeout(closeTimer)
    if (enterTimer) clearTimeout(enterTimer)
    closeTimer = undefined
    enterTimer = undefined
  }

  watch(options.open, (isOpen) => {
    clearTimers()
    pointerId = null
    if (isOpen) {
      offset.value = 0
      dragging.value = false
      closing.value = false
      offscreen.value = false
      entered.value = false
      // Chuyển từ animation mở sang transform điều khiển bằng tay sau khi sheet vào vị trí.
      enterTimer = setTimeout(() => { entered.value = true }, 280)
    } else if (!closing.value) {
      offset.value = 0
      dragging.value = false
      entered.value = false
      offscreen.value = false
    }
  }, { immediate: true })

  function onPointerDown(event: PointerEvent) {
    if (!options.open.value || !isMobile() || event.isPrimary === false) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    clearTimers()
    pointerId = event.pointerId
    startY = event.clientY
    lastY = event.clientY
    lastTime = performance.now()
    velocityY = 0
    dragging.value = true
    entered.value = true
    closing.value = false
    offscreen.value = false
    try { (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId) } catch { /* Pointer capture không có trên một số trình duyệt cũ. */ }
    event.preventDefault()
  }

  function onPointerMove(event: PointerEvent) {
    if (!dragging.value || pointerId !== event.pointerId) return
    const now = performance.now()
    const delta = event.clientY - startY
    offset.value = delta >= 0 ? delta : Math.max(-14, delta * 0.12)
    const elapsed = Math.max(1, now - lastTime)
    velocityY = (event.clientY - lastY) / elapsed
    lastY = event.clientY
    lastTime = now
    if (event.cancelable) event.preventDefault()
  }

  function resetDrag() {
    dragging.value = false
    pointerId = null
    offset.value = 0
    closing.value = false
    offscreen.value = false
  }

  function dismiss() {
    if (!options.open.value) return
    clearTimers()
    // Trên desktop giữ hành vi đóng hộp thoại bình thường, không kéo thành sheet.
    if (!isMobile() || prefersReducedMotion()) {
      options.dismiss()
      return
    }
    entered.value = true
    closing.value = true
    offscreen.value = false
    dragging.value = false
    const height = options.panel.value?.getBoundingClientRect().height || window.innerHeight * 0.75
    offset.value = Math.max(height + 24, window.innerHeight * 0.78)
    closeTimer = setTimeout(() => {
      closeTimer = undefined
      offscreen.value = true
      options.dismiss()
    }, options.settleDuration ?? 360)
  }

  function onPointerUp(event: PointerEvent) {
    if (!dragging.value || pointerId !== event.pointerId) return
    const y = offset.value
    const height = options.panel.value?.getBoundingClientRect().height || (typeof window !== 'undefined' ? window.innerHeight * 0.75 : 600)
    const threshold = Math.max(76, Math.min(144, height * 0.2))
    try { (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId) } catch { /* Có thể đã tự được nhả. */ }
    dragging.value = false
    pointerId = null
    if (y > threshold || (velocityY > 0.55 && y > 18)) dismiss()
    else offset.value = 0
  }

  function onPointerCancel() {
    if (!dragging.value) return
    resetDrag()
  }

  onBeforeUnmount(() => {
    clearTimers()
    pointerId = null
  })

  return { offset, dragging, entered, closing, offscreen, progress, panelStyle, backdropStyle, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, dismiss }
}
