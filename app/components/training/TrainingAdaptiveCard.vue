<script setup lang="ts">
import { Target } from 'lucide-vue-next'
import { adaptiveWeights, charTable, weakChars } from '~/utils/stats'
import type { TrainingState } from '~/composables/useTraining'

/** Phân tích ký tự yếu và nút "Luyện ngay": bản điện tập trung vào các ký tự đó. */
const props = defineProps<{ t: TrainingState }>()
const sessions = useSessionsStore()

const table = computed(() => sessions.table)
const weak = computed(() => weakChars(table.value, { minN: 3, below: 0.9, limit: 12 }))
const prevTable = computed(() => charTable(sessions.all.slice(1)))   // trước bài gần nhất, để hiện ▲▼
const weights = computed(() => adaptiveWeights(props.t.pool, table.value))
const total = computed(() => weights.value.reduce((s, x) => s + x.w, 0))
const top = computed(() => [...weights.value].sort((a, b) => b.w - a.w).slice(0, 6))
const items = computed(() => weak.value.slice(0, 8).map((c) => {
  const p = prevTable.value[c]
  return { c, acc: table.value[c]!.acc, delta: p && p.raw >= 3 ? table.value[c]!.acc - p.acc : null }
}))
const have = computed(() => Object.values(table.value).some(e => e.raw >= 3))
const POOLS = [{ value: 'both', label: 'Chữ và số' }, { value: 'letters', label: 'Chữ' }, { value: 'digits', label: 'Số' }, { value: 'koch', label: 'Theo mức Koch' }]
</script>

<template>
  <Card class="border-primary/50 bg-linear-to-b from-primary/6 to-transparent">
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div>
        <CardTitle>{{ have ? (weak.length ? `${weak.length} ký tự cần cải thiện` : 'Không có ký tự nào dưới 90%') : 'Chưa đủ dữ liệu để phân tích' }}</CardTitle>
        <CardDescription>
          {{ have ? 'Dựa trên các bài gần đây của bạn (bài mới được tính nặng hơn).' : 'Làm vài bài ở các mục khác, hoặc bấm “Luyện ngay” để làm bài đánh giá đầu tiên: bản điện chia đều mọi ký tự.' }}
        </CardDescription>
      </div>
      <Button data-testid="adaptive-start" @click="t.newAndPlay()"><Target />Luyện ngay</Button>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Field label="Luyện trên tập ký tự">
        <Segmented :model-value="t.P.pool" :options="POOLS" @update:model-value="t.setP({ pool: $event as 'both' | 'letters' | 'digits' | 'koch' })" />
      </Field>
      <div v-if="items.length">
        <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ký tự yếu</h4>
        <MorseCharBars :items="items" />
      </div>
      <div>
        <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tỷ lệ xuất hiện trong bản điện sắp tạo</h4>
        <div class="flex flex-wrap items-center gap-1.5">
          <span
            v-for="x in top"
            :key="x.c"
            class="inline-flex items-baseline gap-1.5 rounded-full border px-2.5 py-0.5 text-xs"
            :class="{ 'border-destructive/35 bg-destructive/12': x.state === 'weak', 'border-accent/45 bg-accent/16': x.state === 'new', 'bg-card': x.state === 'ok' }"
          ><b class="font-mono text-sm">{{ x.c }}</b>{{ Math.round((x.w / total) * 100) }}%</span>
          <span class="text-xs text-muted-foreground">Khi một ký tự đạt 90%, tỷ lệ của nó giảm dần về mức bình thường.</span>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
