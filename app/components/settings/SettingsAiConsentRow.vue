<script setup lang="ts">
const consent = useAiConsent()
const dialog = useSystemDialog()
const enabled = consent.enabled

async function update(value: boolean) {
  await consent.load()
  if (!value) {
    consent.setEnabled(false)
    return
  }
  const accepted = await dialog.confirm({
    title: 'Cho phép gửi dữ liệu tóm tắt sang AI?',
    description: 'Khi bật, câu hỏi và bản tóm tắt cần thiết (thống kê tổng hợp, ký tự đang luyện và một số lượt sai) có thể được gửi tới máy chủ AI để giải thích hoặc cá nhân hóa kế hoạch. Không gửi toàn bộ lịch sử hoặc thông tin nhận dạng. Quyền này chỉ lưu trên thiết bị và có thể tắt bất cứ lúc nào tại Cài đặt.',
    confirmText: 'Đồng ý và bật AI',
    cancelText: 'Để sau',
  })
  if (accepted) consent.setEnabled(true)
}
</script>

<template>
  <SwitchRow
    :model-value="enabled"
    label="Cho phép chia sẻ dữ liệu tóm tắt với AI"
    hint="Chỉ gửi dữ liệu tối thiểu khi bạn chủ động yêu cầu AI. Quyền này lưu trên thiết bị; tắt tại đây để ngừng gửi dữ liệu."
    @update:model-value="update"
  />
</template>
