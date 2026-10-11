<script setup lang="ts">
import { Lock } from 'lucide-vue-next'
import type { ExamState } from '~/composables/useExam'

const props = defineProps<{ e: ExamState }>()
const error = ref('')
function go() {
  if (!props.e.user.name.trim()) { error.value = 'Nhập tên người sử dụng để vào thi.'; return }
  props.e.phase = 'intro'
}
</script>

<template>
  <Card class="mx-auto my-4 w-full max-w-110">
    <CardHeader>
      <CardTitle>Đăng nhập vào bài thi</CardTitle>
      <CardDescription>Kết quả sẽ được lưu theo tên của bạn trên thiết bị này.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Field label="Người sử dụng">
        <Input v-model="e.user.name" placeholder="Họ và tên" autofocus data-testid="exam-name" @input="error = ''" @keydown.enter="go" />
      </Field>
      <Field label="Mật khẩu" hint="Chỉ để nhập theo yêu cầu của giáo viên; không bắt buộc.">
        <Input v-model="e.user.pass" type="password" @keydown.enter="go" />
      </Field>
      <p v-if="error" class="text-sm text-destructive" data-testid="exam-error">{{ error }}</p>
    </CardContent>
    <CardFooter><Button data-testid="exam-login" @click="go"><Lock />Vào thi</Button></CardFooter>
  </Card>
</template>
