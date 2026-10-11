<script setup lang="ts">
import { X } from 'lucide-vue-next'

const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 bg-black/50" @mousedown.self="open = false">
      <div class="flex h-full w-72 max-w-[85vw] flex-col gap-4 overflow-auto bg-card p-4">
        <div class="flex items-center justify-between">
          <LayoutBrand />
          <Button variant="ghost" size="icon" aria-label="Đóng menu" @click="open = false"><X /></Button>
        </div>
        <LayoutNavList @navigate="open = false" />
      </div>
    </div>
  </Teleport>
</template>
