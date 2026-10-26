<script setup lang="ts">
import { ArrowLeft, ArrowRight, BookOpen, CircleHelp, Compass, X } from '@lucide/vue'
import { OVERVIEW_GUIDE, resolvePageGuide, type PageGuideScript, type PageGuideStep } from '~/content/page-guides'
import { chooseFloatingDockLayout, type FloatingDockLayout, type FloatingRect } from '~/utils/floating-dock'

const route = useRoute()
const router = useRouter()
const isAdminRoute = computed(() => route.path.startsWith('/admin'))
const isChatPage = computed(() => route.path === '/chat')
const chatWidgetOpen = useState<boolean>('morse-chat-launcher-open', () => false)
const pendingDetailPath = useState<string | null>('morse-guide-pending-detail', () => null)
const pendingGuideMode = useState<'overview' | 'detail' | null>('morse-guide-pending-mode', () => null)

const active = ref(false)
const mode = ref<'overview' | 'detail'>('detail')
const stepIndex = ref(0)
const targetElement = shallowRef<HTMLElement | null>(null)
const targetRect = ref<{ x: number; y: number; width: number; height: number } | null>(null)
const viewport = ref({ width: 1280, height: 800 })
const panel = ref<HTMLElement | null>(null)
const floatingDock = useState<FloatingDockLayout | null>('morse-floating-dock-layout-v1', () => null)
const guideLauncherStyle = computed<Record<string, string>>(() => {
  const point = floatingDock.value?.guide
  return point ? { position: 'fixed', left: `${point.left}px`, top: `${point.top}px`, right: 'auto', bottom: 'auto' } : {}
})
const panelStyle = ref({ left: 16, top: 16, width: 440 })
let measureFrame = 0
let floatingFrame = 0
let dockObserver: MutationObserver | undefined
let dockResizeObserver: ResizeObserver | undefined

const script = computed<PageGuideScript>(() => mode.value === 'overview' ? OVERVIEW_GUIDE : resolvePageGuide(route.path))
const step = computed<PageGuideStep | null>(() => script.value.steps[stepIndex.value] ?? null)
const guideCount = computed(() => script.value.steps.length)
const progressPercent = computed(() => guideCount.value ? ((stepIndex.value + 1) / guideCount.value) * 100 : 0)
const buttonLabel = computed(() => route.path === '/' ? 'Tham quan' : 'Hướng dẫn')
const showLauncher = computed(() => !isAdminRoute.value && !isChatPage.value && !chatWidgetOpen.value)

const maskPath = computed(() => {
  const { width, height } = viewport.value
  const outer = `M 0 0 H ${width} V ${height} H 0 Z`
  const box = targetRect.value
  if (!box) return outer
  const { x, y, width: w, height: h } = box
  const r = Math.min(14, w / 3, h / 3)
  const hole = `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`
  return `${outer} ${hole}`
})

function clearTarget() {
  targetElement.value?.classList.remove('page-guide-target')
  targetElement.value = null
  targetRect.value = null
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

/** Keep the guide and chatbot anchored to a viewport corner; move the stack if it covers controls. */
function updateFloatingDock() {
  if (!import.meta.client || active.value) return
  const guide = document.querySelector<HTMLElement>('.page-guide-launcher')
  const chat = document.querySelector<HTMLElement>('.chat-launcher-button')
  if (!guide && !chat) return

  const isMobile = window.innerWidth < 640
  const header = document.querySelector<HTMLElement>('.site-header')
  const topInset = Math.max(12, (header?.getBoundingClientRect().bottom ?? 0) + 12)
  const margin = isMobile ? 12 : 20
  const blockers: FloatingRect[] = Array.from(document.querySelectorAll<HTMLElement>('button, a[href], input, textarea, select, [role="button"]'))
    .filter((element) => !element.matches('.page-guide-launcher, .chat-launcher-button') && !element.closest('.chat-launcher-panel'))
    .map((element) => {
      const style = window.getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      return { rect, visible: style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0 && rect.width > 0 && rect.height > 0 }
    })
    .filter((entry) => entry.visible && entry.rect.bottom > 0 && entry.rect.top < window.innerHeight && entry.rect.right > 0 && entry.rect.left < window.innerWidth)
    .map(({ rect }) => ({ left: rect.left, top: rect.top, width: rect.width, height: rect.height }))

  floatingDock.value = chooseFloatingDockLayout({
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    guideWidth: guide?.offsetWidth ?? 0,
    guideHeight: guide?.offsetHeight ?? 0,
    chatWidth: chat?.offsetWidth ?? 48,
    chatHeight: chat?.offsetHeight ?? 48,
    topInset,
    bottomInset: isMobile ? 88 : 20,
    margin,
    gap: 8,
    blockers,
  })
}

function scheduleFloatingDock() {
  if (!import.meta.client || active.value) return
  if (floatingFrame) cancelAnimationFrame(floatingFrame)
  floatingFrame = requestAnimationFrame(() => {
    floatingFrame = 0
    updateFloatingDock()
  })
}

function updateSpotlight() {
  if (!import.meta.client) return
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
  const target = targetElement.value
  if (!target || !active.value) return

  const rect = target.getBoundingClientRect()
  const pad = 8
  const x = clamp(rect.left - pad, 6, window.innerWidth - 6)
  const y = clamp(rect.top - pad, 6, window.innerHeight - 6)
  const right = clamp(rect.right + pad, 6, window.innerWidth - 6)
  const bottom = clamp(rect.bottom + pad, 6, window.innerHeight - 6)
  targetRect.value = { x, y, width: Math.max(24, right - x), height: Math.max(24, bottom - y) }

  const margin = 14
  const panelWidth = Math.min(440, window.innerWidth - margin * 2)
  const panelHeight = panel.value?.offsetHeight || 280
  const spaceRight = window.innerWidth - rect.right - margin * 2
  const spaceLeft = rect.left - margin * 2
  let left: number
  let top: number

  // Khi mục tiêu nằm ở một bên (đặc biệt hai thẻ Cấu hình/CORS), đặt thẻ hướng dẫn ở bên đối diện.
  const targetCenterX = rect.left + rect.width / 2
  if (targetCenterX > window.innerWidth / 2 && spaceLeft >= panelWidth) {
    left = rect.left - panelWidth - margin
    top = clamp(rect.top + (rect.height - panelHeight) / 2, margin, window.innerHeight - panelHeight - margin)
  } else if (targetCenterX <= window.innerWidth / 2 && spaceRight >= panelWidth) {
    left = rect.right + margin
    top = clamp(rect.top + (rect.height - panelHeight) / 2, margin, window.innerHeight - panelHeight - margin)
  } else {
    left = clamp(rect.left + rect.width / 2 - panelWidth / 2, margin, window.innerWidth - panelWidth - margin)
    const below = window.innerHeight - rect.bottom - margin
    const above = rect.top - margin
    if (below >= panelHeight + 12) top = rect.bottom + 12
    else if (above >= panelHeight + 12) top = rect.top - panelHeight - 12
    else {
      // Trên màn hình nhỏ hoặc vùng mục tiêu cao, ưu tiên góc ít che nội dung hơn.
      top = rect.top > window.innerHeight * 0.55
        ? margin
        : window.innerHeight - panelHeight - margin
    }
    top = clamp(top, margin, window.innerHeight - panelHeight - margin)
  }

  panelStyle.value = {
    left: Math.round(clamp(left, margin, window.innerWidth - panelWidth - margin)),
    top: Math.round(clamp(top, margin, window.innerHeight - panelHeight - margin)),
    width: panelWidth,
  }
}

function scheduleMeasure() {
  if (!active.value || !import.meta.client) return
  if (measureFrame) cancelAnimationFrame(measureFrame)
  measureFrame = requestAnimationFrame(updateSpotlight)
}

async function activateStep() {
  const current = step.value
  if (!current || !active.value) return
  clearTarget()
  await nextTick()
  const target = document.querySelector<HTMLElement>(`[data-guide="${current.target}"]`)
    || document.querySelector<HTMLElement>('[data-guide="page-intro"]')
    || document.querySelector<HTMLElement>('main.app-main')
  if (!target) {
    targetRect.value = null
    return
  }
  targetElement.value = target
  target.classList.add('page-guide-target')
  target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' })
  await nextTick()
  updateSpotlight()
  requestAnimationFrame(updateSpotlight)
}

function startGuide() {
  mode.value = route.path === '/' ? 'overview' : 'detail'
  stepIndex.value = 0
  active.value = true
  void activateStep()
}

function onStartGuideRequested() {
  if (!isAdminRoute.value) startGuide()
}

function onGuideLauncherClick() { startGuide() }

async function openDetailedGuide(path: string) {
  if (active.value) clearTarget()
  // Từ liên kết tổng quan trở về trang chủ phải mở lại chuyến tham quan từ đầu,
  // không rơi vào kịch bản fallback chung của trang chủ.
  const requestedMode = path === '/' ? 'overview' : 'detail'
  if (path === route.path) {
    mode.value = requestedMode
    stepIndex.value = 0
    active.value = true
    await nextTick()
    void activateStep()
    return
  }
  active.value = false
  pendingDetailPath.value = path
  pendingGuideMode.value = requestedMode
  await router.push(path)
}

function finishGuide() {
  clearTarget()
  active.value = false
  targetRect.value = null
  void nextTick(scheduleFloatingDock)
}

function previousStep() {
  if (stepIndex.value <= 0) return
  stepIndex.value -= 1
  void activateStep()
}

function nextStep() {
  if (stepIndex.value >= guideCount.value - 1) {
    finishGuide()
    return
  }
  stepIndex.value += 1
  void activateStep()
}

function onKeydown(event: KeyboardEvent) {
  if (!active.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    finishGuide()
  } else if (event.key === 'ArrowRight' && !event.altKey && !event.ctrlKey && !event.metaKey) {
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, select, button, a')) return
    event.preventDefault()
    nextStep()
  } else if (event.key === 'ArrowLeft') {
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, select')) return
    event.preventDefault()
    previousStep()
  }
}

watch(() => route.path, async (path) => {
  if (pendingDetailPath.value === path) {
    pendingDetailPath.value = null
    mode.value = pendingGuideMode.value ?? (path === '/' ? 'overview' : 'detail')
    pendingGuideMode.value = null
    stepIndex.value = 0
    active.value = true
    await nextTick()
    void activateStep()
    return
  }
  if (active.value) finishGuide()
})

watch([() => route.path, chatWidgetOpen, active], async () => {
  await nextTick()
  scheduleFloatingDock()
})

onMounted(() => {
  // Old draggable positions from earlier versions must not override the fixed dock.
  try {
    localStorage.removeItem('morse-chat-launcher-position-v1')
    localStorage.removeItem('morse-page-guide-launcher-position-v2')
  } catch { /* Storage can be unavailable in private browsing. */ }
  window.addEventListener('morse:start-page-guide', onStartGuideRequested)
  window.addEventListener('resize', scheduleMeasure)
  window.addEventListener('scroll', scheduleMeasure, true)
  window.addEventListener('resize', scheduleFloatingDock, { passive: true })
  window.addEventListener('scroll', scheduleFloatingDock, { passive: true, capture: true })
  window.addEventListener('keydown', onKeydown, true)
  dockObserver = new window.MutationObserver(scheduleFloatingDock)
  dockObserver.observe(document.body, { childList: true, subtree: true })
  dockResizeObserver = new window.ResizeObserver(scheduleFloatingDock)
  dockResizeObserver.observe(document.body)
  const main = document.querySelector('main')
  const header = document.querySelector('.site-header')
  if (main) dockResizeObserver.observe(main)
  if (header) dockResizeObserver.observe(header)
  if (pendingDetailPath.value === route.path) {
    pendingDetailPath.value = null
    mode.value = pendingGuideMode.value ?? (route.path === '/' ? 'overview' : 'detail')
    pendingGuideMode.value = null
    active.value = true
    void nextTick(activateStep)
  }
  // Đợi cả nút hướng dẫn và chatbot được render rồi mới chọn góc ít che nhất.
  requestAnimationFrame(() => requestAnimationFrame(scheduleFloatingDock))
})
onBeforeUnmount(() => {
  clearTarget()
  window.removeEventListener('morse:start-page-guide', onStartGuideRequested)
  window.removeEventListener('resize', scheduleMeasure)
  window.removeEventListener('scroll', scheduleMeasure, true)
  window.removeEventListener('resize', scheduleFloatingDock)
  window.removeEventListener('scroll', scheduleFloatingDock, true)
  window.removeEventListener('keydown', onKeydown, true)
  dockObserver?.disconnect()
  dockResizeObserver?.disconnect()
  if (measureFrame) cancelAnimationFrame(measureFrame)
  if (floatingFrame) cancelAnimationFrame(floatingFrame)
})
</script>

<template>
  <template v-if="showLauncher">
    <button
      type="button"
      class="page-guide-launcher fixed bottom-[calc(8.75rem+env(safe-area-inset-bottom))] right-4 z-[70] inline-flex min-h-9 items-center gap-2 rounded-full border bg-card/95 px-3 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur transition hover:border-primary/40 hover:bg-card focus-visible:outline-offset-4 sm:bottom-[4.75rem] sm:right-5"
      :style="guideLauncherStyle"
      aria-label="Mở hướng dẫn trang"
      title="Mở hướng dẫn"
      @click="onGuideLauncherClick"
    >
      <Compass v-if="route.path === '/'" class="size-4 text-primary" />
      <CircleHelp v-else class="size-4 text-primary" />
      {{ buttonLabel }}
    </button>
  </template>

  <Teleport to="body">
    <div v-if="active" class="page-guide-layer" @keydown.esc.stop.prevent="finishGuide">
      <svg class="page-guide-scrim" :viewBox="`0 0 ${viewport.width} ${viewport.height}`" preserveAspectRatio="none" aria-hidden="true">
        <path :d="maskPath" fill="rgba(8, 12, 24, .76)" fill-rule="evenodd" />
      </svg>
      <div
        v-if="targetRect"
        class="page-guide-highlight"
        :style="{ left: `${targetRect.x}px`, top: `${targetRect.y}px`, width: `${targetRect.width}px`, height: `${targetRect.height}px` }"
        aria-hidden="true"
      />
      <section
        ref="panel"
        class="page-guide-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="page-guide-title"
        tabindex="-1"
        :style="{ left: `${panelStyle.left}px`, top: `${panelStyle.top}px`, width: `${panelStyle.width}px` }"
      >
        <div class="flex items-start gap-3">
          <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><BookOpen class="size-5" /></span>
          <div class="min-w-0 flex-1">
            <div class="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{{ script.title }} · {{ stepIndex + 1 }}/{{ guideCount }}</div>
            <h2 id="page-guide-title" class="text-base font-semibold leading-6">{{ step?.title }}</h2>
          </div>
          <button type="button" class="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Đóng hướng dẫn" @click="finishGuide"><X class="size-4" /></button>
        </div>
        <p class="mt-3 text-sm leading-6 text-muted-foreground">{{ step?.description }}</p>
        <div v-if="step?.links?.length" class="mt-4 flex flex-wrap gap-2">
          <button
            v-for="link in step.links"
            :key="link.path"
            type="button"
            class="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/[.04] px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
            @click="openDetailedGuide(link.path)"
          >
            Chi tiết: {{ link.label }} <ArrowRight class="size-3.5" />
          </button>
        </div>
        <div class="mt-4 h-1.5 overflow-hidden rounded-full bg-muted"><div class="h-full bg-primary transition-[width] duration-200" :style="{ width: `${progressPercent}%` }" /></div>
        <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button type="button" class="min-h-9 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" @click="finishGuide">Bỏ qua</button>
          <div class="flex items-center gap-2">
            <button type="button" class="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40" :disabled="stepIndex === 0" @click="previousStep"><ArrowLeft class="size-3.5" /> Trước</button>
            <button type="button" class="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90" @click="nextStep">{{ stepIndex === guideCount - 1 ? 'Hoàn tất' : 'Tiếp theo' }}<ArrowRight v-if="stepIndex < guideCount - 1" class="size-3.5" /></button>
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style>
.page-guide-layer { position: fixed; inset: 0; z-index: 20000; pointer-events: none; }
.page-guide-scrim { position: fixed; inset: 0; z-index: 0; width: 100%; height: 100%; pointer-events: auto; }
.page-guide-highlight { position: fixed; z-index: 1; border: 3px solid #60a5fa; border-radius: 12px; box-shadow: 0 0 0 8px rgba(96, 165, 250, .22); pointer-events: none; }
.page-guide-card { position: fixed; z-index: 2; max-height: calc(100dvh - 28px); overflow-y: auto; border: 1px solid hsl(var(--border)); border-radius: 18px; padding: 16px; background: hsl(var(--card)); color: hsl(var(--card-foreground)); box-shadow: 0 22px 70px rgba(0, 0, 0, .35); pointer-events: auto; }
.page-guide-target { scroll-margin-block: 100px; }
@media (max-width: 480px) { .page-guide-card { padding: 14px; border-radius: 16px; } }
@media (prefers-reduced-motion: reduce) { .page-guide-target { scroll-behavior: auto; } }
</style>
