<script setup lang="ts">
import { HELP } from '~/content/help'
useHead({ title: 'Trợ giúp' })
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead title="Trợ giúp" desc="Hướng dẫn sử dụng, chuyển thể từ tài liệu đi kèm phần mềm gốc." />
    <Card><CardContent class="pt-3"><Accordion :items="HELP" /></CardContent></Card>
  </div>
</template>
