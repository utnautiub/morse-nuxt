<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

const settings = useSettingsStore()
const MIN = 0
const MAX = 100
const STEPS = [1, 5, 10, 25]
const stepSize = ref(5)
const draft = ref(String(settings.s.vol))
watch(() => settings.s.vol, value => { draft.value = String(value) })

function setVolume(value: unknown) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return
  const next = Math.round(Math.min(MAX, Math.max(MIN, parsed)))
  settings.set({ vol: next })
  draft.value = String(next)
}
function commit() {
  if (String(draft.value).trim() === '') { draft.value = String(settings.s.vol); return }
  setVolume(draft.value)
}
function adjust(direction: -1 | 1) { setVolume(settings.s.vol + direction * stepSize.value) }
</script>

<template>
  <Field label="Âm lượng" :right="`${settings.s.vol}%`">
    <div class="speed-field-controls">
      <div class="speed-number-stepper" aria-label="Âm lượng phát">
        <button type="button" class="speed-nudge" :disabled="settings.s.vol <= MIN" aria-label="Giảm âm lượng" title="Giảm âm lượng" @click="adjust(-1)"><Minus class="size-3.5" /></button>
        <input v-model="draft" type="number" inputmode="numeric" :min="MIN" :max="MAX" step="1" class="speed-number-input" aria-label="Âm lượng phần trăm" @change="commit" @keydown.enter.prevent="commit" @blur="commit" />
        <span class="speed-unit">%</span>
        <button type="button" class="speed-nudge" :disabled="settings.s.vol >= MAX" aria-label="Tăng âm lượng" title="Tăng âm lượng" @click="adjust(1)"><Plus class="size-3.5" /></button>
      </div>
      <div class="speed-step-options" aria-label="Bước nhảy âm lượng">
        <span>Bước</span>
        <button v-for="amount in STEPS" :key="amount" type="button" :aria-pressed="stepSize === amount" :class="{ 'is-selected': stepSize === amount }" @click="stepSize = amount">{{ amount }}</button>
      </div>
    </div>
    <input :value="settings.s.vol" type="range" :min="MIN" :max="MAX" step="1" class="range" :style="{ '--pct': `${settings.s.vol}%` }" aria-label="Điều chỉnh âm lượng" @input="setVolume(($event.target as HTMLInputElement).valueAsNumber)" />
    <div class="flex justify-between font-mono text-[11px] text-muted-foreground tabular-nums"><span>0%</span><span>100%</span></div>
  </Field>
</template>
