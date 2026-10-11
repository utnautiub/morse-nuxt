<script setup lang="ts">
defineProps<{ disabled?: boolean }>()
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="model"
    :disabled="disabled"
    :data-state="model ? 'on' : 'off'"
    class="relative h-6 w-10 shrink-0 rounded-full bg-input transition-colors data-[state=on]:bg-primary max-sm:h-[1.6rem] max-sm:w-[2.8rem]"
    @click="model = !model"
  >
    <span class="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform max-sm:size-[1.35rem]" :class="model ? 'translate-x-4 max-sm:translate-x-[1.2rem]' : ''" />
  </button>
</template>
