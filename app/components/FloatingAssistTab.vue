<script setup lang="ts">
import { ChevronLeft } from '@lucide/vue'

const route = useRoute()
const { hidden, restore } = useFloatingAssistDock()
const isAdminRoute = computed(() => route.path.startsWith('/admin'))
const isChatPage = computed(() => route.path === '/chat')
const visible = computed(() => hidden.value && !isAdminRoute.value && !isChatPage.value)
</script>

<template>
  <Transition name="floating-assist-tab">
    <button
      v-if="visible"
      type="button"
      class="floating-assist-tab"
      aria-label="Hiện lại Hướng dẫn và Trợ lý Morse"
      title="Hiện lại Hướng dẫn và Trợ lý Morse"
      @click="restore"
    >
      <span class="floating-assist-tab-pulse" aria-hidden="true" />
      <span class="floating-assist-tab-icon"><ChevronLeft class="size-4" /></span>
      <span class="sr-only">Hướng dẫn và Trợ lý Morse đang ẩn</span>
    </button>
  </Transition>
</template>
