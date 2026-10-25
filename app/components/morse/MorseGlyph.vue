<script setup lang="ts">
const props = defineProps<{ ch: string; abbrev?: boolean; active?: boolean; big?: boolean; compact?: boolean; mask?: boolean; hideCharacter?: boolean }>()
</script>

<template>
  <div
    class="glyph flex min-w-14 flex-none flex-col items-center gap-2 rounded-lg px-2 pb-2.5 pt-2 transition-colors max-sm:min-w-12"
    :class="{ active, 'glyph-big min-w-18 px-2.5 py-3': big, 'glyph-compact': compact }"
  >
    <b v-if="!hideCharacter" class="font-mono font-bold leading-none" :class="big ? 'text-3xl' : 'text-lg'">{{ mask ? '?' : ch }}</b>
    <MorsePattern :ch="ch" :abbrev="abbrev" :big="big" :compact="compact" :label="`Mã Morse của ký tự ${mask ? 'chưa xác định' : ch}`" />
  </div>
</template>
