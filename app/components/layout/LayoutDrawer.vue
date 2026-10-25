<script setup lang="ts">
import { X } from '@lucide/vue'

const open = defineModel<boolean>('open', { default: false })
const sheet = ref<HTMLElement | null>(null)
const sheetDrag = useBottomSheetDrag({
  open,
  panel: sheet,
  dismiss: () => { open.value = false },
  backdropOpacity: .3,
  breakpoint: 1023,
  settleDuration: 360,
})

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') sheetDrag.dismiss()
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
      :class="{ 'is-sheet-dragging': sheetDrag.dragging, 'is-sheet-dismissing': sheetDrag.closing }"
      :style="sheetDrag.backdropStyle"
      @click.self="sheetDrag.dismiss()"
      @keydown="onKeydown"
    >
      <section
        ref="sheet"
        class="mobile-menu-sheet"
        :class="{ 'is-sheet-entered': sheetDrag.entered, 'is-sheet-dragging': sheetDrag.dragging, 'is-sheet-dismissing': sheetDrag.closing }"
        :style="sheetDrag.panelStyle"
        role="dialog"
        aria-modal="true"
        aria-label="Menu điều hướng"
        tabindex="-1"
      >
        <button
          type="button"
          class="sheet-drag-handle-hit"
          aria-label="Kéo xuống để đóng menu; nhấn Enter để đóng"
          @pointerdown="sheetDrag.onPointerDown"
          @pointermove="sheetDrag.onPointerMove"
          @pointerup="sheetDrag.onPointerUp"
          @pointercancel="sheetDrag.onPointerCancel"
          @keydown.enter.prevent="sheetDrag.dismiss()"
          @keydown.space.prevent="sheetDrag.dismiss()"
        ><span class="sheet-drag-handle" aria-hidden="true" /></button>
        <div class="mobile-menu-heading">
          <div class="min-w-0">
            <div class="eyebrow">KHÔNG GIAN MORSE</div>
            <h2 class="mt-1 text-lg font-semibold tracking-tight">Đi đến đâu?</h2>
          </div>
          <Button variant="outline" size="icon" aria-label="Đóng menu" @click="sheetDrag.dismiss()"><X /></Button>
        </div>
        <LayoutNavList class="mobile-nav-list" @navigate="sheetDrag.dismiss()" />
        <div class="mobile-menu-foot"><span>HỌC TẬP CÁ NHÂN</span><span>HOẠT ĐỘNG NGOẠI TUYẾN</span></div>
      </section>
    </div>
  </Teleport>
</template>
