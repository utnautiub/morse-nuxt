<script setup lang="ts">
import { Moon, SlidersHorizontal, Sun } from 'lucide-vue-next'

const settings = useSettingsStore()
const theme = useAppTheme()
</script>

<template>
  <aside class="sticky top-0 flex h-screen flex-col gap-4 overflow-auto border-r bg-card px-4 py-5">
    <LayoutBrand />
    <LayoutNavList />
    <div class="mt-auto flex flex-col gap-1.5">
      <LayoutStatusLine class="mb-1" />
      <Button variant="outline" size="sm" class="w-full justify-start" @click="settings.dialogOpen = true">
        <SlidersHorizontal />Cài đặt nhanh
        <span class="ml-auto text-xs font-normal text-muted-foreground">{{ settings.s.gpm }} nhóm/phút</span>
      </Button>
      <Button variant="ghost" size="sm" @click="theme.toggle()">
        <Sun v-if="theme.dark.value" /><Moon v-else />{{ theme.dark.value ? 'Giao diện sáng' : 'Giao diện tối' }}
      </Button>
    </div>
  </aside>
</template>
