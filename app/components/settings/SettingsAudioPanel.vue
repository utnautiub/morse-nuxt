<script setup lang="ts">
import type { ProfileId } from '~/types'
import { PROFILES } from '~/utils/audio'

/** Bảng chỉnh nhanh ở cạnh các trang luyện tập. */
const settings = useSettingsStore()
const options = PROFILES.map(p => ({ value: p.id as string, label: p.label }))
</script>

<template>
  <div class="flex flex-col gap-4">
    <SettingsSpeedField />
    <SettingsToneField />
    <SettingsVolumeField />
    <Field label="Hoàn cảnh thu">
      <Select :model-value="settings.s.profile" :options="options" aria-label="Hoàn cảnh thu" @update:model-value="settings.set({ profile: $event as ProfileId })" />
    </Field>
    <Field v-if="settings.s.profile !== 'clean'" label="Cường độ nhiễu" :right="settings.s.noiseVol + '%'">
      <Slider :model-value="settings.s.noiseVol" aria-label="Cường độ nhiễu" @update:model-value="settings.set({ noiseVol: $event })" />
    </Field>
    <p class="text-xs text-muted-foreground">
      Dùng chung cho mọi mục. <NuxtLink to="/settings">Cài đặt nâng cao</NuxtLink> (giãn cách, rise/fall, méo, lệch cao độ…).
    </p>
  </div>
</template>
