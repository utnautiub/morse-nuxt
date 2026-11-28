<script setup lang="ts">
import { CircleCheck, Goal } from '@lucide/vue'
import { evalWeek, hasTarget, targetLabel } from '~/utils/target'

/** Học viên: chỉ tiêu luyện tập do cán bộ đặt cho trung đội + tiến độ hôm nay và 7 ngày. */
const auth = useAuth()
const sessions = useSessionsStore()
const unit = computed(() => auth.units.value.find(u => u.id === auth.profile.value?.unit_id) ?? null)
const target = computed(() => hasTarget(unit.value?.target) ? unit.value!.target! : null)
const week = computed(() => target.value ? evalWeek(sessions.all, target.value) : [])
const today = computed(() => week.value[6])
const metDays = computed(() => week.value.filter(d => d.met).length)
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const remain = computed(() => today.value && target.value ? Math.max(0, target.value.min - today.value.min) : 0)
</script>

<template>
  <section v-if="target && today" class="rounded-xl border bg-card p-4 sm:p-5" :class="today.met ? 'border-emerald-500/40' : ''" aria-label="Chỉ tiêu luyện tập của trung đội">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="flex min-w-0 items-start gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-lg" :class="today.met ? 'bg-emerald-500/10 text-emerald-600' : 'bg-primary/10 text-primary'">
          <component :is="today.met ? CircleCheck : Goal" class="size-5" />
        </span>
        <div class="min-w-0">
          <div class="text-xs font-medium text-muted-foreground">Chỉ tiêu của {{ unit?.name }}</div>
          <div class="font-semibold">{{ targetLabel(target) }}</div>
          <p v-if="target.note" class="mt-1 text-sm text-muted-foreground">“{{ target.note }}”</p>
        </div>
      </div>
      <div class="text-right">
        <div class="font-mono text-2xl font-semibold" :class="today.met ? 'text-emerald-600' : ''">{{ today.min }}<span class="text-sm font-normal text-muted-foreground">/{{ target.min }} phút</span></div>
        <div class="text-xs" :class="today.met ? 'text-emerald-600' : 'text-muted-foreground'">
          <template v-if="today.met">Hôm nay đã đạt ✓</template>
          <template v-else-if="remain > 0">Còn {{ remain }} phút hôm nay</template>
          <template v-else>Đủ giờ — cần chính xác ≥ {{ Math.round((target.acc || 0) * 100) }}% (đang {{ today.acc == null ? '—' : Math.round(today.acc * 100) + '%' }})</template>
        </div>
      </div>
    </div>
    <div class="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full transition-all" :class="today.met ? 'bg-emerald-500' : 'bg-primary'" :style="{ width: `${Math.min(100, (today.min / target.min) * 100)}%` }" /></div>
    <div class="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <div class="flex gap-1.5">
        <span v-for="d in week" :key="d.day" class="grid w-7 justify-items-center gap-1" :title="`${new Date(d.day).toLocaleDateString('vi-VN')}: ${d.min} phút${d.met ? ' · đạt' : ''}`">
          <i class="size-2.5 rounded-full" :class="d.met ? 'bg-emerald-500' : d.min ? 'bg-amber-400' : 'bg-border'" />
          <span class="text-[10px]">{{ DOW[new Date(d.day).getDay()] }}</span>
        </span>
      </div>
      <span>Đạt <b class="font-mono text-foreground">{{ metDays }}/7</b> ngày gần nhất</span>
    </div>
  </section>
</template>
