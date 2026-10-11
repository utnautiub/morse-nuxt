<script setup lang="ts">
import { FEATURES } from '~/config/features'
</script>

<template>
  <section>
    <h2 class="mb-3.5 text-lg font-semibold tracking-tight">Các chức năng</h2>
    <div class="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3.5 max-sm:grid-cols-1">
      <NuxtLink
        v-for="f in FEATURES"
        :key="f.to"
        :to="f.to"
        class="flex flex-col gap-1.5 rounded-lg border bg-card p-4 text-left text-foreground no-underline transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
      >
        <component :is="f.icon" class="mb-1 size-6 text-primary" />
        <b class="text-[15px]">{{ f.title }}</b>
        <span class="text-sm text-muted-foreground">{{ f.desc }}</span>
      </NuxtLink>
    </div>
  </section>
</template>
