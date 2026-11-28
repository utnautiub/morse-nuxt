<script setup lang="ts">
import { Ellipsis } from '@lucide/vue'

// 5 mục đầu theo thứ tự người dùng tự sắp xếp (Giao diện → Sắp xếp thanh điều hướng)
const navOrder = useNavOrder()
const bottomItems = computed(() => navOrder.bottom.value.map(i => ({ to: i.to, label: i.short, icon: i.icon, match: i.match })))

const route = useRoute()
// Dưới 768px: thanh dưới; từ 768px trở lên đã có thanh ngang trên cùng (không để khoảng giữa thiếu điều hướng)
const isMobile = useMobile(767)
const emit = defineEmits<{ (e: 'more'): void }>()
const navRef = ref<HTMLElement | null>(null)

const gestureActive = ref(false)
const isDragging = ref(false)
const isSettling = ref(false)
const previewIndex = ref(-1)
const blobX = ref(0)
const blobWidth = ref(54)
const blobStretch = ref(1)
const suppressClick = ref(false)
const active = (match: string[] = []) => match.some(m => route.path === m || route.path.startsWith(m + '/'))

let pointerId: number | null = null
let startX = 0
let startY = 0
let lastX = 0
let lastMoveAt = 0
let dragStarted = false
let gestureCancelled = false
let navLeft = 0
let navWidth = 0
let itemCenters: number[] = []
let itemWidths: number[] = []
let hideTimer: ReturnType<typeof setTimeout> | undefined
let suppressTimer: ReturnType<typeof setTimeout> | undefined

const blobStyle = computed(() => ({
  left: `${blobX.value}px`,
  width: `${blobWidth.value}px`,
  '--blob-stretch': String(blobStretch.value),
}))

function navItems() {
  return Array.from(navRef.value?.querySelectorAll<HTMLElement>('[data-nav-index]') ?? [])
}

function indexAtX(clientX: number) {
  if (!itemCenters.length) return -1
  let best = 0
  let distance = Number.POSITIVE_INFINITY
  itemCenters.forEach((center, index) => {
    const nextDistance = Math.abs(clientX - center)
    if (nextDistance < distance) {
      distance = nextDistance
      best = index
    }
  })
  return best
}

function setBlobAt(clientX: number, index: number, stretch = 1) {
  if (!navRef.value || !itemWidths[index]) return
  blobX.value = Math.max(8, Math.min(navWidth - 8, clientX - navLeft))
  blobWidth.value = Math.max(44, Math.min(72, itemWidths[index]! * 0.76))
  blobStretch.value = Math.max(0.92, Math.min(1.55, stretch))
  previewIndex.value = index
}

function cleanListeners() {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp, true)
  window.removeEventListener('pointercancel', onPointerCancel, true)
}

function clearGestureTimers() {
  if (hideTimer) clearTimeout(hideTimer)
  if (suppressTimer) clearTimeout(suppressTimer)
}

function resetGesture(delay = 0) {
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => {
    gestureActive.value = false
    isDragging.value = false
    isSettling.value = false
    previewIndex.value = -1
    blobStretch.value = 1
  }, delay)
}

function onPointerDown(event: PointerEvent) {
  if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
  // A new deliberate press must not inherit click suppression from a previous drag.
  suppressClick.value = false
  if (suppressTimer) clearTimeout(suppressTimer)
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-nav-index]') : null
  if (!target || !navRef.value?.contains(target)) return
  const index = Number(target.dataset.navIndex)
  if (!Number.isFinite(index)) return
  const nav = navRef.value
  if (!nav) return
  const navRect = nav.getBoundingClientRect()
  navLeft = navRect.left
  navWidth = navRect.width
  const items = navItems()
  const rects = items.map(item => item.getBoundingClientRect())
  itemCenters = rects.map(rect => rect.left + rect.width / 2)
  itemWidths = rects.map(rect => rect.width)

  clearGestureTimers()
  pointerId = event.pointerId
  startX = lastX = event.clientX
  startY = event.clientY
  lastMoveAt = performance.now()
  dragStarted = false
  gestureCancelled = false
  isDragging.value = false
  isSettling.value = false
  gestureActive.value = true
  setBlobAt(event.clientX, index, 1)

  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', onPointerUp, true)
  window.addEventListener('pointercancel', onPointerCancel, true)
}

function onPointerMove(event: PointerEvent) {
  if (pointerId === null || event.pointerId !== pointerId || gestureCancelled) return
  const dx = event.clientX - startX
  const dy = event.clientY - startY
  if (!dragStarted) {
    if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      gestureCancelled = true
      gestureActive.value = false
      cleanListeners()
      pointerId = null
      return
    }
    if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy) * 1.1) return
    dragStarted = true
    isDragging.value = true
  }

  if (dragStarted) {
    if (event.cancelable) event.preventDefault()
    const now = performance.now()
    const elapsed = Math.max(1, now - lastMoveAt)
    const velocity = Math.abs(event.clientX - lastX) / elapsed
    const stretch = 1 + Math.min(.48, velocity * .18 + Math.abs(event.clientX - lastX) * .009)
    const index = indexAtX(event.clientX)
    if (index >= 0) setBlobAt(event.clientX, index, stretch)
    lastX = event.clientX
    lastMoveAt = now
  } else {
    const index = indexAtX(event.clientX)
    if (index >= 0) setBlobAt(event.clientX, index, 1)
  }
}

function onPointerUp(event: PointerEvent) {
  if (pointerId === null || event.pointerId !== pointerId) return
  cleanListeners()
  pointerId = null

  if (!dragStarted || gestureCancelled) {
    resetGesture(150)
    return
  }

  if (event.cancelable) event.preventDefault()
  const index = indexAtX(event.clientX)
  if (index >= 0 && itemCenters[index] !== undefined) {
    blobX.value = itemCenters[index]! - navLeft
    blobWidth.value = Math.min(72, Math.max(44, itemWidths[index]! * .78))
    previewIndex.value = index
  }
  isSettling.value = true
  suppressClick.value = true
  if (suppressTimer) clearTimeout(suppressTimer)
  suppressTimer = setTimeout(() => { suppressClick.value = false }, 500)

  if (index === bottomItems.value.length) {
    emit('more')
  } else if (index >= 0 && bottomItems.value[index]) {
    const nextPath = bottomItems.value[index]!.to
    if (route.path !== nextPath) void navigateTo(nextPath)
  }
  resetGesture(220)
}

function onPointerCancel(event: PointerEvent) {
  if (pointerId === null || event.pointerId !== pointerId) return
  cleanListeners()
  pointerId = null
  gestureCancelled = true
  resetGesture(80)
}

function onClickCapture(event: MouseEvent) {
  if (!suppressClick.value) return
  event.preventDefault()
  event.stopPropagation()
  suppressClick.value = false
  if (suppressTimer) clearTimeout(suppressTimer)
}

onBeforeUnmount(() => {
  cleanListeners()
  clearGestureTimers()
  if (suppressTimer) clearTimeout(suppressTimer)
})
</script>

<template>
  <nav
    v-if="isMobile"
    ref="navRef"
    class="layout-bottom-nav fixed z-30 grid grid-cols-6"
    :class="{ 'is-gesture-active': gestureActive, 'is-dragging': isDragging, 'is-settling': isSettling }"
    aria-label="Điều hướng nhanh"
    @pointerdown="onPointerDown"
    @click.capture="onClickCapture"
  >
    <span class="nav-liquid-wake" :class="{ 'is-visible': gestureActive, 'is-dragging': isDragging }" :style="blobStyle" aria-hidden="true">
      <span class="nav-liquid-highlight" />
    </span>
    <NuxtLink
      v-for="(b, index) in bottomItems"
      :key="b.to"
      :data-nav-index="index"
      :to="b.to"
      :aria-current="active(b.match) ? 'page' : undefined"
      class="mobile-bottom-tab flex flex-col items-center justify-center font-medium no-underline"
      :class="{
        'is-active': !isDragging && active(b.match),
        'is-preview': isDragging && previewIndex === index,
      }"
    >
      <component :is="b.icon" class="mobile-bottom-tab-icon size-5" :stroke-width="1.8" />
      <span class="mobile-bottom-tab-label">{{ b.label }}</span>
    </NuxtLink>
    <button
      type="button"
      data-nav-index="5"
      class="mobile-bottom-tab flex flex-col items-center justify-center font-medium"
      :class="{ 'is-preview': isDragging && previewIndex === bottomItems.length }"
      aria-label="Mở menu đầy đủ"
      @click="emit('more')"
    >
      <Ellipsis class="mobile-bottom-tab-icon size-5" :stroke-width="1.8" />
      <span class="mobile-bottom-tab-label">Thêm</span>
    </button>
  </nav>
</template>
