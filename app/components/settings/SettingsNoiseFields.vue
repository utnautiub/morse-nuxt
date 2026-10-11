<script setup lang="ts">
import type { ProfileId, NoiseKind } from '~/types'
import { PROFILES } from '~/utils/audio'

const settings = useSettingsStore()
const options = PROFILES.map(p => ({ value: p.id as string, label: p.label }))
</script>

<template>
  <div class="flex flex-col gap-4">
    <Field label="Hoàn cảnh thu">
      <Select :model-value="settings.s.profile" :options="options" aria-label="Hoàn cảnh thu" @update:model-value="settings.set({ profile: $event as ProfileId })" />
    </Field>
    <Field v-if="settings.s.profile === 'custom'" label="Loại nhiễu">
      <Segmented
        :model-value="settings.s.noise"
        :options="[{ value: 'white', label: 'Tạp âm' }, { value: 'real', label: 'Thực tế' }]"
        @update:model-value="settings.set({ noise: $event as NoiseKind })"
      />
    </Field>
    <Field v-if="settings.s.profile !== 'clean'" label="Cường độ nhiễu" :right="settings.s.noiseVol + '%'" :hint="settings.s.profile === 'custom' ? '' : '30% là mức chuẩn của hồ sơ.'">
      <Slider :model-value="settings.s.noiseVol" aria-label="Cường độ nhiễu" @update:model-value="settings.set({ noiseVol: $event })" />
    </Field>
    <SwitchRow
      v-if="settings.s.profile !== 'clean' && settings.s.profile !== 'custom'"
      label="Ngẫu nhiên hóa mỗi lần phát"
      hint="Cường độ, thời điểm và kiểu nhiễu thay đổi nên không thể học thuộc một bài cố định."
      :model-value="settings.s.randomize"
      @update:model-value="settings.set({ randomize: $event })"
    />
  </div>
</template>
