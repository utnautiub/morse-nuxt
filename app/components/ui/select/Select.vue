<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import type { HTMLAttributes, Ref } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'
import { cn } from '~/lib/utils'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ options: { value: string; label: string }[]; class?: HTMLAttributes['class'] }>()
const attrs = useAttrs()
const model = defineModel<string>()
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const menu = ref<HTMLElement | null>(null)
// Danh sách nổi ở <body> (không bị khung bảng / thẻ có overflow cắt mất), tự lật lên khi bên dưới hết chỗ.
const pos = ref<Record<string, string>>({})
function place() {
  const t = trigger.value
  if (!t) return
  const r = t.getBoundingClientRect()
  const vw = window.innerWidth, vh = window.innerHeight
  const width = Math.min(Math.max(r.width, 220), vw - 16)
  const below = vh - r.bottom - 12, above = r.top - 12
  const want = Math.min(300, menu.value?.scrollHeight ?? 300)
  const up = below < Math.min(want, 180) && above > below
  const left = Math.min(Math.max(8, r.left), vw - width - 8)
  pos.value = {
    left: `${left}px`, width: `${width}px`,
    maxHeight: `${Math.max(120, Math.min(300, up ? above : below))}px`,
    ...(up ? { bottom: `${vh - r.top + 6}px` } : { top: `${r.bottom + 6}px` }),
  }
}
const open = ref(false)
const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const listId = `select-list-${instanceId}`
// Nằm trong <Field> ⇒ nhãn trỏ tới nút chọn.
const field = inject<{ id: Ref<string>; claimed: boolean } | null>('ui-field', null)
let fieldId: string | undefined
if (field && !field.claimed) {
  field.claimed = true
  if (typeof attrs.id === 'string' && attrs.id) field.id.value = attrs.id
  fieldId = field.id.value
}
const isDisabled = computed(() => Boolean(attrs.disabled))
const selectedOption = computed(() => props.options.find(option => option.value === model.value) ?? props.options[0])

function close() { open.value = false }
function choose(value: string) {
  model.value = value
  close()
  nextTick(() => trigger.value?.focus())
}
function onTriggerKeydown(event: KeyboardEvent) {
  if (isDisabled.value) return
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault()
    open.value = true
    nextTick(() => {
      const options = menu.value?.querySelectorAll<HTMLButtonElement>('[role="option"]')
      const selectedIndex = props.options.findIndex(option => option.value === model.value)
      options?.[Math.max(0, selectedIndex)]?.focus()
    })
  }
}
function onOptionKeydown(event: KeyboardEvent) {
  const options = Array.from(menu.value?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])
  const current = options.indexOf(event.target as HTMLButtonElement)
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()   // không đóng luôn hộp thoại chứa ô chọn
    close()
    trigger.value?.focus()
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const delta = event.key === 'ArrowDown' ? 1 : -1
    options[(current + delta + options.length) % options.length]?.focus()
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    options[event.key === 'Home' ? 0 : options.length - 1]?.focus()
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    const value = options[current]?.dataset.value
    if (value != null) choose(value)
  }
}
function onOutsidePointer(event: PointerEvent) {
  const t = event.target as Node
  if (!root.value?.contains(t) && !menu.value?.contains(t)) close()
}
// Cuộn trang / đổi cỡ cửa sổ: bám theo nút chọn (cuộn bên trong danh sách thì bỏ qua).
function onScroll(e: Event) { if (open.value && !menu.value?.contains(e.target as Node)) place() }
onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePointer)
  window.addEventListener('scroll', onScroll, true)
  window.addEventListener('resize', onScroll)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutsidePointer)
  window.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('resize', onScroll)
})
watch(model, close)
watch(open, (v) => { if (v) { place(); nextTick(place) } })
</script>

<template>
  <div ref="root" class="relative min-w-0">
    <button
      ref="trigger"
      :id="fieldId"
      v-bind="attrs"
      type="button"
      role="combobox"
      :aria-expanded="open"
      aria-haspopup="listbox"
      :aria-controls="listId"
      :disabled="isDisabled"
      class="select-trigger"
      :class="cn(props.class)"
      @click="open = !open"
      @keydown="onTriggerKeydown"
    >
      <span class="min-w-0 truncate">{{ selectedOption?.label ?? 'Chọn mục' }}</span>
      <ChevronDown class="size-4 shrink-0 text-muted-foreground transition-transform" :class="{ 'rotate-180': open }" />
    </button>
    <Teleport to="body">
    <div v-if="open" :id="listId" ref="menu" role="listbox" class="select-menu" :style="pos" @keydown="onOptionKeydown">
      <button
        v-for="option in props.options"
        :key="option.value"
        type="button"
        role="option"
        :data-value="option.value"
        :aria-selected="model === option.value"
        class="select-option"
        :class="{ 'select-option-active': model === option.value }"
        @click="choose(option.value)"
      >
        <span class="min-w-0 flex-1 truncate">{{ option.label }}</span>
        <Check v-if="model === option.value" class="size-4 text-primary" />
      </button>
    </div>
    </Teleport>
  </div>
</template>
