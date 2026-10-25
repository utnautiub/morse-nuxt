<script setup lang="ts">
import { computed } from 'vue'
import { formatChatMarkdown } from '~/utils/chat-markdown'

const props = defineProps<{ content: string }>()
const rendered = computed(() => formatChatMarkdown(props.content))
</script>

<template>
  <div class="chat-markdown break-words" v-html="rendered" />
</template>
