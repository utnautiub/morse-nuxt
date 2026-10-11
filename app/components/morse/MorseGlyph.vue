<script setup lang="ts">
import { patternOf } from '~/utils/morse'

const props = defineProps<{ ch: string; abbrev?: boolean; active?: boolean; big?: boolean; mask?: boolean }>()
const marks = computed(() => [...(patternOf(props.ch, props.abbrev) || '')])
</script>

<template>
  <div
    class="glyph flex min-w-14 flex-none flex-col items-center gap-2 rounded-lg px-2 pb-2.5 pt-2 transition-colors max-sm:min-w-12"
    :class="{ active, 'glyph-big min-w-18 px-2.5 py-3': big }"
  >
    <b class="font-mono font-bold leading-none" :class="big ? 'text-3xl' : 'text-lg'">{{ mask ? '?' : ch }}</b>
    <span class="flex h-2 items-center gap-[3px]">
      <i v-for="(m, i) in marks" :key="i" class="mark" :class="m === '.' ? 'dot' : 'dash'" />
    </span>
  </div>
</template>
