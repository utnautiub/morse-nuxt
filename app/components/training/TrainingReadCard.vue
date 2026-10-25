<script setup lang="ts">
import { namesAvailable } from '~/utils/audio'
import type { TrainingState } from '~/composables/useTraining'

/** Nghe lại bản điện bằng giọng đọc để tự soát. */
const props = defineProps<{ t: TrainingState }>()
const canNames = ref(false)
onMounted(() => { canNames.value = namesAvailable() })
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
      <MorseTransportControls :state="t.speaker.speaking ? 'playing' : 'idle'" start-label="Bắt đầu đọc" stop-label="Dừng đọc" @start="t.read()" @stop="t.speaker.stop()" />
    </CardContent>
  </Card>
</template>
