<script setup lang="ts">
import { X } from '@lucide/vue'

const open = defineModel<boolean>('open', { default: false })
const sheet = ref<HTMLElement | null>(null)
const {
  dragging: sheetDragging,
  entered: sheetEntered,
  closing: sheetClosing,
  panelStyle: sheetPanelStyle,
  backdropStyle: sheetBackdropStyle,
  onPointerDown: onSheetPointerDown,
  onPointerMove: onSheetPointerMove,
  onPointerUp: onSheetPointerUp,
  onPointerCancel: onSheetPointerCancel,
  dismiss: dismissSheet,
} = useBottomSheetDrag({
  open,
  panel: sheet,
  dismiss: () => { open.value = false },
  backdropOpacity: .3,
  breakpoint: 1023,
  settleDuration: 360,
})

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') dismissSheet()
}
watch(open, async (value) => {
  if (!import.meta.client) return
  document.body.classList.toggle('mobile-menu-open', value)
  if (value) {
    await nextTick()
    document.querySelector<HTMLElement>('.mobile-menu-sheet')?.focus()
  }
})
onBeforeUnmount(() => {
  if (import.meta.client) document.body.classList.remove('mobile-menu-open')
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="mobile-menu-overlay"
      :class="{ 'is-sheet-dragging': sheetDragging, 'is-sheet-dismissing': sheetClosing }"
      :style="sheetBackdropStyle"
      @click.self="dismissSheet()"
      @keydown="onKeydown"
    >
      <section
        ref="sheet"
        class="mobile-menu-sheet"
        :class="{ 'is-sheet-entered': sheetEntered, 'is-sheet-dragging': sheetDragging, 'is-sheet-dismissing': sheetClosing }"
        :style="sheetPanelStyle"
        role="dialog"
        aria-modal="true"
        aria-label="Menu điều hướng"
        tabindex="-1"
      >
        <button
          type="button"
          class="sheet-drag-handle-hit"
          aria-label="Kéo xuống để đóng menu; nhấn Enter để đóng"
          @pointerdown="onSheetPointerDown"
          @pointermove="onSheetPointerMove"
          @pointerup="onSheetPointerUp"
          @pointercancel="onSheetPointerCancel"
          @keydown.enter.prevent="dismissSheet()"
          @keydown.space.prevent="dismissSheet()"
        ><span class="sheet-drag-handle" aria-hidden="true" /></button>
        <div class="mobile-menu-heading">
          <div class="min-w-0">
            <div class="eyebrow">KHÔNG GIAN MORSE</div>
            <h2 class="mt-1 text-lg font-semibold tracking-tight">Đi đến đâu?</h2>
          </div>
          <Button variant="outline" size="icon" aria-label="Đóng menu" @click="dismissSheet()"><X /></Button>
        </div>
        <LayoutNavList class="mobile-nav-list" @navigate="dismissSheet()" />
        <div class="mobile-menu-foot"><span>HỌC TẬP CÁ NHÂN</span><span>HOẠT ĐỘNG NGOẠI TUYẾN</span></div>
      </section>
    </div>
  </Teleport>
</template>
