<script setup lang="ts">
import { CircleAlert, Check, Info, X } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const dialog = useSystemDialog()
const current = dialog.current
const panel = ref<HTMLElement | null>(null)
const visible = computed(() => !!current.value)
const {
  dragging: sheetDragging,
  entered: sheetEntered,
  closing: sheetClosing,
  offscreen: sheetOffscreen,
  panelStyle: sheetPanelStyle,
  backdropStyle: sheetBackdropStyle,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  dismiss: dismissSheet,
} = useBottomSheetDrag({ open: visible, panel, dismiss: cancel, backdropOpacity: .42, breakpoint: 640, settleDuration: 360 })
const inputValue = ref('')
const inputElement = ref<HTMLInputElement | null>(null)

watch(() => current.value?.id, async () => {
  inputValue.value = current.value?.defaultValue ?? ''
  if (current.value) {
    await nextTick()
    if (current.value.kind === 'prompt') inputElement.value?.focus()
  }
})

function cancel() {
  const request = current.value
  if (!request) return
  dialog.resolve(request.id, request.kind === 'confirm' ? false : null)
}
function accept() {
  const request = current.value
  if (!request) return
  dialog.resolve(request.id, request.kind === 'prompt' ? inputValue.value : true)
}
function onKeydown(event: KeyboardEvent) {
  if (!current.value) return
  if (event.key === 'Escape') { event.preventDefault(); dismissSheet() }
  else if (event.key === 'Enter' && current.value.kind === 'prompt') { event.preventDefault(); accept() }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="system-dialog">
      <div v-if="current" class="system-dialog-backdrop" :class="{ 'is-sheet-dragging': sheetDragging, 'is-sheet-dismissing': sheetClosing, 'is-sheet-offscreen': sheetOffscreen }" :style="sheetBackdropStyle" data-dialog-open @click.self="dismissSheet()">
        <section
          ref="panel"
          class="system-dialog-panel"
          :class="{ 'is-sheet-entered': sheetEntered, 'is-sheet-dragging': sheetDragging, 'is-sheet-dismissing': sheetClosing }"
          :style="sheetPanelStyle"
          :role="current.kind === 'alert' ? 'alertdialog' : 'dialog'"
          aria-modal="true"
          :aria-labelledby="`system-dialog-title-${current.id}`"
          :aria-describedby="current.description ? `system-dialog-description-${current.id}` : undefined"
        >
          <button type="button" class="sheet-drag-handle-hit dialog-sheet-drag-handle system-dialog-drag-handle" aria-label="Kéo xuống để đóng hộp thoại; nhấn Enter để đóng" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerCancel" @keydown.enter.prevent="dismissSheet()" @keydown.space.prevent="dismissSheet()"><span class="sheet-drag-handle" aria-hidden="true" /></button>
          <div class="system-dialog-icon" :class="current.destructive ? 'is-danger' : ''">
            <CircleAlert v-if="current.destructive" class="size-5" />
            <Info v-else class="size-5" />
          </div>
          <button type="button" class="system-dialog-close" aria-label="Đóng" @click="dismissSheet()"><X class="size-4" /></button>
          <h2 :id="`system-dialog-title-${current.id}`" class="system-dialog-title">{{ current.title }}</h2>
          <p v-if="current.description" :id="`system-dialog-description-${current.id}`" class="system-dialog-description">{{ current.description }}</p>
          <label v-if="current.kind === 'prompt'" class="system-dialog-input-label">
            <span>{{ current.inputLabel || 'Nội dung' }}</span>
            <input ref="inputElement" v-model="inputValue" :placeholder="current.placeholder || ''" class="system-dialog-input" />
          </label>
          <div class="system-dialog-actions">
            <button v-if="current.kind !== 'alert'" type="button" class="system-dialog-button is-secondary" @click="dismissSheet()">{{ current.cancelText || 'Hủy' }}</button>
            <button type="button" class="system-dialog-button" :class="current.destructive ? 'is-danger' : 'is-primary'" @click="accept">
              <Check v-if="current.kind !== 'alert'" class="size-4" />{{ current.confirmText || (current.kind === 'alert' ? 'Đã hiểu' : current.kind === 'prompt' ? 'Lưu' : 'Xác nhận') }}
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
