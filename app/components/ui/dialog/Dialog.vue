<script setup lang="ts">
import { X } from '@lucide/vue'

const props = defineProps<{ title: string; description?: string }>()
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
        class="relative max-h-[92vh] w-full max-w-xl overflow-auto rounded-xl border bg-card shadow-2xl max-sm:rounded-b-none max-sm:rounded-t-2xl mobile-dialog-sheet-panel"
        :class="{ 'is-sheet-entered': sheetEntered, 'is-sheet-dragging': sheetDragging, 'is-sheet-dismissing': sheetClosing }"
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
        <Button variant="ghost" size="icon" class="absolute right-2 top-2" aria-label="Đóng" @click="dismissSheet()"><X /></Button>
        <div class="flex flex-col gap-1 p-5 pb-1 pr-12">
          <h3 class="text-base font-semibold">{{ props.title }}</h3>
          <p v-if="props.description" class="text-sm text-muted-foreground">{{ props.description }}</p>
        </div>
        <div class="p-5 py-4"><slot /></div>
        <div v-if="$slots.footer" class="flex flex-wrap justify-end gap-2 px-5 pb-5 max-sm:[&>*]:flex-1"><slot name="footer" /></div>
      </div>
    </div>
  </Teleport>
</template>
