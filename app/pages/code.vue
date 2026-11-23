<script setup lang="ts">
import { AudioLines, Search, Volume2 } from '@lucide/vue'
import { ALL_CHARS, DIGITS, LETTERS, MORSE, PUNCT, buildTimeline, patternOf } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'

useHead({
  title: 'Bảng mã Morse',
  meta: [{ name: 'description', content: 'Tra cứu bảng mã Morse quốc tế, lọc chữ cái, chữ số và dấu câu; nhấn ký tự để nghe tín hiệu.' }],
})

const settings = useSettingsStore()
const player = useMorsePlayer()
const query = ref('')
const category = ref<'all' | 'letters' | 'digits' | 'punct'>('all')
const groups = [
  { value: 'all', label: 'Tất cả', count: ALL_CHARS.length },
  { value: 'letters', label: 'Chữ cái', count: LETTERS.length },
  { value: 'digits', label: 'Chữ số', count: DIGITS.length },
  { value: 'punct', label: 'Dấu câu', count: PUNCT.length },
] as const

const visibleChars = computed(() => {
  const source = category.value === 'letters' ? LETTERS
    : category.value === 'digits' ? DIGITS
      : category.value === 'punct' ? PUNCT : ALL_CHARS
  const term = query.value.trim().toUpperCase()
  return source.filter(char => !term || char.includes(term) || (patternOf(char, settings.s.abbrev) || MORSE[char] || '').includes(term.replace(/·/g, '.').replace(/—/g, '-')))
})

const codeAiPrompt = computed(() => {
  const list = visibleChars.value.filter(char => char !== ' ').slice(0, 26)
  const scope = query.value.trim() || category.value !== 'all' ? `các ký tự ${list.join(' ')}` : 'bảng chữ cái Morse'
  return `Cho mình mẹo nhớ ${scope} (theo nhịp nghe, không đếm chấm gạch) và chỉ ra những cặp dễ nhầm.`
})
useAiPageContext(() => ({ data: { filter: category.value, search: query.value.trim().slice(0, 20), visible: visibleChars.value.length } }))

function playChar(char: string) {
  player.play(buildTimeline(char, toTimingOpts(settings.s, { charSpace: 1, wordSpace: 1 })), toPlayOpts(settings.s))
}
function playGroup() {
  if (!visibleChars.value.length) return
  player.play(buildTimeline(visibleChars.value.join(' '), toTimingOpts(settings.s)), toPlayOpts(settings.s))
}
</script>

<template>
  <div class="code-page flex flex-col gap-6">
    <header class="flex flex-wrap items-end justify-between gap-4 border-b pb-5" data-guide="code-intro">
      <div>
        <div class="eyebrow mb-2"><span class="status-dot" /> BẢNG MÃ / 01</div>
        <h1 class="text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.065em]">Bảng mã Morse<span class="text-muted-foreground">.</span></h1>
        <p class="mt-3 max-w-[62ch] text-sm leading-6 text-muted-foreground">Tra cứu nhanh chữ cái, chữ số và dấu câu. Nhấn vào bất kỳ ô nào để nghe tín hiệu tương ứng.</p>
      </div>
      <div class="flex items-center gap-2">
        <NuxtLink to="/learn" class="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium no-underline hover:bg-muted"><AudioLines class="size-4" /> Sang phần học</NuxtLink>
        <MorseTransportControls :state="player.playing.value ? 'playing' : 'idle'" mode="player" size="sm" start-label="Nghe danh sách" stop-label="Dừng phát" :disabled="!visibleChars.length" @start="playGroup" @stop="player.stop()" />
      </div>
    </header>

    <section class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_270px]" data-guide="code-workspace">
      <div class="overflow-hidden rounded-lg border bg-card">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:px-5">
          <div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Nhóm ký tự" data-guide="code-filters">
            <button v-for="item in groups" :key="item.value" type="button" role="tab" :aria-selected="category === item.value" class="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors" :class="category === item.value ? 'border-foreground/50 bg-muted text-foreground' : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'" @click="category = item.value">{{ item.label }} <span class="ml-1 font-mono opacity-60">{{ item.count }}</span></button>
          </div>
          <span class="font-mono text-[10px] text-muted-foreground">{{ visibleChars.length }} KÝ TỰ</span>
        </div>

        <div class="border-b p-4 sm:px-5">
          <label class="relative block" data-guide="code-search">
            <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input v-model="query" type="search" class="h-11 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none transition-colors focus:border-ring" placeholder="Tìm ký tự hoặc mã chấm gạch (vd: A, 3, .-)…" aria-label="Tìm ký tự Morse" />
          </label>
        </div>

        <div class="code-grid p-3 sm:p-4" aria-live="polite" data-guide="code-grid">
          <button v-for="char in visibleChars" :key="char" type="button" class="code-cell group" :aria-label="`Nghe mã Morse ${char}: ${patternOf(char, settings.s.abbrev) || MORSE[char]}`" @click="playChar(char)">
            <span class="code-cell-top"><b>{{ char === ' ' ? '␠' : char }}</b><Volume2 class="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" /></span>
            <MorsePattern :ch="char" :abbrev="settings.s.abbrev" compact :label="`Mã Morse của ký tự ${char}`" preview class="code-cell-pattern" />
          </button>
          <div v-if="!visibleChars.length" class="col-span-full py-12 text-center text-sm text-muted-foreground">Không có ký tự khớp với tìm kiếm.</div>
        </div>
        <div class="code-legend-footer border-t px-4 py-3 sm:px-5" aria-label="Chú giải mã Morse">
          <div class="code-legend-items">
            <span class="code-legend-item"><i class="code-legend-mark is-dot" aria-hidden="true" /><span>Chấm</span></span>
            <span class="code-legend-item"><i class="code-legend-mark is-dash" aria-hidden="true" /><span>Gạch</span></span>
          </div>
          <span class="code-legend-action">Nhấn vào ký tự để nghe</span>
        </div>
      </div>

      <aside class="flex flex-col gap-4" data-guide="code-audio">
        <Card>
          <CardHeader><CardTitle>Nghe mẫu</CardTitle><CardDescription>Cấu hình âm thanh dùng chung trong toàn bộ ứng dụng.</CardDescription></CardHeader>
          <CardContent class="flex flex-col gap-3">
            <SettingsAudioPanel />
            <SwitchRow v-if="category === 'all' || category === 'digits'" label="Phát số tắt" hint="Chọn cách phát rút gọn cho các ô chữ số trong bảng mã." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
            <div class="flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground"><span class="status-dot" /> {{ player.playing.value ? 'Đang phát tín hiệu' : 'Sẵn sàng phát' }}</div>

          </CardContent>
        </Card>
        <div class="rounded-lg border border-dashed p-4 text-xs leading-6 text-muted-foreground">
          <div class="mb-2 flex items-center gap-2 font-medium text-foreground"><AudioLines class="size-4" />Mẹo ghi nhớ</div>
          <p>Bắt đầu bằng cách nghe cả nhịp của một ký tự, thay vì đếm chấm và gạch riêng lẻ. Các ký tự dễ nhầm nên được luyện xen kẽ bằng âm thanh.</p>
          <AiAskButton class="mt-3" :prompt="codeAiPrompt" label="Hỏi AI mẹo nhớ" />
          <NuxtLink to="/reflex" class="mt-3 ml-2 inline-flex items-center gap-1.5 font-medium text-foreground no-underline hover:underline">Thử phản xạ Morse <span aria-hidden="true">↗</span></NuxtLink>
        </div>
      </aside>
    </section>
  </div>
</template>
