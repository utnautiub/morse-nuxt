<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'

defineProps<{ items: { title: string; body: string }[] }>()
const openIdx = ref(0)
</script>

<template>
  <div class="flex flex-col">
    <div v-for="(it, i) in items" :key="it.title" class="border-b last:border-b-0">
      <button type="button" class="flex w-full items-center justify-between gap-4 px-1 py-4 text-left text-[15px] font-semibold" :aria-expanded="openIdx === i" @click="openIdx = openIdx === i ? -1 : i">
        <span>{{ it.title }}</span>
        <ChevronDown class="size-4 text-muted-foreground transition-transform" :class="openIdx === i ? 'rotate-180' : ''" />
      </button>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div v-if="openIdx === i" class="help-body flex max-w-prose flex-col gap-3 px-1 pb-4" v-html="it.body" />
    </div>
  </div>
</template>
