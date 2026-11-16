<script setup lang="ts">
import { NAV } from '~/config/navigation'

const route = useRoute()
const emit = defineEmits<{ (e: 'navigate'): void }>()
const active = (to: string) => {
  if (to === '/') return route.path === '/'
  const candidates = NAV.flatMap(group => group.items).filter(item => route.path === item.to || route.path.startsWith(item.to + '/')).sort((a, b) => b.to.length - a.to.length)
  return candidates[0]?.to === to
}
</script>

<template>
  <nav class="mobile-nav-list-inner" aria-label="Menu chính">
    <section v-for="(group, index) in NAV" :key="group.group ?? `main-${index}`" class="mobile-nav-group">
      <h3 v-if="group.group" class="mobile-nav-group-label">{{ group.group }}</h3>
      <div class="mobile-nav-items">
        <NuxtLink
          v-for="item in group.items"
          :key="item.to"
          :to="item.to"
          :aria-current="active(item.to) ? 'page' : undefined"
          class="mobile-nav-item"
          :class="{ 'is-active': active(item.to) }"
          @click="emit('navigate')"
        >
          <span class="mobile-nav-item-icon"><component :is="item.icon" class="size-4" /></span>
          <span>{{ item.label }}</span>
          <span v-if="item.beta" class="ml-1 rounded-full border px-1.5 text-[10px] font-semibold uppercase leading-4 tracking-wide text-muted-foreground">Beta</span>
          <span v-if="active(item.to)" class="mobile-nav-item-active-dot" aria-hidden="true" />
        </NuxtLink>
      </div>
    </section>
  </nav>
</template>
