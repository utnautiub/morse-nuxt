<script setup lang="ts">
import { Moon, SlidersHorizontal, Sun } from 'lucide-vue-next'
import { titleOf } from '~/config/navigation'

const route = useRoute()
const settings = useSettingsStore()
const theme = useAppTheme()
const title = computed(() => (route.path === '/' ? 'Huấn luyện Morse' : titleOf(route.path)))
</script>

<template>
  <header class="sticky top-0 z-20 flex items-center justify-between gap-2 border-b bg-card px-3 py-2">
    <b class="text-base">{{ title }}</b>
    <div class="flex items-center gap-2">
      <LayoutStatusLine />
      <Button variant="ghost" size="icon" aria-label="Cài đặt nhanh" @click="settings.dialogOpen = true"><SlidersHorizontal /></Button>
      <Button variant="ghost" size="icon" aria-label="Đổi giao diện" @click="theme.toggle()"><Sun v-if="theme.dark.value" /><Moon v-else /></Button>
    </div>
  </header>
</template>
