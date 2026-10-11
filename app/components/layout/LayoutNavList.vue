<script setup lang="ts">
import { NAV } from '~/config/navigation'

/** Danh sách menu (dùng ở thanh bên và ngăn kéo trên điện thoại). */
const route = useRoute()
const emit = defineEmits<{ (e: 'navigate'): void }>()
const active = (to: string) => route.path === to
</script>

<template>
  <nav class="flex flex-col gap-4" aria-label="Menu chính">
    <div v-for="(g, gi) in NAV" :key="gi" class="flex flex-col gap-0.5">
      <div v-if="g.group" class="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{{ g.group }}</div>
      <NuxtLink
        v-for="it in g.items"
        :key="it.to"
        :to="it.to"
        :aria-current="active(it.to) ? 'page' : undefined"
        class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground"
        :class="{ 'bg-secondary font-semibold text-foreground shadow-[inset_3px_0_0_hsl(var(--primary))]': active(it.to) }"
        @click="emit('navigate')"
      >
        <component :is="it.icon" class="size-4" />{{ it.label }}
      </NuxtLink>
    </div>
  </nav>
</template>
