<script setup lang="ts">
import { Target } from '@lucide/vue'
import { adaptiveWeights, buildReflexMemory, charTable, weakChars } from '~/utils/stats'
import type { TrainingState } from '~/composables/useTraining'

/** Phân tích ký tự yếu và nút "Luyện ngay": bản điện tập trung vào các ký tự đó. */
const props = defineProps<{ t: TrainingState }>()
const sessions = useSessionsStore()

const table = computed(() => sessions.table)
const memoryNow = ref(Date.now())
let memoryTimer: ReturnType<typeof setInterval> | undefined
const reflexMemory = computed(() => buildReflexMemory(sessions.all, memoryNow.value))
const weak = computed(() => weakChars(table.value, { minN: 3, below: 0.9, limit: 12 }))
const prevTable = computed(() => charTable(sessions.all.slice(1)))   // trước bài gần nhất, để hiện ▲▼
const weights = computed(() => adaptiveWeights(props.t.pool, table.value, reflexMemory.value))
const total = computed(() => weights.value.reduce((s, x) => s + x.w, 0))
const top = computed(() => [...weights.value].sort((a, b) => b.w - a.w).slice(0, 6))
const decayItems = computed(() => Object.values(reflexMemory.value)
  .filter(state => props.t.pool.includes(state.character))
  .sort((a, b) => a.retrievability - b.retrievability)
  .slice(0, 6))
const hasDecayedReflex = computed(() => decayItems.value.some(state => state.retrievability < 0.85))
const items = computed(() => weak.value.slice(0, 8).map((c) => {
  const p = prevTable.value[c]
  return { c, acc: table.value[c]!.acc, delta: p && p.raw >= 3 ? table.value[c]!.acc - p.acc : null }
}))
const have = computed(() => Object.values(table.value).some(e => e.raw >= 3))
const POOLS = [{ value: 'both', label: 'Chữ và số' }, { value: 'letters', label: 'Chữ' }, { value: 'digits', label: 'Số' }, { value: 'koch', label: 'Theo mức Koch' }]

onMounted(() => { memoryTimer = setInterval(() => { memoryNow.value = Date.now() }, 60_000) })
onBeforeUnmount(() => { if (memoryTimer) clearInterval(memoryTimer) })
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
        <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Độ bền phản xạ · ước tính</h4>
        <div v-if="decayItems.length" class="grid gap-2 sm:grid-cols-2">
          <div v-for="state in decayItems" :key="state.character" class="flex min-w-0 items-center gap-2 rounded-md border bg-card px-2.5 py-2">
            <b class="w-5 shrink-0 font-mono">{{ state.character }}</b>
            <span class="h-2 min-w-8 flex-1 overflow-hidden rounded-full bg-secondary"><i class="block h-full rounded-full" :class="state.retrievability < 0.85 ? 'bg-destructive' : 'bg-success'" :style="{ width: `${Math.round(state.retrievability * 100)}%` }" /></span>
            <span class="w-10 shrink-0 text-right font-mono text-xs">{{ Math.round(state.retrievability * 100) }}%</span>
            <span class="shrink-0 text-[10px] text-muted-foreground">{{ Math.round(state.avgLatencyMs) }} ms</span>
          </div>
        </div>
        <p v-else class="rounded-md bg-muted/40 px-3 py-2 text-xs leading-5 text-muted-foreground">Hoàn thành một ván phản xạ để tạo đường cơ sở độ trễ và theo dõi độ bền từng ký tự.</p>
        <p v-if="decayItems.length" class="mt-1.5 text-[10px] leading-4 text-muted-foreground">R là ước tính từ các lượt phản xạ đã lưu; Grade tự suy ra từ đúng/sai và độ trễ so với cadence Morse hiện tại. R dưới 85% được tăng ưu tiên trong bản điện kế tiếp.</p>
        <p v-if="hasDecayedReflex" class="mt-2 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs leading-5">{{ decayItems.filter(state => state.retrievability < 0.85).map(state => state.character).join(', ') }} đang dưới ngưỡng 85% độ bền phản xạ; bài luyện thích ứng sẽ ưu tiên ôn lại.</p>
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
