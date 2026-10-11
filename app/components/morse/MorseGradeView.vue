<script setup lang="ts">
import type { GroupGrade } from '~/types'

/** Lưới chấm bài theo nhóm: ký tự sai tô đỏ, đáp án hiện dưới nhóm sai. */
const props = withDefaults(defineProps<{ grade: GroupGrade; showAnswer?: boolean }>(), { showAnswer: true })
const mobile = useMobile()
const per = computed(() => (mobile.value ? 3 : 5))
const rows = computed(() => {
  const out: GroupGrade['rows'][] = []
  for (let i = 0; i < props.grade.rows.length; i += per.value) out.push(props.grade.rows.slice(i, i + per.value))
  return out
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-for="(row, ri) in rows" :key="ri" class="flex items-start gap-2 max-sm:flex-nowrap">
      <span class="w-8 shrink-0 pt-1.5 font-mono text-xs text-muted-foreground">{{ ri * per + 1 }}</span>
      <div
        v-for="(r, k) in row"
        :key="k"
        class="flex min-w-26 flex-col items-center rounded-md border px-2 py-1 text-sm tracking-widest max-sm:min-w-0 max-sm:flex-1"
        :class="r.exact ? 'border-success/35 bg-success/10' : 'border-destructive/35 bg-destructive/8'"
      >
        <span class="font-mono">
          <span v-for="(c, j) in [...r.ans]" :key="j" :class="r.got[j] === c ? '' : 'font-bold text-destructive'">{{ r.got[j] || '·' }}</span>
        </span>
        <small v-if="!r.exact && showAnswer" class="font-mono text-[11px] text-muted-foreground">{{ r.ans }}</small>
      </div>
    </div>
  </div>
</template>
