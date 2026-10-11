<script setup lang="ts">
import { Check } from 'lucide-vue-next'
const { items } = useToast()
</script>

<template>
  <div class="fixed bottom-20 right-4 z-80 flex max-w-[min(380px,calc(100vw-2rem))] flex-col gap-2 max-sm:left-3 max-sm:right-3 max-sm:max-w-none lg:bottom-4" aria-live="polite">
    <div v-for="t in items" :key="t.id" class="flex items-center gap-2 rounded-lg bg-foreground px-4 py-3 text-sm text-background shadow-lg">
      <Check v-if="t.kind === 'ok'" class="size-4 text-accent" />
      {{ t.msg }}
    </div>
  </div>
</template>
