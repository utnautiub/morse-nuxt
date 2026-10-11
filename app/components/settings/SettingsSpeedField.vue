<script setup lang="ts">
/** Thanh tốc độ dùng chung toàn ứng dụng (đổi ở đâu cũng áp dụng mọi mục). */
const props = withDefaults(defineProps<{ min?: number; max?: number; label?: string; hint?: string }>(), { min: 5, max: 50, label: 'Tốc độ phát' })
const settings = useSettingsStore()
const value = computed(() => Math.min(props.max, Math.max(props.min, settings.s.gpm)))
</script>

<template>
  <Field :label="label" :right="`${value} nhóm/phút · ${value * 5} ký tự/phút`" :hint="hint">
    <Slider :model-value="value" :min="min" :max="max" :aria-label="label" @update:model-value="settings.set({ gpm: $event })" />
  </Field>
</template>
