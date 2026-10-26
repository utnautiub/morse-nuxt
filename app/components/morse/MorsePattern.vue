<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { patternOf } from '~/utils/morse'

const props = withDefaults(defineProps<{
  ch: string
  abbrev?: boolean
  big?: boolean
  compact?: boolean
  count?: number
  label?: string
  /** Hiện thẻ mã nổi khi rê chuột, focus hoặc chạm vào ký hiệu. */
  preview?: boolean
  /** Tắt trong bài "xem mã rồi gõ" để không làm lộ ký tự đích. */
  previewCharacter?: boolean
  /** Chỉ dấu đang phát, dùng để đồng bộ animation với âm thanh. */
  activeIndex?: number
}>(), { preview: false, previewCharacter: true, activeIndex: -1 })

const root = ref<HTMLElement | null>(null)
const previewOpen = ref(false)
let closeTimer: ReturnType<typeof setTimeout> | undefined
const fullPattern = computed(() => [...(patternOf(props.ch, props.abbrev) || '')])
const marks = computed(() => props.count === undefined
  ? fullPattern.value
  : fullPattern.value.slice(0, Math.max(0, Math.min(fullPattern.value.length, props.count))))
const accessibleLabel = computed(() => props.label || `Mã Morse của ký tự ${props.ch}`)

function showPreview() {
  if (!props.preview) return
  if (closeTimer) clearTimeout(closeTimer)
  previewOpen.value = true
}
function hidePreview() {
  if (closeTimer) clearTimeout(closeTimer)
  closeTimer = setTimeout(() => { previewOpen.value = false }, 90)
}
function togglePreview() {
  if (!props.preview) return
  if (previewOpen.value) hidePreview()
  else showPreview()
}
function onOutside(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) previewOpen.value = false
}
watch(() => props.preview, (enabled) => {
  if (import.meta.client) {
    if (enabled) document.addEventListener('pointerdown', onOutside)
    else { document.removeEventListener('pointerdown', onOutside); previewOpen.value = false }
  }
})
onMounted(() => { if (props.preview) document.addEventListener('pointerdown', onOutside) })
onBeforeUnmount(() => {
  if (closeTimer) clearTimeout(closeTimer)
  if (import.meta.client) document.removeEventListener('pointerdown', onOutside)
})
</script>

<template>
  <span ref="root" class="morse-pattern-wrap" :class="{ 'has-preview': preview }" @mouseenter="showPreview" @mouseleave="hidePreview" @focusin="showPreview" @focusout="hidePreview">
    <span
      class="morse-pattern"
      :class="{ 'is-big': big, 'is-compact': compact, 'is-preview-trigger': preview }"
      :role="preview ? 'button' : 'img'"
      :tabindex="preview ? 0 : undefined"
      :aria-label="accessibleLabel"
      :aria-expanded="preview ? previewOpen : undefined"
      :aria-haspopup="preview ? 'true' : undefined"
      @click.stop="togglePreview"
      @keydown.enter.prevent="showPreview"
      @keydown.space.prevent="showPreview"
      @keydown.esc.stop.prevent="previewOpen = false"
    >
      <i v-for="(mark, index) in marks" :key="index" class="morse-mark" :class="[mark === '.' ? 'is-dot' : 'is-dash', { 'is-active': index === activeIndex }]" aria-hidden="true" />
    </span>
    <span v-if="preview && previewOpen" class="morse-pattern-popover" role="tooltip">
      <b v-if="previewCharacter" class="morse-pattern-popover-character">{{ ch }}</b>
      <span class="morse-pattern morse-pattern-popover-marks" aria-hidden="true">
        <i v-for="(mark, index) in fullPattern" :key="index" class="morse-mark" :class="mark === '.' ? 'is-dot' : 'is-dash'" />
      </span>
      <small>{{ fullPattern.length }} dấu · chấm ngắn, gạch dài</small>
    </span>
  </span>
</template>
