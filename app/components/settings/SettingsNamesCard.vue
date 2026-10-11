<script setup lang="ts">
import { RotateCcw } from 'lucide-vue-next'
import { DEFAULT_NAMES } from '~/config/names'
import { DIGITS, LETTERS } from '~/utils/morse'

/** Bảng cách đọc từng chữ khi nghe lại bản điện (ví dụ A = An, C = Châu). */
const { push } = useToast()
const saved = useSyncedRecord<Record<string, string> | null>('names', 'pref', null)
const cur = computed(() => ({ ...DEFAULT_NAMES, ...(saved.value || {}) }))
const chars = [...LETTERS, ...DIGITS]
const setOne = (c: string, v: string) => { saved.value = { ...(saved.value || {}), [c]: v } }
const clear = () => { saved.value = {}; push('Đã xóa bảng tên chữ cái.', 'ok') }
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Đọc chữ cái</CardTitle>
      <CardDescription>Điền cách đọc từng chữ khi nghe lại bản điện (ví dụ A = An, C = Châu). Chữ để trống sẽ đọc theo tên chữ cái. Dùng giọng tiếng Việt của thiết bị.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <div class="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2 max-sm:grid-cols-2">
        <label v-for="c in chars" :key="c" class="grid grid-cols-[1.4rem_1fr] items-center gap-1.5">
          <b class="font-mono">{{ c }}</b>
          <input
            :value="cur[c] || ''"
            placeholder="…"
            autocapitalize="words"
            class="h-9 w-full rounded-md border border-input bg-card px-2 text-sm focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20"
            @input="setOne(c, ($event.target as HTMLInputElement).value)"
          />
        </label>
      </div>
      <Button variant="ghost" size="sm" class="self-start" @click="clear"><RotateCcw />Xóa bảng</Button>
    </CardContent>
  </Card>
</template>
