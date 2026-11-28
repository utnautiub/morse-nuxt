<script setup lang="ts">
import { provide, ref, useId } from 'vue'
defineProps<{ label: string; hint?: string; right?: string | number }>()

// Gắn nhãn với ô nhập bên trong (Input/Select đầu tiên "nhận" id) ⇒ bấm nhãn để nhập, trình đọc màn hình đọc đúng tên ô.
const id = ref(`f-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`)
const hintId = `${id.value}-hint`
const ctx = { id, hintId, claimed: false }
provide('ui-field', ctx)
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-between gap-2">
      <Label :for="id">{{ label }}</Label>
      <span v-if="right != null" class="text-right font-mono text-xs text-muted-foreground">{{ right }}</span>
    </div>
    <slot />
    <p v-if="hint" :id="hintId" class="text-xs text-muted-foreground">{{ hint }}</p>
  </div>
</template>
