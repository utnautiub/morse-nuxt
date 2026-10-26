<script setup lang="ts">
import { Target } from '@lucide/vue'
import { ALL_CHARS, buildTimeline } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import { weakChars, weakFocusChars } from '~/utils/stats'

/** Bản đồ độ chính xác từng ký tự (tính cả bài luyện và bài thi). */
const emit = defineEmits<{ (e: 'practice', pool: string): void }>()
const settings = useSettingsStore()
const sessions = useSessionsStore()
const player = useMorsePlayer()

const entries = computed(() => Object.values(sessions.table))
const total = computed(() => entries.value.reduce((t, e) => t + e.raw, 0))
const ok = computed(() => entries.value.reduce((t, e) => t + e.rawOk, 0))
const confirmedWeak = computed(() => weakChars(sessions.table, { minN: 2, below: 0.9, limit: 8 }))
const focusChars = computed(() => weakFocusChars(sessions.table, { below: 0.9, limit: 8 }))
const lowSample = computed(() => focusChars.value.filter((c) => (sessions.table[c]?.raw ?? 0) < 2))
const level = (c: string): 'good' | 'mid' | 'bad' | 'none' => {
  const e = sessions.table[c]
  if (!e || !e.raw) return 'none'
  return e.acc >= 0.9 ? 'good' : e.acc >= 0.7 ? 'mid' : 'bad'
}
const label = (c: string) => { const e = sessions.table[c]; return e && e.raw ? Math.round(e.acc * 100) + '%' : '–' }
const hear = (c: string) => player.play(buildTimeline(c, toTimingOpts(settings.s, { charSpace: 1, wordSpace: 1 })), toPlayOpts(settings.s))
const cellClass = (c: string) => ({
  'bg-success/15 border-success/40': level(c) === 'good',
  'bg-accent/20 border-accent/50': level(c) === 'mid',
  'bg-destructive/15 border-destructive/40': level(c) === 'bad',
  'bg-card': level(c) === 'none',
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Độ chính xác từng ký tự</CardTitle>
      <CardDescription>{{ total ? `${total} lần nhận ký tự · chính xác ${Math.round((ok / total) * 100)}% (tính cả bài luyện và bài thi)` : 'Chưa có dữ liệu. Làm vài lượt luyện nghe hoặc bài thu bản điện.' }}</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-5">
      <SwitchRow label="Phát số tắt" hint="Chỉ ảnh hưởng khi nghe các ký tự 0–9; mã của chữ cái không thay đổi." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
      <div class="grid grid-cols-[repeat(auto-fill,minmax(54px,1fr))] gap-1.5 max-sm:grid-cols-[repeat(auto-fill,minmax(48px,1fr))]">
        <button v-for="c in ALL_CHARS" :key="c" type="button" class="flex flex-col items-center rounded-lg border py-1.5" :class="cellClass(c)" :aria-label="`Ký tự ${c}: ${label(c)}, ${sessions.table[c]?.raw ?? 0} lượt`" :title="`${c} · ${label(c)} · ${sessions.table[c]?.raw ?? 0} lượt`" @click="hear(c)">
          <b class="font-mono text-base">{{ c }}</b><small class="text-[11px] text-muted-foreground">{{ label(c) }}</small>
        </button>
      </div>
      <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span class="inline-flex items-center gap-1"><i class="size-3.5 rounded border border-success/40 bg-success/15" />≥ 90%</span>
        <span class="inline-flex items-center gap-1"><i class="size-3.5 rounded border border-accent/50 bg-accent/20" />70–89%</span>
        <span class="inline-flex items-center gap-1"><i class="size-3.5 rounded border border-destructive/40 bg-destructive/15" />&lt; 70%</span>
        <span class="inline-flex items-center gap-1"><i class="size-3.5 rounded border bg-card" />Chưa luyện</span>
      </p>
      <div class="rounded-lg bg-muted p-3.5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <b class="text-sm">Vì sao hệ thống gợi ý những ký tự này?</b>
            <p v-if="confirmedWeak.length" class="mt-1 text-sm leading-5 text-foreground">Ưu tiên ôn: <b class="font-mono">{{ confirmedWeak.join(' · ') }}</b> — độ chính xác dưới 90% và đã có ít nhất 2 lượt ghi nhận.</p>
            <p v-else class="mt-1 text-sm leading-5 text-muted-foreground">Chưa có ký tự nào dưới 90% với ít nhất 2 lượt. Các ký tự có dữ liệu ít sẽ được kiểm tra thêm trước khi kết luận.</p>
            <p v-if="lowSample.length" class="mt-1.5 text-xs leading-5 text-muted-foreground">Cần kiểm tra thêm: <b class="font-mono text-foreground">{{ lowSample.map(c => `${c} (${label(c)} · ${sessions.table[c]?.raw ?? 0} lượt)`).join(' · ') }}</b>. Mẫu còn ít, nhưng vẫn được đưa vào bài ôn để xác nhận — không bị bỏ qua.</p>
            <p v-else-if="!focusChars.length" class="mt-1.5 text-xs leading-5 text-muted-foreground">Các ký tự đã ghi nhận đều đạt từ 90% trở lên. Hãy tiếp tục luyện để duy trì độ chính xác.</p>
            <p v-if="focusChars.length" class="mt-2 text-xs text-muted-foreground">Bài ôn hiện tại: <span class="font-mono text-foreground">{{ focusChars.join(' · ') }}</span>. Ký tự đạt từ 90% không bị đưa vào trọng tâm.</p>
          </div>
          <Button size="sm" :disabled="!focusChars.length" @click="emit('practice', 'weak')"><Target />Ôn nhóm này</Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
