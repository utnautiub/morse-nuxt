<script setup lang="ts">
import { ArrowRight, Play, Square } from 'lucide-vue-next'
import { buildTimeline } from '~/utils/morse'
import { toPlayOpts } from '~/utils/audio'

/** Phần đầu trang chủ: giới thiệu và bản nghe thử "CQ CQ DE MORSE". */
const settings = useSettingsStore()
const player = useMorsePlayer()
const tl = buildTimeline('CQ CQ DE MORSE', { cpm: 70 })
const demo = () => player.play(tl, { ...toPlayOpts(settings.s), profile: 'clean' })
</script>

<template>
  <section class="grid items-center gap-8 pt-6 pb-2 lg:grid-cols-[1.15fr_1fr] max-sm:gap-5 max-sm:pt-2">
    <div class="flex flex-col items-start gap-4">
      <Badge variant="secondary">Phần mềm huấn luyện thu báo</Badge>
      <h1 class="text-[clamp(1.9rem,3.6vw,2.9rem)] font-bold leading-[1.12] tracking-tight text-balance">Học thu tín hiệu Morse bằng tai, không phải bằng bảng tra</h1>
      <p class="max-w-[56ch] text-[1.04rem] text-muted-foreground">
        Máy tính của bạn trở thành thiết bị phát Morse chuẩn: chọn tốc độ, âm sắc, thêm nhiễu như khi thu trên máy VTĐ, rồi tự kiểm tra hoặc thi ngay trên trình duyệt.
      </p>
      <div class="flex w-full flex-wrap gap-2">
        <Button size="lg" class="max-sm:flex-1" @click="navigateTo('/learn')">Bắt đầu học ký hiệu<ArrowRight /></Button>
        <Button size="lg" variant="outline" class="max-sm:flex-1" @click="navigateTo('/train/koch')">Học theo phương pháp Koch</Button>
      </div>
    </div>
    <Card>
      <CardContent class="flex flex-col gap-4 pt-5">
        <div class="flex items-center justify-between">
          <MorseLamp :on="player.lamp.value" label="Nghe thử" />
          <Button v-if="!player.playing.value" size="sm" @click="demo"><Play />Phát thử</Button>
          <Button v-else size="sm" variant="destructive" @click="player.stop()"><Square />Dừng</Button>
        </div>
        <MorseTape :tl="tl" :idx="player.playing.value ? player.idx.value : 0" />
        <p class="text-xs text-muted-foreground">Bản mẫu “CQ CQ DE MORSE” ở tốc độ 70 ký tự/phút. Ký tự đang phát sáng lên trên băng giấy.</p>
      </CardContent>
    </Card>
  </section>
</template>
