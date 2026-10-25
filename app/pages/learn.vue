<script setup lang="ts">
useHead({ title: 'Học ký hiệu Morse' })

const tab = ref('listen')
const pool = ref('letters')
const tabs = [
  { value: 'listen', label: 'Nghe và xem' },
  { value: 'quiz', label: 'Luyện nghe' },
  { value: 'weak', label: 'Ký tự yếu' },
]
function practice(p: string) {
  pool.value = p; tab.value = 'quiz'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="flex flex-col gap-6" data-guide="page-root">
    <div data-guide="learn-intro">
      <LayoutPageHead title="Học ký hiệu Morse" desc="Nghe từng ký tự, luyện nhận diện và ôn lại những chữ thường bị nhầm. Bảng tra cứu đầy đủ có trang riêng.">
        <NuxtLink to="/code" class="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium no-underline hover:bg-muted">Mở bảng mã Morse <span aria-hidden="true">↗</span></NuxtLink>
      </LayoutPageHead>
    </div>
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]" data-guide="learn-workspace">
      <div data-guide="learn-tabs">
        <Tabs v-model="tab" :tabs="tabs">
          <LearnListenTab v-if="tab === 'listen'" />
          <LearnQuizTab v-else-if="tab === 'quiz'" v-model:pool="pool" />
          <LearnWeakTab v-else @practice="practice" />
        </Tabs>
      </div>
      <div data-guide="learn-audio">
        <Card>
          <CardHeader><CardTitle>Tốc độ và âm thanh</CardTitle></CardHeader>
          <CardContent><SettingsAudioPanel /></CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>
