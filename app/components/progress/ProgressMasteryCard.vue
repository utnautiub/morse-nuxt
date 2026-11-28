<script setup lang="ts">
import { Activity } from '@lucide/vue'

/** Bảng 36 ký tự A–Z, 0–9 tô màu theo mức thành thạo (45 ngày gần nhất). */
const sessions = useSessionsStore()
const CHARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...'0123456789']
const table = computed(() => sessions.table)
const charState = (c: string) => {
  const e = table.value[c]
  if (!e || e.raw < 3) return 'new'
  return e.acc >= 0.9 ? 'good' : e.acc >= 0.75 ? 'mid' : 'weak'
}
const mastered = computed(() => CHARS.filter(c => charState(c) === 'good').length)
const pct = (x: number) => `${Math.round(x * 100)}%`
const STYLE = {
  good: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  mid: 'border-amber-500/40 bg-amber-400/20 text-amber-700 dark:text-amber-300',
  weak: 'border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300',
  new: 'border-dashed text-muted-foreground',
}
</script>

<template>
  <Card>
    <CardHeader class="flex-row items-start justify-between gap-3">
      <div><CardTitle class="flex items-center gap-2"><Activity class="size-5" />Mức thành thạo</CardTitle><CardDescription>Thành thạo = đúng ≥ 90%, gặp ít nhất 3 lần.</CardDescription></div>
      <div class="shrink-0 text-right"><b class="font-mono text-2xl">{{ mastered }}</b><span class="text-sm text-muted-foreground">/{{ CHARS.length }}</span></div>
    </CardHeader>
    <CardContent>
      <div class="grid grid-cols-9 gap-1.5 max-sm:grid-cols-6">
        <span v-for="c in CHARS" :key="c" class="grid aspect-square place-items-center rounded-md border font-mono text-sm font-semibold" :class="STYLE[charState(c)]"
          :title="table[c] && table[c].raw ? `${c}: đúng ${pct(table[c].acc)} · ${table[c].raw} lần gặp` : `${c}: chưa đủ dữ liệu`">{{ c }}</span>
      </div>
      <div class="mt-3 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        <span class="inline-flex items-center gap-1"><i class="size-2.5 rounded-sm bg-emerald-500/60" />Thành thạo</span>
        <span class="inline-flex items-center gap-1"><i class="size-2.5 rounded-sm bg-amber-400/70" />75–89%</span>
        <span class="inline-flex items-center gap-1"><i class="size-2.5 rounded-sm bg-red-500/60" />Dưới 75%</span>
        <span class="inline-flex items-center gap-1"><i class="size-2.5 rounded-sm border border-dashed" />Chưa đủ dữ liệu</span>
      </div>
    </CardContent>
  </Card>
</template>
