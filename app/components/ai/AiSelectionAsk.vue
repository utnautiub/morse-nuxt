<script setup lang="ts">
import { Sparkles } from '@lucide/vue'
import { useAskAi } from '~/composables/useAiPageContext'

/** Bôi đen chữ ở bất kỳ đâu trong ứng dụng → hiện nút "Hỏi AI" ngay cạnh vùng chọn. */
const { ask, locked } = useAskAi()
const route = useRoute()
const chip = ref<{ text: string; left: number; top: number } | null>(null)
const MIN_CHARS = 2
const MAX_CHARS = 600
// Không bật trong ô nhập, khung chat mini, hoặc vùng tự đánh dấu data-ai-no-select (vd. phiếu thi).
const SKIP = 'input, textarea, select, [contenteditable="true"], .chat-launcher-panel, [data-ai-no-select]'
let timer: ReturnType<typeof setTimeout> | undefined

function readSelection() {
  if (locked.value) { chip.value = null; return }
  const sel = window.getSelection()
  const text = sel?.toString().replace(/\s+/g, ' ').trim() ?? ''
  if (!sel || sel.isCollapsed || !sel.rangeCount || text.length < MIN_CHARS) { chip.value = null; return }
  const node = sel.anchorNode
  const el = node instanceof Element ? node : node?.parentElement
  if (!el || el.closest(SKIP)) { chip.value = null; return }
  const rect = sel.getRangeAt(0).getBoundingClientRect()
  if (!rect.width && !rect.height) { chip.value = null; return }
  const width = 128
  const left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 8)
  // Ưu tiên đặt phía trên vùng chọn; sát mép trên thì đặt bên dưới (tránh menu chọn chữ của điện thoại).
  const top = rect.top > 56 ? rect.top - 44 : rect.bottom + 8
  chip.value = { text: text.slice(0, MAX_CHARS), left, top }
}
function schedule() { clearTimeout(timer); timer = setTimeout(readSelection, 180) }
function hide() { chip.value = null }

function onAsk() {
  const text = chip.value?.text
  if (!text) return
  chip.value = null
  window.getSelection()?.removeAllRanges()
  ask(`Giải thích giúp mình đoạn này trên trang: “${text}”`)
}

watch(() => route.fullPath, hide)
watch(locked, (value) => { if (value) hide() })
onMounted(() => {
  document.addEventListener('selectionchange', schedule)
  window.addEventListener('scroll', hide, { passive: true, capture: true })
  window.addEventListener('resize', hide, { passive: true })
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('selectionchange', schedule)
  window.removeEventListener('scroll', hide, { capture: true })
  window.removeEventListener('resize', hide)
})
</script>

<template>
  <Transition name="ai-selection-ask">
    <button
      v-if="chip"
      type="button"
      class="ai-selection-ask"
      :style="{ left: `${chip.left}px`, top: `${chip.top}px` }"
      aria-label="Hỏi AI về đoạn chữ đang chọn"
      data-testid="ai-selection-ask"
      @pointerdown.prevent
      @click="onAsk"
    >
      <Sparkles class="size-3.5" />Hỏi AI
    </button>
  </Transition>
</template>
