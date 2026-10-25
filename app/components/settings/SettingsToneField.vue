<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

const settings = useSettingsStore()
const MIN = 300
const MAX = 1200
const STEPS = [10, 50, 100, 250]
const stepSize = ref(50)
const draft = ref(String(settings.s.tone))
watch(() => settings.s.tone, value => { draft.value = String(value) })

function setTone(value: unknown) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return
  const next = Math.round(Math.min(MAX, Math.max(MIN, parsed)) / 10) * 10
  settings.set({ tone: next })
  draft.value = String(next)
}
function commit() {
  if (String(draft.value).trim() === '') { draft.value = String(settings.s.tone); return }
  setTone(draft.value)
}
function adjust(direction: -1 | 1) { setTone(settings.s.tone + direction * stepSize.value) }
</script>

<template>
  <Field label="Tần số tone" :right="`${settings.s.tone} Hz`">
    <div class="speed-field-controls">
      <div class="speed-number-stepper" aria-label="Tần số âm thanh">
        <button type="button" class="speed-nudge" :disabled="settings.s.tone <= MIN" aria-label="Giảm tần số" title="Giảm tần số" @click="adjust(-1)"><Minus class="size-3.5" /></button>
        <input v-model="draft" type="number" inputmode="numeric" :min="MIN" :max="MAX" step="10" class="speed-number-input" aria-label="Tần số tone, héc" @change="commit" @keydown.enter.prevent="commit" @blur="commit" />
        <span class="speed-unit">Hz</span>
        <button type="button" class="speed-nudge" :disabled="settings.s.tone >= MAX" aria-label="Tăng tần số" title="Tăng tần số" @click="adjust(1)"><Plus class="size-3.5" /></button>
      </div>
      <div class="speed-step-options" aria-label="Bước nhảy tần số">
        <span>Bước</span>
        <button v-for="amount in STEPS" :key="amount" type="button" :aria-pressed="stepSize === amount" :class="{ 'is-selected': stepSize === amount }" @click="stepSize = amount">{{ amount }}</button>
      </div>
    </div>
    <input :value="settings.s.tone" type="range" :min="MIN" :max="MAX" step="10" class="range" :style="{ '--pct': `${((settings.s.tone - MIN) / (MAX - MIN)) * 100}%` }" aria-label="Điều chỉnh tần số tone" @input="setTone(($event.target as HTMLInputElement).valueAsNumber)" />
    <div class="flex justify-between font-mono text-[11px] text-muted-foreground tabular-nums"><span>{{ MIN }} Hz</span><span>{{ MAX }} Hz</span></div>
    <div class="flex flex-wrap gap-1.5 pt-1" aria-label="Tần số thường dùng">
      <button v-for="tone in [600, 700, 800, 900, 1000]" :key="tone" type="button" class="rounded-md border px-2.5 py-1.5 text-[11px] transition-colors hover:bg-muted" :class="settings.s.tone === tone ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground'" :aria-pressed="settings.s.tone === tone" @click="setTone(tone)">{{ tone }}</button>
    </div>
  </Field>
</template>
