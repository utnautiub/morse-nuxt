<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import type { HTMLAttributes } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'
import { cn } from '~/lib/utils'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ options: { value: string; label: string }[]; class?: HTMLAttributes['class'] }>()
const attrs = useAttrs()
const model = defineModel<string>()
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const open = ref(false)
const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const listId = `select-list-${instanceId}`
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
      const options = root.value?.querySelectorAll<HTMLButtonElement>('[role="option"]')
      const selectedIndex = props.options.findIndex(option => option.value === model.value)
      options?.[Math.max(0, selectedIndex)]?.focus()
    })
  }
}
function onOptionKeydown(event: KeyboardEvent) {
  const options = Array.from(root.value?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])
  const current = options.indexOf(event.target as HTMLButtonElement)
  if (event.key === 'Escape') {
    event.preventDefault()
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
  if (!root.value?.contains(event.target as Node)) close()
}
onMounted(() => document.addEventListener('pointerdown', onOutsidePointer))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsidePointer))
watch(model, close)
</script>

<template>
  <div ref="root" class="relative min-w-0">
    <button
      ref="trigger"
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
    <div v-if="open" :id="listId" role="listbox" class="select-menu" @keydown="onOptionKeydown">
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
  </div>
</template>
