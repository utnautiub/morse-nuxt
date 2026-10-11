<script setup lang="ts">
import { EXAM_CONFIG, EXAM_MODES, type ExamMode } from '~/config/exam'

definePageMeta({ validate: (route) => EXAM_MODES.includes(String(route.params.mode) as ExamMode) })
const route = useRoute()
const mode = computed(() => route.params.mode as ExamMode)
useHead({ title: () => EXAM_CONFIG[mode.value]?.title ?? 'Thi' })
</script>

<template>
  <!-- key: đổi chế độ thi thì dựng lại phòng thi từ đầu -->
  <ExamView :key="mode" :mode="mode" />
</template>
