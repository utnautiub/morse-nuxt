<script setup lang="ts">
import { SlidersHorizontal } from '@lucide/vue'
const settings = useSettingsStore()
</script>

<template>
  <Button variant="outline" size="sm" aria-label="Mở cài đặt chung" data-testid="settings-chip" @click="settings.dialogOpen = true">
    <SlidersHorizontal />
    <span class="tabular-nums">{{ Math.round(settings.s.gpm * 5) }} chữ/phút</span>
    <span class="font-normal text-muted-foreground max-sm:hidden">· {{ settings.s.tone }} Hz</span>
  </Button>
</template>
