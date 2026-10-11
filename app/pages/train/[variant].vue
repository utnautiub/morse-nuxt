<script setup lang="ts">
import { TRAIN_TITLES, TRAIN_VARIANTS, type TrainVariant } from '~/config/training'

definePageMeta({ validate: (route) => TRAIN_VARIANTS.includes(String(route.params.variant) as TrainVariant) })
const route = useRoute()
const variant = computed(() => route.params.variant as TrainVariant)
useHead({ title: () => TRAIN_TITLES[variant.value]?.title ?? 'Luyện thu' })
</script>

<template>
  <!-- key: đổi phương pháp thì dựng lại toàn bộ trạng thái luyện -->
  <TrainingView :key="variant" :variant="variant" />
</template>
