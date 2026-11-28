<script setup lang="ts">
import { X } from '@lucide/vue'

/** size: 'md' (mặc định, ~576px) · 'lg' (~768px) · 'xl' (~1024px) cho nội dung nhiều cột như xem chi tiết bài làm. */
const props = defineProps<{ title: string; description?: string; size?: 'md' | 'lg' | 'xl' }>()
const widthClass = computed(() => ({ md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' })[props.size ?? 'md'])
const open = defineModel<boolean>('open', { default: false })
const panel = ref<HTMLElement | null>(null)
const {
  dragging: sheetDragging,
  entered: sheetEntered,
  closing: sheetClosing,
  panelStyle: sheetPanelStyle,
  backdropStyle: sheetBackdropStyle,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  dismiss: dismissSheet,
} = useBottomSheetDrag({ open, panel, dismiss: () => { open.value = false }, backdropOpacity: .55, breakpoint: 640, settleDuration: 360 })

// Có cuộn nội dung → hiện đường kẻ dưới đầu hộp thoại
const scrolled = ref(false)
const onBodyScroll = (e: Event) => { scrolled.value = (e.target as HTMLElement).scrollTop > 4 }
watch(open, (v) => { if (v) scrolled.value = false })
const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') dismissSheet() }
watch(open, (value) => {
  if (!import.meta.client) return
  if (value) window.addEventListener('keydown', onKey)
  else window.removeEventListener('keydown', onKey)
})
onBeforeUnmount(() => { if (import.meta.client) window.removeEventListener('keydown', onKey) })
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      data-dialog-open
      class="fixed inset-0 z-60 grid place-items-center bg-black/55 p-4 max-sm:place-items-end max-sm:p-0 mobile-dialog-sheet-backdrop"
      :class="{ 'is-sheet-dragging': sheetDragging, 'is-sheet-dismissing': sheetClosing }"
      :style="sheetBackdropStyle"
      @click.self="dismissSheet()"
    >
      <div
        ref="panel"
        role="dialog"
        aria-modal="true"
        :aria-label="props.title"
        class="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-xl border bg-card shadow-2xl max-sm:rounded-b-none max-sm:rounded-t-2xl mobile-dialog-sheet-panel"
        :class="[widthClass, { 'is-sheet-entered': sheetEntered, 'is-sheet-dragging': sheetDragging, 'is-sheet-dismissing': sheetClosing }]"
        :style="sheetPanelStyle"
      >
        <button
          type="button"
          class="sheet-drag-handle-hit dialog-sheet-drag-handle"
          aria-label="Kéo xuống để đóng hộp thoại; nhấn Enter để đóng"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerCancel"
          @keydown.enter.prevent="dismissSheet()"
          @keydown.space.prevent="dismissSheet()"
        ><span class="sheet-drag-handle" aria-hidden="true" /></button>
        <!-- Đầu hộp thoại KHÔNG cuộn: tiêu đề + nút đóng luôn nhìn thấy; chỉ phần nội dung cuộn -->
        <div class="relative flex shrink-0 flex-col gap-1 border-b border-transparent p-5 pb-3 pr-14" :class="{ 'border-border': scrolled }">
          <h3 class="text-base font-semibold leading-snug">{{ props.title }}</h3>
          <p v-if="props.description" class="text-sm text-muted-foreground">{{ props.description }}</p>
          <Button variant="ghost" size="icon" class="absolute right-2.5 top-2.5" aria-label="Đóng" title="Đóng (Esc)" @click="dismissSheet()"><X /></Button>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-1" @scroll.passive="onBodyScroll"><slot /></div>
        <div v-if="$slots.footer" class="flex shrink-0 flex-wrap justify-end gap-2 border-t px-5 py-3.5 max-sm:[&>*]:flex-1"><slot name="footer" /></div>
      </div>
    </div>
  </Teleport>
</template>
