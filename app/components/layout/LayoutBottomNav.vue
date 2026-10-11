<script setup lang="ts">
import { Ellipsis } from 'lucide-vue-next'
import { BOTTOM } from '~/config/navigation'

const route = useRoute()
const emit = defineEmits<{ (e: 'more'): void }>()
const active = (match: string[] = []) => match.some(m => route.path === m || route.path.startsWith(m + '/'))
</script>

<template>
  <nav class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))]" aria-label="Điều hướng nhanh">
    <NuxtLink
      v-for="b in BOTTOM"
      :key="b.to"
      :to="b.to"
      :aria-current="active(b.match) ? 'page' : undefined"
      class="flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium text-muted-foreground no-underline"
      :class="{ 'bg-primary/10 text-primary': active(b.match) }"
    >
      <component :is="b.icon" class="size-5" />{{ b.label }}
    </NuxtLink>
    <button type="button" class="flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium text-muted-foreground" aria-label="Mở menu đầy đủ" @click="emit('more')">
      <Ellipsis class="size-5" />Thêm
    </button>
  </nav>
</template>
