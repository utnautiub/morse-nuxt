<script setup lang="ts">
/** Hộp thoại cài đặt nhanh, mở từ nút ở đầu mỗi trang hoặc từ menu. */
const settings = useSettingsStore()
const presets = [[8, 'Mới học'], [15, 'Chuẩn 75'], [25, 'Nhanh']] as const
const full = () => { settings.dialogOpen = false; navigateTo('/settings') }
</script>

<template>
  <Dialog
    v-model:open="settings.dialogOpen"
    title="Cài đặt chung"
    description="Thiết lập một lần, dùng ở mọi mục. Chỉnh ở đâu cũng được giữ nguyên khi chuyển sang mục khác."
  >
    <div class="flex flex-col gap-4">
      <SettingsSpeedField />
      <div class="flex flex-wrap gap-2">
        <Button v-for="p in presets" :key="p[0]" size="sm" :variant="settings.s.gpm === p[0] ? 'secondary' : 'outline'" @click="settings.set({ gpm: p[0] })">{{ p[1] }} · {{ p[0] }}</Button>
      </div>
      <SettingsSoundFields />
      <SettingsNoiseFields />
      <SwitchRow label="Phát số tắt" hint="Chữ số rút gọn khi phát (bài thi luôn dùng số tắt)." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
      <Separator />
      <SettingsDefaultsBox />
    </div>
    <template #footer>
      <Button variant="outline" @click="full">Cài đặt đầy đủ</Button>
      <Button @click="settings.dialogOpen = false">Xong</Button>
    </template>
  </Dialog>
</template>
