<script setup lang="ts">
/** Hộp thoại cài đặt nhanh, mở từ nút ở đầu mỗi trang hoặc từ menu. */
const settings = useSettingsStore()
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
      <SettingsSoundFields />
      <SettingsNoiseFields />
      <Separator />
      <SwitchRow label="Phát đầu bản điện" hint="Thêm dấu mở đầu và kết thúc vào tín hiệu phát." :model-value="settings.s.header" @update:model-value="settings.set({ header: $event })" />
      <SwitchRow label="Ẩn bản điện khi bắt đầu phát" hint="Ẩn cả băng ký hiệu lẫn nội dung đáp án để bạn tập trung nghe. Có thể hiện lại sau khi xác nhận." :model-value="settings.s.hideAnswerByDefault" @update:model-value="settings.set({ hideAnswerByDefault: $event })" />
      <SwitchRow label="Phát số tắt" hint="Áp dụng cho các mục có phát chữ số; có thể bật/tắt riêng trước khi bắt đầu thi." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
      <Separator />
      <SettingsAiConsentRow />
      <Separator />
      <SettingsDefaultsBox />
    </div>
    <template #footer>
      <Button variant="outline" @click="full">Cài đặt đầy đủ</Button>
      <Button @click="settings.dialogOpen = false">Xong</Button>
    </template>
  </Dialog>
</template>
