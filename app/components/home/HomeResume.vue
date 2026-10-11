<script setup lang="ts">
import { Flame, Play } from 'lucide-vue-next'
import { dailySeries } from '~/utils/stats'

/** "Học tiếp" mục đang học và chuỗi ngày luyện. */
const settings = useSettingsStore()
const sessions = useSessionsStore()
const lastPage = useSyncedRecord<{ page: string; t: number } | null>('last-page', 'pref', null)
const koch = useSyncedRecord<{ level?: number } | null>('tr-koch', 'pref', null)

const label = computed(() => {
  const L: Record<string, string> = {
    '/learn': 'Học ký hiệu',
    '/train/speed': `Luyện theo tốc độ · ${settings.s.gpm} nhóm/phút`,
    '/train/farnsworth': `Farnsworth · giãn cách ×${settings.s.charSpace}`,
    '/train/adaptive': 'Luyện thông minh',
    '/practice': 'Bài tập thu bản điện',
    '/train/koch': `Koch · mức ${koch.value?.level || 1}`,
  }
  return lastPage.value ? L[lastPage.value.page] : undefined
})
const todayMin = computed(() => dailySeries(sessions.all, 1)[0]?.min ?? 0)
</script>

<template>
  <section v-if="label || sessions.all.length" class="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
    <div v-if="label" class="flex flex-col items-start gap-1 rounded-lg border border-primary/45 bg-primary/5 p-4">
      <span class="text-xs text-muted-foreground">Tiếp tục bài đang học</span>
      <b class="text-lg">{{ label }}</b>
      <Button size="sm" class="mt-1.5" @click="navigateTo(lastPage!.page)"><Play />Học tiếp</Button>
    </div>
    <button v-if="sessions.all.length" type="button" class="flex items-center gap-3 rounded-lg border bg-card p-4 text-left" @click="navigateTo('/progress')">
      <Flame class="size-6 text-accent" />
      <span class="flex flex-col text-sm"><b class="text-2xl">{{ sessions.streak.current }}</b> ngày liên tiếp</span>
      <span class="text-sm text-muted-foreground">hôm nay {{ Math.round(todayMin) }} phút</span>
    </button>
  </section>
</template>
