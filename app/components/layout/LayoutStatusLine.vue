<script setup lang="ts">
const pwa = usePwa()
const sync = useSyncStatus()
const info = computed(() => {
  if (!pwa.online.value) return { dot: 'bg-accent', text: 'Ngoại tuyến' }
  if (sync.value.state === 'syncing') return { dot: 'bg-primary animate-pulse', text: 'Đang đồng bộ…' }
  if (sync.value.state === 'ok') return { dot: 'bg-success', text: 'Đã đồng bộ' }
  if (sync.value.state === 'error') return { dot: 'bg-destructive', text: 'Lỗi đồng bộ' }
  return { dot: 'bg-success', text: 'Trực tuyến' }
})
const pending = computed(() => (sync.value.pending > 0 && sync.value.state !== 'off' ? ` · ${sync.value.pending} chờ gửi` : ''))
</script>

<template>
  <div class="inline-flex items-center gap-1.5 text-xs text-muted-foreground" data-testid="status-line">
    <i class="size-2 rounded-full" :class="info.dot" />
    <span class="max-sm:hidden">{{ info.text }}{{ pending }}</span>
  </div>
</template>
