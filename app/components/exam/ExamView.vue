<script setup lang="ts">
import { Settings2, User } from 'lucide-vue-next'
import type { ExamMode } from '~/config/exam'

/** Phòng thi: ghép các giai đoạn đăng nhập → thông tin → làm bài → kết quả. Logic ở composables/useExam.ts. */
const props = defineProps<{ mode: ExamMode }>()
const e = useExam(props.mode)
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead :title="e.M.title" :desc="e.M.desc">
      <Badge v-if="e.user.name && e.M.official && e.phase !== 'login'" variant="secondary"><User />{{ e.user.name }}</Badge>
      <Button variant="outline" size="sm" @click="e.teacherOpen = true"><Settings2 />Bản điện của giáo viên</Button>
    </LayoutPageHead>
    <ExamLogin v-if="e.phase === 'login'" :e="e" />
    <ExamIntro v-else-if="e.phase === 'intro'" :e="e" />
    <ExamRun v-else-if="e.phase === 'run'" :e="e" />
    <ExamResult v-else :e="e" />
    <ExamTeacherDialog v-model:open="e.teacherOpen" :e="e" />
  </div>
</template>
