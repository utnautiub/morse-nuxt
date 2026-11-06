<script setup lang="ts">
import { FileAudio, Minus, Play, Plus, RotateCcw, Square } from '@lucide/vue'
import { MORSE, analyzeKeying, unitMsOfGpm, type KeyingAnalysis } from '~/utils/morse'

useHead({
  title: 'Luyện phát Morse bằng phím Space',
  meta: [{ name: 'description', content: 'Luyện phát Morse bằng phím Space: xem dạng sóng tín hiệu theo thời gian thực và nhận đánh giá nhịp tích, tà, khoảng nghỉ.' }],
})

const settings = useSettingsStore()
const keying = useMorseKey()
const { marks, armed, keyDown, openDown, nowMs } = keying

const MIN_GPM = 3, MAX_GPM = 40
const targetGpm = ref(Math.min(MAX_GPM, Math.max(MIN_GPM, settings.s.gpm)))
const expectedText = ref('')
const tolerance = ref(0.35)
const levels = [{ label: 'Dễ', value: 0.5 }, { label: 'Chuẩn', value: 0.35 }, { label: 'Nghiêm', value: 0.2 }]
const result = shallowRef<KeyingAnalysis | null>(null)

const howTo = [
  { title: 'Bắt đầu ghi', text: 'Bấm nút “Bắt đầu ghi”. Nhập văn bản mẫu nếu muốn chấm chính xác hơn.' },
  { title: 'Nhấn phím Space', text: 'Nhấn ngắn là tích, nhấn dài gấp ba là tà. Nghỉ ngắn giữa các tín hiệu, nghỉ dài hơn giữa các chữ.' },
  { title: 'Dừng và xem chấm', text: 'Xem điểm, lỗi nằm đúng chỗ nào trên dạng sóng và gợi ý luyện tập.' },
]
const targetUnit = computed(() => unitMsOfGpm(targetGpm.value))
const expectedCode = computed(() => expectedText.value.toUpperCase().split(/\s+/).filter(Boolean)
  .map(word => [...word].map(c => MORSE[c] ?? '').filter(Boolean).join(' ')).join('   ')
  .replace(/\./g, '·').replace(/-/g, '—'))

function analyze() {
  result.value = analyzeKeying(marks.value, { targetUnitMs: targetUnit.value, expectedText: expectedText.value.trim() || undefined, tolerance: tolerance.value })
}
async function begin() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  result.value = null
  await keying.start()
}
function finish() { keying.stop(); analyze() }
function redo() { keying.reset(); result.value = null }
function stepSpeed(delta: number) { targetGpm.value = Math.min(MAX_GPM, Math.max(MIN_GPM, targetGpm.value + delta)) }

// Đổi văn bản mẫu, mức nghiêm ngặt hoặc tốc độ mục tiêu sau khi phát xong: chấm lại ngay trên dữ liệu đã ghi.
watch([expectedText, tolerance, targetGpm], () => { if (result.value && !armed.value) analyze() })

</script>

<template>
  <div class="flex flex-col gap-6">
    <div data-guide="send-intro">
      <LayoutPageHead title="Luyện phát Morse" desc="Dùng phím Space như phím điện báo: nhấn ngắn là tích, nhấn dài là tà. Bạn nghe âm báo, xem dạng sóng theo thời gian thực và nhận đánh giá nhịp khi phát xong." />
    </div>

    <section class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div class="flex min-w-0 flex-col gap-5">
        <!-- Hướng dẫn nhanh khi chưa ghi -->
        <ol v-if="!armed && !result" class="grid gap-3 sm:grid-cols-3" aria-label="Cách dùng">
          <li v-for="(st, k) in howTo" :key="k" class="flex gap-3 rounded-xl border bg-card p-4">
            <span class="grid size-7 shrink-0 place-items-center rounded-full border font-mono text-xs font-semibold">{{ k + 1 }}</span>
            <span class="text-sm leading-6"><b>{{ st.title }}</b><br><span class="text-muted-foreground">{{ st.text }}</span></span>
          </li>
        </ol>

        <div class="flex flex-wrap items-center gap-2" data-guide="send-controls">
          <Button v-if="!armed" size="lg" @click="begin"><Play /> {{ result ? 'Phát lại từ đầu' : 'Bắt đầu ghi' }}</Button>
          <Button v-else size="lg" variant="destructive" @click="finish"><Square /> Dừng và chấm điểm</Button>
          <Button v-if="result && !armed" variant="outline" @click="redo"><RotateCcw /> Xóa kết quả</Button>
          <div v-if="armed" class="ml-auto flex items-center gap-4 font-mono text-xs text-muted-foreground" aria-live="off">
            <span class="flex items-center gap-1.5 font-semibold text-destructive"><span class="size-2 animate-pulse rounded-full bg-destructive" />ĐANG GHI</span>
            <span class="tabular-nums">{{ (nowMs / 1000).toFixed(1) }} s</span>
            <span class="tabular-nums">{{ marks.length }} lần nhấn</span>
          </div>
        </div>

        <!-- Phím phát -->
        <button
          type="button"
          class="relative flex min-h-52 w-full select-none flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border-2 px-4 py-8 text-center transition-all duration-100 max-sm:min-h-56"
          :class="keyDown
            ? 'scale-[0.992] border-primary bg-primary text-primary-foreground shadow-inner'
            : armed ? 'border-foreground/30 bg-card shadow-sm hover:border-foreground/60' : 'border-dashed border-border bg-muted/40 text-muted-foreground'"
          style="touch-action: none"
          :disabled="!armed"
          :aria-pressed="keyDown"
          aria-label="Phím phát Morse: nhấn giữ phím Space hoặc chạm giữ vào đây"
          data-guide="send-key"
          @pointerdown="keying.onPointerDown"
          @pointerup="keying.onPointerUp"
          @pointercancel="keying.onPointerUp"
          @contextmenu.prevent
        >
          <span
            class="flex h-14 w-56 items-center justify-center rounded-xl border-2 font-mono text-sm font-semibold tracking-[0.35em] transition-all duration-100"
            :class="keyDown ? 'translate-y-[3px] border-primary-foreground/70' : 'border-current/50 shadow-[0_4px_0_0_currentColor]'"
          >SPACE</span>
          <span class="text-base font-semibold">{{ !armed ? 'Bấm “Bắt đầu ghi”, sau đó nhấn phím Space' : keyDown ? 'Đang phát…' : 'Nhấn và giữ phím Space (hoặc chạm giữ tại đây)' }}</span>
          <span class="max-w-md text-xs leading-5 opacity-70">Nhấn ngắn là tích, nhấn dài khoảng gấp ba là tà. Khi đang ghi, Space không cuộn trang; bạn nghe âm báo theo tần số trong Cài đặt.</span>
        </button>

        <!-- Dạng sóng -->
        <div class="overflow-hidden rounded-xl border bg-card" data-guide="send-timeline">
          <div class="flex items-center justify-between gap-3 border-b px-4 py-3">
            <h2 class="text-sm font-semibold">{{ result ? 'Dạng sóng bài phát' : 'Dạng sóng trực tiếp' }}</h2>
            <span class="font-mono text-[10px] text-muted-foreground">{{ result ? 'CUỘN NGANG ĐỂ XEM HẾT' : 'CỬA SỔ 10 GIÂY' }}</span>
          </div>
          <div class="p-3">
            <MorseKeyTimeline v-if="result" :marks="marks" :analysis="result" />
            <MorseKeyTimeline v-else live :marks="marks" :open-down="openDown" :now-ms="nowMs" />
          </div>
        </div>

        <template v-if="result">
          <MorseDecodedText :analysis="result" />
          <div data-guide="send-result">
            <MorseKeyingResultPanel :analysis="result" source="space" :target-gpm="targetGpm" :show-decoded="false" />
          </div>
        </template>

        <MorseKeyingHistoryCard />
      </div>

      <aside class="flex flex-col gap-5 rounded-xl border bg-card p-4 lg:sticky lg:top-24" data-guide="send-setup">
        <h2 class="text-sm font-semibold">Thiết lập bài phát</h2>

        <div>
          <div class="mb-2 text-xs font-medium text-muted-foreground">Tốc độ mục tiêu (nhóm/phút)</div>
          <div class="flex items-center gap-2">
            <Button variant="outline" size="icon" :disabled="armed || targetGpm <= MIN_GPM" aria-label="Giảm tốc độ" @click="stepSpeed(-1)"><Minus /></Button>
            <div class="flex-1 text-center font-mono text-2xl font-semibold tabular-nums">{{ targetGpm }}</div>
            <Button variant="outline" size="icon" :disabled="armed || targetGpm >= MAX_GPM" aria-label="Tăng tốc độ" @click="stepSpeed(1)"><Plus /></Button>
          </div>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">1 tích ≈ {{ Math.round(targetUnit) }} ms. Tốc độ chỉ làm mốc; đánh giá dựa trên nhịp thật của bạn.</p>
        </div>

        <div>
          <label for="send-expected" class="mb-2 block text-xs font-medium text-muted-foreground">Văn bản mẫu (không bắt buộc)</label>
          <input id="send-expected" v-model="expectedText" type="text" autocomplete="off" spellcheck="false" :disabled="armed" maxlength="60" class="h-10 w-full rounded-md border bg-background px-3 font-mono text-sm uppercase outline-none transition-colors focus:border-ring disabled:opacity-50" placeholder="VD: CQ DE VN1ABC">
          <p v-if="expectedCode" class="mt-2 break-all font-mono text-xs leading-5 text-muted-foreground">{{ expectedCode }}</p>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">Có văn bản mẫu và phát đủ số lần nhấn thì hệ thống mới phân biệt chắc chắn lỗi <b>dính</b>, <b>rời</b> và nhầm tích/tà. Có thể nhập sau khi phát xong để chấm lại.</p>
        </div>

        <div>
          <div class="mb-2 text-xs font-medium text-muted-foreground">Độ nghiêm ngặt</div>
          <div class="flex gap-1.5" role="group" aria-label="Độ nghiêm ngặt">
            <button v-for="l in levels" :key="l.value" type="button" class="flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors" :class="tolerance === l.value ? 'border-foreground/50 bg-muted text-foreground' : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'" :aria-pressed="tolerance === l.value" @click="tolerance = l.value">{{ l.label }}</button>
          </div>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">Cho phép lệch ±{{ Math.round(tolerance * 100) }}% so với chuẩn: tà = 3 tích, nghỉ giữa chữ = 3, giữa từ = 7.</p>
        </div>

        <NuxtLink to="/audio" class="flex items-center gap-3 rounded-lg border bg-muted/40 p-3 text-sm no-underline transition hover:bg-muted">
          <FileAudio class="size-5 shrink-0 text-muted-foreground" />
          <span class="min-w-0 flex-1 leading-5"><b class="block text-foreground">Chấm tệp âm thanh</b><span class="text-xs text-muted-foreground">Tải mp3/wav để đọc nội dung và nghe lại đoạn lỗi</span></span>
        </NuxtLink>
      </aside>
    </section>
  </div>
</template>
