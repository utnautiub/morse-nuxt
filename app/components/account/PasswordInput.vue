<script setup lang="ts">
import { Eye, EyeOff } from '@lucide/vue'

/** Ô mật khẩu có nút hiện/ẩn. */
defineOptions({ inheritAttrs: false })
const model = defineModel<string>()
const show = ref(false)
</script>

<template>
  <div class="relative">
    <Input v-model="model" v-bind="$attrs" :type="show ? 'text' : 'password'" class="pr-10" />
    <button type="button" class="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground hover:text-foreground"
      :aria-label="show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'" :title="show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'" tabindex="-1" @click="show = !show">
      <component :is="show ? EyeOff : Eye" class="size-4" />
    </button>
  </div>
</template>
