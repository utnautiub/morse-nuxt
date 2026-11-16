<script setup lang="ts">
import { namesAvailable } from '~/utils/audio'
import type { TrainingState } from '~/composables/useTraining'

/** Nghe lại bản điện bằng giọng đọc để tự soát. */
const props = defineProps<{ t: TrainingState }>()
const canNames = ref(false)
onMounted(() => { canNames.value = namesAvailable() })
const spoken = computed(() => props.t.speaker.chars as string[])
const current = computed(() => (props.t.speaker.idx >= 0 ? spoken.value[props.t.speaker.idx] ?? '' : ''))
const showLive = computed(() => props.t.speaker.speaking || (props.t.speaker.idx >= 0 && spoken.value.length > 0))
const style = computed({ get: () => props.t.readStyle as string, set: (v: string) => { props.t.readStyle = v as 'voice' | 'names' } })
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Đọc bản điện</CardTitle>
      <CardDescription>Sau khi thu xong, nghe lại bằng giọng đọc để tự soát bản điện.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Field label="Tốc độ đọc" :right="t.readCpm + ' chữ/phút'"><Slider v-model="t.readCpm" :min="20" :max="130" aria-label="Tốc độ đọc" /></Field>
      <Field v-if="canNames" label="Kiểu đọc">
        <Segmented v-model="style" :options="[{ value: 'voice', label: 'Giọng đọc gốc' }, { value: 'names', label: 'Đọc theo tên (An, Bình…)' }]" />
      </Field>
      <p v-if="t.readStyle === 'names' && !t.hasNames" class="rounded-md bg-accent/16 px-3 py-2 text-sm">
        Chưa có bảng tên chữ cái. Điền ở <NuxtLink to="/settings">Cài đặt → Đọc chữ cái</NuxtLink>; chữ chưa điền sẽ đọc theo tên chữ cái.
      </p>
      <div v-if="showLive" class="training-read-live" aria-live="polite" data-testid="read-live">
        <b class="training-read-char">{{ current || '·' }}</b>
        <p class="training-read-line" aria-label="Bản điện đang được đọc">
          <template v-for="(ch, i) in spoken" :key="i"><span v-if="ch === ' '" class="training-read-gap" /><span v-else class="training-read-ch" :class="{ 'is-current': i === t.speaker.idx, 'is-done': i < t.speaker.idx }">{{ ch }}</span></template>
        </p>
      </div>
      <p v-if="t.speaker.error" class="text-sm text-destructive" role="alert">{{ t.speaker.error }}</p>
      <MorseTransportControls :state="t.speaker.speaking ? 'playing' : 'idle'" start-label="Bắt đầu đọc" stop-label="Dừng đọc" @start="t.read()" @stop="t.speaker.stop()" />
    </CardContent>
  </Card>
</template>
