<script setup lang="ts">
useHead({ title: 'Học ký hiệu Morse' })

const tab = ref('listen')
const pool = ref('letters')
const tabs = [
  { value: 'listen', label: 'Nghe và xem' },
  { value: 'chart', label: 'Bảng mã' },
  { value: 'quiz', label: 'Luyện nghe' },
  { value: 'weak', label: 'Ký tự yếu' },
]
function practice(p: string) {
  pool.value = p; tab.value = 'quiz'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead title="Học ký hiệu Morse" desc="Làm quen từng chữ cái, chữ số và dấu: nghe, nhìn dạng tín hiệu, học theo nhóm dễ nhớ rồi tự thử nghe – gõ lại." />
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Tabs v-model="tab" :tabs="tabs">
        <LearnListenTab v-if="tab === 'listen'" />
        <LearnChartTab v-else-if="tab === 'chart'" @practice="practice" />
        <LearnQuizTab v-else-if="tab === 'quiz'" v-model:pool="pool" />
        <LearnWeakTab v-else @practice="practice" />
      </Tabs>
      <Card>
        <CardHeader><CardTitle>Tốc độ và âm thanh</CardTitle></CardHeader>
        <CardContent><SettingsAudioPanel /></CardContent>
      </Card>
    </div>
  </div>
</template>
