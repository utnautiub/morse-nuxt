<script setup lang="ts">
defineProps<{ full?: boolean }>()
const settings = useSettingsStore()
const TONES = [400, 500, 600, 700, 800]
</script>

<template>
  <div class="flex flex-col gap-4">
    <Field label="Tần số tone" :right="settings.s.tone + ' Hz'">
      <div class="flex flex-wrap gap-2">
        <Button v-for="t in TONES" :key="t" size="sm" :variant="settings.s.tone === t ? 'secondary' : 'outline'" @click="settings.set({ tone: t })">{{ t }}</Button>
      </div>
      <Slider :model-value="settings.s.tone" :min="300" :max="1200" :step="10" aria-label="Tần số tone" @update:model-value="settings.set({ tone: $event })" />
    </Field>
    <Field label="Âm lượng" :right="settings.s.vol + '%'">
      <Slider :model-value="settings.s.vol" aria-label="Âm lượng" @update:model-value="settings.set({ vol: $event })" />
    </Field>
    <template v-if="full">
      <Field label="Thời gian lên/xuống xung (rise/fall)" :right="settings.s.rise + ' ms'" hint="Nhỏ: tiếng gắt, rõ. Lớn: tiếng mềm, ít lách tách.">
        <Slider :model-value="settings.s.rise" :min="1" :max="20" aria-label="Rise fall" @update:model-value="settings.set({ rise: $event })" />
      </Field>
      <Field label="Lệch cao độ ngẫu nhiên" :right="settings.s.pitchJitter ? '± ' + settings.s.pitchJitter + ' Hz' : 'Tắt'" hint="Mỗi lần phát lệch tone một lượng ngẫu nhiên, giống máy phát khác nhau.">
        <Slider :model-value="settings.s.pitchJitter" :min="0" :max="150" :step="5" aria-label="Lệch cao độ" @update:model-value="settings.set({ pitchJitter: $event })" />
      </Field>
      <Field label="Méo tiếng" :right="settings.s.distortion + '%'">
        <Slider :model-value="settings.s.distortion" aria-label="Méo tiếng" @update:model-value="settings.set({ distortion: $event })" />
      </Field>
      <Field label="Giãn cách giữa ký tự" :right="'× ' + settings.s.charSpace" hint="Chuẩn = 3 đơn vị. Tăng để có thêm thời gian nhận biết (Farnsworth).">
        <Slider :model-value="settings.s.charSpace" :min="1" :max="30" aria-label="Giãn cách ký tự" @update:model-value="settings.set({ charSpace: $event })" />
      </Field>
      <Field label="Giãn cách giữa nhóm / từ" :right="'× ' + settings.s.wordSpace" hint="Chuẩn = 7 đơn vị.">
        <Slider :model-value="settings.s.wordSpace" :min="1" :max="30" aria-label="Giãn cách nhóm" @update:model-value="settings.set({ wordSpace: $event })" />
      </Field>
    </template>
  </div>
</template>
