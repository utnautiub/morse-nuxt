<script setup lang="ts">
withDefaults(defineProps<{ on?: boolean; label?: string }>(), { on: false, label: 'Đèn tín hiệu' })
</script>

<template>
  <div class="flex items-center gap-2.5" title="Đèn tín hiệu">
    <span class="lamp" :class="{ on }" />
    <span class="text-xs text-muted-foreground">{{ label }}</span>
  </div>
</template>
