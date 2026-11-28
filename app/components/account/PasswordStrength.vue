<script setup lang="ts">
import { PASSWORD_MIN } from '~/types/account'

/** Thanh 4 nấc báo độ mạnh mật khẩu. */
const props = defineProps<{ value: string }>()
const level = computed(() => {
  const v = props.value
  if (!v) return 0
  let s = v.length >= PASSWORD_MIN ? 1 : 0
  if (v.length >= 12) s++
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++
  if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++
  return Math.max(1, s)
})
</script>

<template>
  <div v-if="value" class="flex items-center gap-2 text-xs text-muted-foreground">
    <div class="grid flex-1 grid-cols-4 gap-1">
      <span v-for="i in 4" :key="i" class="h-1.5 rounded-full" :class="i <= level ? ['bg-red-500', 'bg-amber-400', 'bg-lime-500', 'bg-emerald-500'][level - 1] : 'bg-muted'" />
    </div>
    <span class="w-16 text-right">{{ value.length < PASSWORD_MIN ? 'Quá ngắn' : ['Yếu', 'Tạm được', 'Khá', 'Mạnh'][level - 1] }}</span>
  </div>
</template>
