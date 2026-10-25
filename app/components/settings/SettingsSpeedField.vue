<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

/** Điều khiển tốc độ theo chữ/phút; tốc độ nội bộ vẫn được quy đổi sang nhóm/phút. */
const props = withDefaults(defineProps<{ min?: number; max?: number; label?: string; hint?: string; showPresets?: boolean }>(), {
  min: 3,
  max: 50,
  label: 'Tốc độ phát',
  showPresets: true,
})
const settings = useSettingsStore()
const minCpm = computed(() => props.min * 5)
const maxCpm = computed(() => props.max * 5)
const gpm = computed(() => Math.min(props.max, Math.max(props.min, settings.s.gpm)))
const cpm = computed(() => Math.round(gpm.value * 5))
const draftCpm = ref<string | number>(String(cpm.value))
const stepSize = ref(5)
const stepOptions = [1, 5, 10, 25]
// Các mức chọn nhanh, tính theo chữ/phút và nằm trong khoảng của trường hiện tại.
const SPEED_PRESETS = [15, 40, 75, 125, 180]
const speedPresets = computed(() => SPEED_PRESETS.filter(value => value >= minCpm.value && value <= maxCpm.value))

watch([cpm, minCpm, maxCpm], (values) => {
  draftCpm.value = String(Math.min(values[2], Math.max(values[1], values[0])))
})

function setSpeed(value: unknown) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return
  const next = Math.round(Math.min(maxCpm.value, Math.max(minCpm.value, parsed)))
  settings.set({ gpm: next / 5 })
  draftCpm.value = String(next)
}
function commitSpeed() {
  const raw = String(draftCpm.value).trim()
  if (!raw) {
    draftCpm.value = String(cpm.value)
    return
  }
  setSpeed(raw)
}
function adjustSpeed(direction: -1 | 1) {
  setSpeed(cpm.value + direction * stepSize.value)
}
</script>

<template>
  <Field :label="label" :hint="hint">
    <div class="speed-field-controls">
      <div class="speed-number-stepper" :aria-label="`${label}, chữ/phút`">
        <button type="button" class="speed-nudge" :disabled="cpm <= minCpm" aria-label="Giảm tốc độ" title="Giảm tốc độ" @click="adjustSpeed(-1)"><Minus class="size-3.5" /></button>
        <Input
          v-model="draftCpm"
          type="number"
          inputmode="numeric"
          :min="minCpm"
          :max="maxCpm"
          step="1"
          :aria-label="`${label} (chữ/phút)`"
          class="speed-number-input"
          @change="commitSpeed"
          @keydown.enter.prevent="commitSpeed"
          @blur="commitSpeed"
        />
        <span class="speed-unit">chữ/phút</span>
        <button type="button" class="speed-nudge" :disabled="cpm >= maxCpm" aria-label="Tăng tốc độ" title="Tăng tốc độ" @click="adjustSpeed(1)"><Plus class="size-3.5" /></button>
      </div>
      <div class="speed-step-options" aria-label="Bước nhảy tốc độ">
        <span>Bước</span>
        <button v-for="amount in stepOptions" :key="amount" type="button" :aria-pressed="stepSize === amount" :class="{ 'is-selected': stepSize === amount }" @click="stepSize = amount">{{ amount }}</button>
      </div>
    </div>
    <Slider :model-value="cpm" :min="minCpm" :max="maxCpm" :step="1" :aria-label="label" @update:model-value="setSpeed" />
    <div class="flex justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
      <span>{{ minCpm }} chữ/phút</span>
      <span>{{ maxCpm }} chữ/phút</span>
    </div>
    <div v-if="showPresets" class="flex flex-wrap gap-1.5 pt-1" aria-label="Tốc độ thường dùng">
      <button
        v-for="preset in speedPresets"
        :key="preset"
        type="button"
        class="rounded-md border px-2.5 py-1.5 text-[11px] transition-colors hover:bg-muted"
        :class="cpm === preset ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground'"
        :aria-pressed="cpm === preset"
        :aria-label="`Đặt tốc độ ${preset} chữ/phút`"
        :title="`${preset} chữ/phút`"
        @click="setSpeed(preset)"
      >{{ preset }}</button>
    </div>
  </Field>
</template>
