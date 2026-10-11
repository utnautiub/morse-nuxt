<script setup lang="ts">
import { Check, RotateCcw, Save } from 'lucide-vue-next'
import { summarize } from '~/utils/settings-summary'

/** Bộ mặc định của người dùng: lưu cài đặt hiện tại, áp dụng lại cho mọi mục, khôi phục gốc. */
const settings = useSettingsStore()
const { push } = useToast()
const apply = () => { settings.applyDefault(); push('Đã áp dụng bộ mặc định cho tất cả các mục.', 'ok') }
const save = () => { settings.saveDefault(); push('Đã lưu cài đặt hiện tại làm bộ mặc định.', 'ok') }
const reset = () => { settings.resetFactory(); push('Đã khôi phục cài đặt gốc.', 'ok') }
</script>

<template>
  <div class="flex flex-col gap-2.5 rounded-lg border border-dashed border-input bg-muted/50 p-3.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <b class="text-sm">Bộ mặc định của bạn</b>
      <Badge :variant="settings.isDefault ? 'success' : 'outline'">{{ settings.isDefault ? 'Đang trùng với bộ mặc định' : 'Khác bộ mặc định' }}</Badge>
    </div>
    <p class="text-sm text-muted-foreground">{{ summarize(settings.def) }}</p>
    <div class="flex flex-wrap gap-2">
      <Button size="sm" :disabled="settings.isDefault" @click="apply"><Check />Áp dụng bộ mặc định</Button>
      <Button size="sm" variant="secondary" :disabled="settings.isDefault" @click="save"><Save />Lưu hiện tại làm mặc định</Button>
      <Button size="sm" variant="ghost" @click="reset"><RotateCcw />Khôi phục gốc</Button>
    </div>
  </div>
</template>
