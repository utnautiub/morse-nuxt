<script setup lang="ts">
import { HELP } from '~/content/help'
useHead({ title: 'Trợ giúp' })
</script>

<template>
  <div class="flex flex-col gap-6" data-guide="page-root">
    <div data-guide="help-intro"><LayoutPageHead title="Trợ giúp" desc="Hướng dẫn các chức năng, cách luyện tập, cài đặt và cài ứng dụng khi mất mạng." /></div>
    <Card class="w-full min-w-0" data-guide="help-content"><CardContent class="pt-3 sm:px-6"><Accordion :items="HELP" /></CardContent></Card>
  </div>
</template>
