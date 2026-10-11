<script setup lang="ts">
import type { DayStat } from '~/types'

/** Biểu đồ đường SVG theo ngày (không dùng thư viện, chạy offline). */
const props = withDefaults(defineProps<{
  data: DayStat[]; field: 'acc' | 'cpm'; unit?: string; target?: number; max?: number; min?: number; title: string; scale?: number
}>(), { unit: '', min: 0, scale: 1 })

const W = 640, H = 190, L = 38, R = 12, T = 12, B = 26
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const value = (d: DayStat): number | null => { const v = d[props.field]; return v == null ? null : v * props.scale }
const vals = computed(() => props.data.map(value).filter((v): v is number => v != null))
const hi = computed(() => props.max ?? Math.max(10, Math.ceil((Math.max(props.target || 0, ...vals.value, 1) * 1.15) / 10) * 10))
const x = (i: number) => L + (props.data.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (props.data.length - 1))
const y = (v: number) => T + (1 - (v - props.min) / (hi.value - props.min)) * (H - T - B)
const points = computed(() => props.data.map((d, i) => ({ d, v: value(d), i })).filter((p): p is { d: DayStat; v: number; i: number } => p.v != null))
const path = computed(() => points.value.map((p, k) => (k ? 'L' : 'M') + x(p.i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' '))
const ticks = computed(() => [0, 0.5, 1].map(f => props.min + (hi.value - props.min) * f))
const step = computed(() => (props.data.length > 10 ? 5 : 1))
const label = (d: DayStat) => (props.data.length > 10 ? d.d.getDate() + '/' + (d.d.getMonth() + 1) : DOW[d.d.getDay()])
const showLabel = (i: number) => i % step.value === 0 || i === props.data.length - 1
</script>

<template>
  <figure class="m-0" :aria-label="title">
    <svg :viewBox="`0 0 ${W} ${H}`" role="img" preserveAspectRatio="xMidYMid meet" class="block h-auto w-full">
      <g v-for="t in ticks" :key="t">
        <line :x1="L" :x2="W - R" :y1="y(t)" :y2="y(t)" class="stroke-border" />
        <text :x="L - 6" :y="y(t) + 4" text-anchor="end" class="fill-muted-foreground text-[11px]">{{ Math.round(t) }}</text>
      </g>
      <g v-if="target != null && target <= hi">
        <line :x1="L" :x2="W - R" :y1="y(target)" :y2="y(target)" class="stroke-accent" stroke-width="1.5" stroke-dasharray="5 4" />
        <text :x="W - R" :y="y(target) - 4" text-anchor="end" class="fill-muted-foreground text-[11px]">Mục tiêu {{ target }}{{ unit }}</text>
      </g>
      <template v-for="(d, i) in data" :key="d.key">
        <text v-if="showLabel(i)" :x="x(i)" :y="H - 6" text-anchor="middle" class="fill-muted-foreground text-[11px]">{{ label(d) }}</text>
      </template>
      <path v-if="points.length > 1" :d="path" fill="none" class="stroke-primary" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      <circle v-for="p in points" :key="p.d.key" :cx="x(p.i)" :cy="y(p.v)" r="4" class="fill-card stroke-primary" stroke-width="2.5">
        <title>{{ p.d.d.toLocaleDateString('vi-VN') }}: {{ Math.round(p.v) }}{{ unit }}</title>
      </circle>
    </svg>
    <figcaption v-if="!vals.length" class="py-6 text-center text-sm text-muted-foreground">Chưa có dữ liệu trong khoảng này.</figcaption>
  </figure>
</template>
