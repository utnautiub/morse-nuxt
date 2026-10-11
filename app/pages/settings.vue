<script setup lang="ts">
import { Play, Square } from 'lucide-vue-next'
import { buildTimeline } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'

useHead({ title: 'Cài đặt' })
const settings = useSettingsStore()
const player = useMorsePlayer()
const demo = () => player.play(buildTimeline('CQ CQ DE MORSE K', toTimingOpts(settings.s)), toPlayOpts(settings.s))
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead title="Cài đặt" desc="Âm thanh chuẩn, hoàn cảnh thu thực chiến, đồng bộ và cài ứng dụng." />
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-5">
        <Card>
          <CardHeader><CardTitle>Tốc độ và âm thanh</CardTitle><CardDescription>Áp dụng cho mọi mục luyện tập.</CardDescription></CardHeader>
          <CardContent class="flex flex-col gap-4">
            <SettingsSpeedField />
            <SettingsSoundFields full />
            <SwitchRow label="Phát số tắt" hint="Chữ số rút gọn khi phát. Bài thi luôn dùng số tắt." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader class="flex-row flex-wrap items-start justify-between gap-4">
            <div><CardTitle>Hoàn cảnh thu thực chiến</CardTitle><CardDescription>Fading, QRM, QRN, tín hiệu yếu, lệch cao độ… ngẫu nhiên mỗi lần phát.</CardDescription></div>
            <Button v-if="!player.playing.value" size="sm" @click="demo"><Play />Nghe thử</Button>
            <Button v-else size="sm" variant="destructive" @click="player.stop()"><Square />Dừng</Button>
          </CardHeader>
          <CardContent><SettingsNoiseFields /></CardContent>
        </Card>
      </div>
      <div class="flex min-w-0 flex-col gap-5">
        <SettingsPresetsCard />
        <SettingsNamesCard />
        <SettingsSyncCard />
        <SettingsAppCard />
      </div>
    </div>
  </div>
</template>
