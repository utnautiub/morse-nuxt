<script setup lang="ts">
import { Sparkles } from '@lucide/vue'
import { useAskAi } from '~/composables/useAiPageContext'

/** Nút "Hỏi AI" đặt ngay tại chỗ (kết quả, thẻ thống kê…): mở Trợ lý Morse và gửi câu hỏi kèm ngữ cảnh trang. */
const props = withDefaults(defineProps<{ prompt: string; label?: string; size?: 'sm' | 'default'; variant?: 'outline' | 'ghost' | 'secondary' }>(), {
  label: 'Hỏi AI',
  size: 'sm',
  variant: 'outline',
})
const { ask, locked } = useAskAi()
</script>

<template>
  <Button v-if="!locked" type="button" :size="size" :variant="variant" class="ai-ask-button" :title="prompt" data-testid="ai-ask" @click="ask(props.prompt)">
    <Sparkles class="text-primary" />{{ label }}
  </Button>
</template>
