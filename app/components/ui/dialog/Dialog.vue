<script setup lang="ts">
import { X } from 'lucide-vue-next'

defineProps<{ title: string; description?: string }>()
const open = defineModel<boolean>('open', { default: false })

const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') open.value = false }
watch(open, (v) => {
  if (v) window.addEventListener('keydown', onKey)
  else window.removeEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      data-dialog-open
      class="fixed inset-0 z-60 grid place-items-center bg-black/55 p-4 max-sm:place-items-end max-sm:p-0"
      @mousedown.self="open = false"
    >
      <div role="dialog" aria-modal="true" :aria-label="title" class="relative max-h-[92vh] w-full max-w-xl overflow-auto rounded-xl border bg-card shadow-2xl max-sm:rounded-b-none max-sm:rounded-t-2xl">
        <Button variant="ghost" size="icon" class="absolute right-2 top-2" aria-label="Đóng" @click="open = false"><X /></Button>
        <div class="flex flex-col gap-1 p-5 pb-1 pr-12">
          <h3 class="text-base font-semibold">{{ title }}</h3>
          <p v-if="description" class="text-sm text-muted-foreground">{{ description }}</p>
        </div>
        <div class="p-5 py-4"><slot /></div>
        <div v-if="$slots.footer" class="flex flex-wrap justify-end gap-2 px-5 pb-5 max-sm:[&>*]:flex-1"><slot name="footer" /></div>
      </div>
    </div>
  </Teleport>
</template>
