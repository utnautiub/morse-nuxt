<script setup lang="ts">
/** Thanh độ chính xác theo ký tự: Q ████░░ 68%. */
defineProps<{ items: { c: string; acc: number; delta?: number | null }[]; clickable?: boolean }>()
const emit = defineEmits<{ (e: 'pick', c: string): void }>()
const level = (acc: number) => (acc >= 0.9 ? 'good' : acc >= 0.7 ? 'mid' : 'bad')
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <component
      :is="clickable ? 'button' : 'div'"
      v-for="x in items"
      :key="x.c"
      class="grid grid-cols-[1.6rem_1fr_3rem_auto] items-center gap-2.5 rounded-md px-1.5 py-1 text-left max-sm:grid-cols-[1.5rem_1fr_2.8rem_auto]"
      :class="{ 'hover:bg-muted': clickable }"
      @click="clickable && emit('pick', x.c)"
    >
      <b class="font-mono text-base">{{ x.c }}</b>
      <span class="h-2.5 overflow-hidden rounded-full bg-secondary">
        <i
          class="block h-full rounded-full"
          :class="{ 'bg-success': level(x.acc) === 'good', 'bg-accent': level(x.acc) === 'mid', 'bg-destructive': level(x.acc) === 'bad' }"
          :style="{ width: pct(x.acc) + '%' }"
        />
      </span>
      <span class="text-right font-mono text-sm">{{ pct(x.acc) }}%</span>
      <small
        v-if="x.delta != null && Math.abs(x.delta) >= 0.02"
        class="text-[11px] font-bold"
        :class="x.delta > 0 ? 'text-success' : 'text-destructive'"
      >{{ x.delta > 0 ? '▲' : '▼' }}{{ Math.abs(Math.round(x.delta * 100)) }}</small>
    </component>
  </div>
</template>
