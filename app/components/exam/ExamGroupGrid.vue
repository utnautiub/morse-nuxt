<script setup lang="ts">
/** Bảng ô nhập theo nhóm 5 ký tự: tự nhảy ô, dán nhiều nhóm, phím mũi tên/Backspace. */
const props = defineProps<{ count: number; digits?: boolean }>()
const model = defineModel<string[]>({ default: () => [] })

const root = ref<HTMLElement | null>(null)
const mobile = useMobile()
const per = computed(() => (mobile.value ? 3 : 5))
const rows = computed(() => Array.from({ length: Math.ceil(props.count / per.value) }, (_, r) => r * per.value))
const cellsIn = (r: number) => Math.min(per.value, props.count - r)

const clean = (s: string) => s.toUpperCase().replace(props.digits ? /[^0-9]/g : /[^A-Z]/g, '')
const focus = (i: number) => root.value?.querySelector<HTMLInputElement>(`[data-i="${i}"]`)?.focus()
const padded = () => { const a = model.value.slice(); while (a.length < props.count) a.push(''); return a }

function onInput(i: number, e: Event) {
  const el = e.target as HTMLInputElement
  const v = clean(el.value).slice(0, 5)
  el.value = v
  const a = padded(); a[i] = v; model.value = a
  if (v.length === 5 && i < props.count - 1) focus(i + 1)
}
function onKey(i: number, e: KeyboardEvent) {
  const el = e.target as HTMLInputElement
  const cur = model.value[i] || ''
  if (e.key === 'Backspace' && !cur && i > 0) focus(i - 1)
  if (e.key === 'ArrowRight' && el.selectionStart === cur.length && i < props.count - 1) focus(i + 1)
  if (e.key === 'ArrowLeft' && el.selectionStart === 0 && i > 0) focus(i - 1)
  if (e.key === 'Enter' && !e.ctrlKey && i < props.count - 1) focus(i + 1)
}
function onPaste(i: number, e: ClipboardEvent) {
  const parts = (e.clipboardData?.getData('text') ?? '').toUpperCase().split(/\s+/).map(clean).filter(Boolean)
  if (parts.length < 2) return
  e.preventDefault()
  const a = padded()
  parts.forEach((g, k) => { if (i + k < props.count) a[i + k] = g.slice(0, 5) })
  model.value = a
  focus(Math.min(props.count - 1, i + parts.length))
}
</script>

<template>
  <div ref="root" class="flex flex-col gap-2">
    <div v-for="r in rows" :key="r" class="flex items-center gap-2 max-sm:gap-1.5">
      <span class="w-8 shrink-0 font-mono text-xs text-muted-foreground">{{ r + 1 }}</span>
      <input
        v-for="k in cellsIn(r)"
        :key="r + k"
        :data-i="r + k - 1"
        data-testid="entry-cell"
        :value="model[r + k - 1] || ''"
        maxlength="5"
        :inputmode="digits ? 'numeric' : 'text'"
        autocomplete="off"
        spellcheck="false"
        autocapitalize="characters"
        :aria-label="`Nhóm ${r + k}`"
        class="h-10 w-26 rounded-md border border-input bg-card px-1 text-center font-mono font-semibold tracking-[0.14em] focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 max-sm:h-11 max-sm:w-auto max-sm:min-w-0 max-sm:flex-1 max-sm:text-[1.05rem]"
        @input="onInput(r + k - 1, $event)"
        @keydown="onKey(r + k - 1, $event)"
        @paste="onPaste(r + k - 1, $event)"
      />
    </div>
  </div>
</template>
