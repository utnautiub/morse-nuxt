<script setup lang="ts">
import { Trash2 } from '@lucide/vue'

/** Lịch sử các bài phát đã lưu: đường xu hướng điểm và 8 bài gần nhất. */
const history = useKeyingHistoryStore()
const rows = computed(() => history.all.slice(0, 8))
const trend = computed(() => {
  const pts = history.all.slice(0, 20).map(r => r.score).reverse()
  if (pts.length < 2) return ''
  return pts.map((s, i) => `${Math.round((i / (pts.length - 1)) * 300)},${Math.round(56 - (s / 100) * 52)}`).join(' ')
})
const when = (ts: number): string => new Date(ts).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
</script>

<template>
  <section v-if="history.all.length" class="rounded-lg border bg-card" data-guide="keying-history">
    <div class="flex items-center justify-between border-b px-4 py-3">
      <h2 class="text-sm font-semibold">Lịch sử luyện phát</h2>
      <span class="font-mono text-[10px] text-muted-foreground">{{ history.all.length }} BÀI</span>
    </div>
    <div v-if="trend" class="border-b px-4 py-3">
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" class="block h-14 w-full" role="img" aria-label="Xu hướng điểm nhịp phát qua các bài gần nhất">
        <line x1="0" x2="300" y1="30" y2="30" class="stroke-border" stroke-width="1" vector-effect="non-scaling-stroke" />
        <polyline :points="trend" fill="none" class="stroke-foreground" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
      </svg>
    </div>
    <ul class="divide-y">
      <li v-for="r in rows" :key="r.id" class="flex items-center gap-3 px-4 py-2.5 text-sm">
        <span class="w-24 shrink-0 font-mono text-[11px] text-muted-foreground">{{ when(r.ts) }}</span>
        <Badge variant="secondary" class="shrink-0">{{ r.source === 'audio' ? 'Âm thanh' : 'Phím' }}</Badge>
        <span class="w-10 shrink-0 text-right font-semibold">{{ r.score }}</span>
        <span class="min-w-0 flex-1 truncate text-xs text-muted-foreground">{{ r.groupsPerMinute ?? '—' }} nhóm/phút · {{ r.issues }} lỗi{{ r.readAccPct !== null ? ` · đọc đúng ${r.readAccPct}%` : '' }}</span>
        <button type="button" class="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Xóa bài này khỏi lịch sử" @click="r.id && history.remove(r.id)"><Trash2 class="size-4" /></button>
      </li>
    </ul>
  </section>
</template>
