import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

type Point = { left: number; top: number }
type DragStart = { pointerId: number; x: number; y: number; left: number; top: number }

/**
 * Cho phép kéo bong bóng nổi bằng chuột hoặc cảm ứng.
 * Nếu chưa từng kéo, component vẫn dùng vị trí CSS mặc định của nó.
 * Vị trí người dùng tự đặt được lưu riêng trong localStorage.
 */
export function useDraggableFloating(storageKey: string, element: Ref<HTMLElement | null>) {
  const position = ref<Point | null>(null)
  const dragging = ref(false)
  let dragStart: DragStart | null = null
  let suppressNextClick = false
  let suppressTimer: ReturnType<typeof setTimeout> | undefined

  const style = computed<Record<string, string>>(() => {
    if (!position.value) return {} as Record<string, string>
    return {
      position: 'fixed',
      left: `${position.value.left}px`,
      top: `${position.value.top}px`,
      right: 'auto',
      bottom: 'auto',
      touchAction: 'none',
    }
  })

  function clampPoint(point: Point): Point {
    const rect = element.value?.getBoundingClientRect()
    const width = rect?.width || 56
    const height = rect?.height || 48
    return {
      left: Math.max(8, Math.min(window.innerWidth - width - 8, point.left)),
      top: Math.max(8, Math.min(window.innerHeight - height - 8, point.top)),
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || !element.value) return
    const rect = element.value.getBoundingClientRect()
    dragStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top }
    try { element.value.setPointerCapture(event.pointerId) } catch { /* Pointer capture may be unavailable in older browsers. */ }
  }

  function onPointerMove(event: PointerEvent) {
    if (!dragStart || event.pointerId !== dragStart.pointerId) return
    const dx = event.clientX - dragStart.x
    const dy = event.clientY - dragStart.y
    if (!dragging.value && Math.hypot(dx, dy) >= 6) dragging.value = true
    if (!dragging.value) return
    event.preventDefault()
    position.value = clampPoint({ left: dragStart.left + dx, top: dragStart.top + dy })
  }

  function onPointerUp(event: PointerEvent) {
    if (!dragStart || event.pointerId !== dragStart.pointerId) return
    if (dragging.value && position.value) {
      position.value = clampPoint(position.value)
      try { window.localStorage.setItem(storageKey, JSON.stringify(position.value)) } catch { /* Ignore private-mode storage errors. */ }
      suppressNextClick = true
      if (suppressTimer) clearTimeout(suppressTimer)
      suppressTimer = setTimeout(() => { suppressNextClick = false }, 250)
    }
    dragging.value = false
    dragStart = null
  }

  function consumeClick(event: MouseEvent): boolean {
    if (!suppressNextClick) return false
    event.preventDefault()
    event.stopPropagation()
    suppressNextClick = false
    if (suppressTimer) clearTimeout(suppressTimer)
    return true
  }

  function resetPosition() {
    position.value = null
    try { window.localStorage.removeItem(storageKey) } catch { /* Ignore private-mode storage errors. */ }
  }

  function onResize() {
    if (!position.value) return
    position.value = clampPoint(position.value)
    try { window.localStorage.setItem(storageKey, JSON.stringify(position.value)) } catch { /* Ignore private-mode storage errors. */ }
  }

  onMounted(() => {
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Point>
        if (Number.isFinite(parsed.left) && Number.isFinite(parsed.top)) {
          position.value = clampPoint({ left: Number(parsed.left), top: Number(parsed.top) })
        }
      }
    } catch { /* Invalid or blocked storage falls back to the default CSS position. */ }
    window.addEventListener('resize', onResize)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', onResize)
    if (suppressTimer) clearTimeout(suppressTimer)
  })

  return { position, dragging, style, onPointerDown, onPointerMove, onPointerUp, consumeClick, resetPosition }
}
