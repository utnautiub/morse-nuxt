<script setup lang="ts">
import { Save, Trash2 } from 'lucide-vue-next'
import { FACTORY } from '~/stores/settings'
import { summarize } from '~/utils/settings-summary'

/** Cấu hình âm thanh đã lưu (tốc độ, tone, giãn cách, nhiễu) và bộ mặc định. */
const settings = useSettingsStore()
const { push } = useToast()
const name = ref('')
const use = (p: (typeof settings.allPresets)[number]) => { settings.applyPreset(p); push(`Đã áp dụng “${p.name}”.`, 'ok') }
const save = () => { settings.savePreset(name.value.trim()); name.value = ''; push('Đã lưu cấu hình hiện tại.', 'ok') }
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Cấu hình đã lưu</CardTitle>
      <CardDescription>Lưu cả bộ tốc độ, tone, giãn cách, nhiễu để dùng lại bằng một lần bấm.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <ul class="m-0 flex list-none flex-col gap-2 p-0">
        <li v-for="p in settings.allPresets" :key="p.id" class="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 max-sm:flex-col max-sm:items-stretch">
          <div class="flex min-w-0 flex-col"><b class="text-sm">{{ p.name }}</b><small class="text-xs text-muted-foreground">{{ summarize({ ...FACTORY, ...p.s }) }}</small></div>
          <div class="flex gap-2">
            <Button size="sm" variant="secondary" @click="use(p)">Dùng</Button>
            <Button v-if="!p.builtin" size="sm" variant="ghost" aria-label="Xóa" @click="settings.deletePreset(p.id)"><Trash2 /></Button>
          </div>
        </li>
      </ul>
      <div class="flex gap-2">
        <Input v-model="name" placeholder="Tên cấu hình, ví dụ: Phòng máy tối" />
        <Button :disabled="!name.trim()" @click="save"><Save />Lưu</Button>
      </div>
      <Separator />
      <SettingsDefaultsBox />
    </CardContent>
  </Card>
</template>
