<script setup lang="ts">
import { ArrowDown, ArrowRight, ArrowUpRight, AudioLines, ChartLine, FileAudio, Gauge, Keyboard, RadioTower, Sparkles, Timer, Volume2, CheckCircle2, XCircle } from '@lucide/vue'
import { buildTimeline, patternOf } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import type { Timeline } from '~/types'

useHead({
  title: 'Morse — Nghe tín hiệu. Phản xạ nhanh.',
  meta: [
    { name: 'description', content: 'Không gian tự học Morse cá nhân: học ký hiệu, chơi phản xạ bằng âm thanh, luyện theo tốc độ và theo dõi tiến bộ.' },
  ],
})

const storySections = [
  { id: 'story-start', label: 'Giới thiệu', number: '00' },
  { id: 'story-learn', label: 'Học ký hiệu', number: '01' },
  { id: 'story-reflex', label: 'Phản xạ Morse', number: '02' },
  { id: 'story-training', label: 'Luyện tập', number: '03' },
  { id: 'story-progress', label: 'Tiến bộ cá nhân', number: '04' },
]

const settings = useSettingsStore()
const sessions = useSessionsStore()
const introPlayer = useMorsePlayer()
const activePlayback = shallowRef<{ kind: 'sample' | 'demo'; character: string; timeline: Timeline } | null>(null)
const sampleCharacters = ['A', 'B', 'C', 'D']
const activeMarkIndex = computed(() => {
  const playback = activePlayback.value
  if (!playback || !introPlayer.playing.value) return -1
  const elapsed = introPlayer.elapsed.value
  return playback.timeline.events.findIndex((event) => elapsed >= event.s && elapsed < event.s + event.d)
})
const sampleActiveIndex = (character: string) => activePlayback.value?.kind === 'sample' && activePlayback.value.character === character ? activeMarkIndex.value : -1
const sampleIsPlaying = (character: string) => activePlayback.value?.kind === 'sample' && activePlayback.value.character === character && introPlayer.playing.value
const demoTarget = ref('')
const demoChoices = ref<string[]>(['A', 'B', 'C', 'D'])
const demoState = ref<'idle' | 'playing' | 'waiting' | 'correct' | 'incorrect'>('idle')
const demoSelected = ref('')
const demoAttempts = ref(0)
const demoCorrect = ref(0)
const introTiming = () => toTimingOpts(settings.s, { abbrev: false, charSpace: 1, wordSpace: 1 })

async function playSampleCharacter(character: string) {
  if (!patternOf(character)) return
  demoState.value = 'idle'
  demoTarget.value = ''
  demoSelected.value = ''
  const timeline = buildTimeline(character, introTiming())
  activePlayback.value = { kind: 'sample', character, timeline }
  try {
    await introPlayer.play(timeline, toPlayOpts(settings.s))
  } catch {
    activePlayback.value = null
  }
}

function shuffledChoices(target: string) {
  const choices = [...sampleCharacters]
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[choices[i], choices[j]] = [choices[j]!, choices[i]!]
  }
  if (!choices.includes(target)) choices[0] = target
  return choices
}

async function playDemoTarget() {
  if (!demoTarget.value) return
  const target = demoTarget.value
  demoSelected.value = ''
  demoState.value = 'playing'
  const timeline = buildTimeline(target, introTiming())
  activePlayback.value = { kind: 'demo', character: target, timeline }
  try {
    await introPlayer.play(timeline, toPlayOpts(settings.s), () => {
      if (demoTarget.value === target) demoState.value = 'waiting'
    })
  } catch {
    demoState.value = 'idle'
  }
}

function startDemoRound() {
  const previous = demoTarget.value
  const available = sampleCharacters.filter((character) => character !== previous)
  demoTarget.value = available[Math.floor(Math.random() * available.length)] || sampleCharacters[0]!
  demoChoices.value = shuffledChoices(demoTarget.value)
  void playDemoTarget()
}

function answerDemo(character: string) {
  if (demoState.value !== 'waiting') return
  demoSelected.value = character
  demoAttempts.value++
  if (character === demoTarget.value) {
    demoCorrect.value++
    demoState.value = 'correct'
  } else {
    demoState.value = 'incorrect'
  }
}

const fallbackChartValues = [26, 38, 32, 54, 48, 69, 84]
const realSessions = computed(() => sessions.all.filter((session) => session.n > 0))
const hasRealProgress = computed(() => realSessions.value.length > 0)
const previewChartValues = computed(() => hasRealProgress.value
  ? realSessions.value.slice(0, 7).reverse().map((session) => Math.max(1, Math.min(100, Math.round(session.acc * 100))))
  : fallbackChartValues)
const progressTotals = computed(() => {
  const n = realSessions.value.reduce((sum, session) => sum + session.n, 0)
  const correct = realSessions.value.reduce((sum, session) => sum + session.acc * session.n, 0)
  return { n, accuracy: n ? Math.round(correct / n * 100) : 0, minutes: Math.round(realSessions.value.reduce((sum, session) => sum + (session.sec || 0), 0) / 60) }
})

const activeSection = ref(0)
const storyRoot = ref<HTMLElement | null>(null)
let storyObserver: { observe: (target: Element) => void; disconnect: () => void } | undefined

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

onMounted(() => {
  const root = storyRoot.value
  if (!root) return
  const blocks = Array.from(root.querySelectorAll<HTMLElement>('[data-story-section]'))
  const reveals = Array.from(root.querySelectorAll<HTMLElement>('[data-story-reveal]'))
  root.classList.add('story-ready')
  storyObserver = new window.IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const element = entry.target as HTMLElement
      if (element.hasAttribute('data-story-reveal')) element.classList.add('is-visible')
      if (element.hasAttribute('data-story-section')) activeSection.value = Number(element.dataset.storyIndex || 0)
    }
  }, { threshold: 0.22, rootMargin: '-12% 0px -12% 0px' })
  blocks.forEach((el) => storyObserver?.observe(el))
  reveals.forEach((el) => storyObserver?.observe(el))
})
onBeforeUnmount(() => storyObserver?.disconnect())
</script>

<template>
  <div ref="storyRoot" class="story-page">
    <nav class="story-index" aria-label="Mục giới thiệu">
      <button v-for="(item, i) in storySections" :key="item.id" type="button" :aria-label="`${item.number} · ${item.label}`" :aria-current="activeSection === i ? 'step' : undefined" :class="{ 'is-active': activeSection === i }" @click="jumpTo(item.id)">
        <span class="story-index-number">{{ item.number }}</span><span class="story-index-label">{{ item.label }}</span><i />
      </button>
    </nav>

    <section id="story-start" data-guide="home-hero" data-story-section data-story-index="0" class="story-screen story-hero">
      <div class="story-hero-copy" data-story-reveal>
        <div class="eyebrow"><span class="status-dot" /> KHÔNG GIAN TỰ HỌC MORSE</div>
        <h1>Nghe tín hiệu.<br><span>Phản xạ nhanh.</span></h1>
        <p class="story-lead">Một nhịp chấm. Một nhịp gạch. Từng lần luyện nhỏ giúp bạn nhận ra Morse tự nhiên hơn — tập trung vào chính mình, theo tốc độ của riêng bạn.</p>
        <div class="story-actions">
          <button type="button" class="story-button story-button-primary" @click="jumpTo('story-reflex')">Chơi thử Morse <ArrowRight class="size-4" /></button>
          <button type="button" class="story-button story-button-quiet" @click="jumpTo('story-learn')">Khám phá chức năng <ArrowDown class="size-4" /></button>
        </div>
        <div class="story-traits"><span><i /> Tập trung cá nhân</span><span><i /> Lưu tiến bộ trên thiết bị</span><span><i /> Ưu tiên ngoại tuyến</span></div>
      </div>

      <div class="story-hero-visual" data-story-reveal style="--reveal-delay: 140ms">
        <div class="signal-window">
          <div class="signal-window-top"><span class="signal-window-mark"><RadioTower class="size-4" /></span><span>MORSE / PHÒNG TÍN HIỆU</span><span class="signal-live"><i /> SẴN SÀNG</span></div>
          <div class="signal-window-center">
            <span class="eyebrow">TÍN HIỆU ĐANG ĐẾN</span>
            <div class="signal-word" aria-label="Mã Morse trang trí"><span class="signal-dot" /><span class="signal-dash" /><span class="signal-dot" /><span class="signal-dash long" /><span class="signal-dot" /></div>
            <div class="signal-audio-line"><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
            <div class="signal-center-caption"><span>ĐANG CHỜ TÍN HIỆU</span><span class="font-mono">01 — 05</span></div>
          </div>
          <div class="signal-window-bottom"><span>CHẤM <b>·</b> GẠCH <b>—</b></span><span class="font-mono">600 Hz</span></div>
        </div>
        <div class="hero-float hero-float-a"><MorsePattern ch="A" compact label="Mã Morse minh họa" class="hero-float-mark" /><span><b>Nghe trước</b><small>Không lộ đáp án</small></span></div>
        <div class="hero-float hero-float-b"><span class="hero-float-check">✓</span><span><b>Luyện từng lượt</b><small>Tiến bộ theo thời gian</small></span></div>
        <div class="story-hero-index"><span>01 / 05</span><span>CUỘN ĐỂ KHÁM PHÁ <ArrowDown class="inline size-3" /></span></div>
      </div>
    </section>

    <section id="story-learn" data-guide="home-learn" data-story-section data-story-index="1" class="story-screen story-section">
      <div class="story-section-meta" data-story-reveal><span class="eyebrow">01 / HỌC TÍN HIỆU</span><span class="story-section-count">HỌC KÝ HIỆU</span></div>
      <div class="story-feature-grid">
        <div class="story-feature-copy" data-story-reveal>
          <div class="story-feature-icon"><AudioLines class="size-5" /></div>
          <h2>Hiểu tín hiệu.<br><span>Không học vẹt.</span></h2>
          <p>Bắt đầu từ từng chữ cái, nghe nhịp Morse và nhìn cách chấm gạch được tạo thành. Luyện riêng ký tự dễ nhầm để nền tảng ngày càng chắc.</p>
          <ul class="story-check-list"><li><span>✓</span> Bảng mã theo nhóm, dễ tra cứu</li><li><span>✓</span> Nghe mẫu và xem hình dạng tín hiệu</li><li><span>✓</span> Ôn lại những ký tự còn yếu</li></ul>
          <NuxtLink to="/code" class="story-text-link">Khám phá bảng mã <ArrowUpRight class="size-4" /></NuxtLink>
        </div>
        <div class="morse-sample-board" data-story-reveal style="--reveal-delay: 130ms">
          <div class="sample-board-head"><span class="eyebrow">NHẬN DIỆN KÝ TỰ</span><span class="font-mono text-xs text-muted-foreground">A — D</span></div>
          <button v-for="character in sampleCharacters" :key="character" type="button" class="sample-character" :class="{ 'is-auditioning': sampleIsPlaying(character) }" :aria-label="`Phát âm hiệu Morse của chữ ${character}`" :aria-pressed="sampleIsPlaying(character)" @click="playSampleCharacter(character)">
            <span class="sample-letter">{{ character }}</span>
            <MorsePattern :ch="character" :active-index="sampleActiveIndex(character)" class="sample-glyph" big />
            <span class="sample-play-hint"><Volume2 v-if="sampleIsPlaying(character)" class="size-4" /><span v-else>NGHE</span></span>
          </button>
          <div class="sample-board-foot"><span><i class="status-dot" /> 26 CHỮ CÁI</span><span>{{ introPlayer.playing.value && activePlayback?.kind === 'sample' ? `ĐANG PHÁT ${activePlayback.character}` : 'CHỌN A · B · C · D ĐỂ NGHE' }}</span></div>
        </div>
      </div>
    </section>

    <section id="story-reflex" data-guide="home-reflex" data-story-section data-story-index="2" class="story-screen story-section story-section-focus">
      <div class="story-section-meta" data-story-reveal><span class="eyebrow">02 / LUYỆN PHẢN XẠ</span><span class="story-section-count">TRÒ CHƠI PHẢN XẠ</span></div>
      <div class="story-feature-grid story-feature-reverse">
        <div class="story-feature-copy" data-story-reveal>
          <div class="story-feature-icon story-feature-icon-accent"><Sparkles class="size-5" /></div>
          <h2>Nghe một chữ.<br><span>Nhấn ngay.</span></h2>
          <p>Tín hiệu phát ra mà không hiện đáp án. Bạn nghe, nhận diện rồi nhấn phím chữ cái tương ứng trên bàn phím — phản xạ được rèn qua từng lượt.</p>
          <div class="reflex-mode-pair"><div><span class="eyebrow">CHẾ ĐỘ 01</span><b>Tốc độ cố định</b><p>Giữ nguyên mức đã chọn để làm quen nhịp.</p></div><div><span class="eyebrow">CHẾ ĐỘ 02</span><b>Tốc độ thích ứng</b><p>Tăng khi trả lời nhanh và đúng; chậm lại khi cần.</p></div></div>
          <NuxtLink to="/reflex" class="story-button story-button-primary">Vào trò chơi <ArrowRight class="size-4" /></NuxtLink>
        </div>
        <div class="reflex-preview" data-story-reveal style="--reveal-delay: 130ms">
          <div class="reflex-preview-head"><span class="eyebrow">PHẢN XẠ / XEM TRƯỚC</span><span class="signal-live"><i /> SẴN SÀNG</span></div>
          <div class="reflex-preview-main"><span class="eyebrow">NHẬN DIỆN KÝ TỰ</span><div class="reflex-question">?</div><div class="reflex-preview-bars" :class="{ 'is-playing': activePlayback?.kind === 'demo' && introPlayer.playing.value }"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div><p>Nghe hết tín hiệu, sau đó chọn phím tương ứng.</p></div>
          <div class="reflex-preview-metrics"><div><span class="eyebrow">TỐC ĐỘ</span><b>15 <small>chữ/phút</small></b></div><div><span class="eyebrow">PHẢN XẠ</span><b>01 <small>CHỮ / LƯỢT</small></b></div><div><span class="eyebrow">ĐÁP ÁN</span><b>ẨN</b></div></div>
          <div class="reflex-demo-controls">
            <div class="reflex-demo-actions">
              <button type="button" class="story-button story-button-primary" :disabled="demoState === 'playing'" @click="demoTarget ? playDemoTarget() : startDemoRound()"><Volume2 class="size-4" />{{ demoState === 'idle' ? 'Phát tín hiệu' : demoState === 'playing' ? 'Đang phát…' : 'Nghe lại' }}</button>
              <button type="button" class="story-button story-button-quiet" :disabled="demoState === 'playing'" @click="startDemoRound">Lượt mới</button>
              <span class="reflex-demo-score">{{ demoCorrect }}/{{ demoAttempts }} đúng</span>
            </div>
            <div class="reflex-preview-keys" role="group" aria-label="Chọn chữ cái bạn vừa nghe">
              <button v-for="character in demoChoices" :key="character" type="button" :disabled="demoState !== 'waiting'" :class="{ 'is-correct': (demoState === 'correct' && character === demoTarget), 'is-wrong': (demoState === 'incorrect' && character === demoSelected), 'is-answer': (demoState === 'incorrect' && character === demoTarget) }" :aria-label="`Chọn đáp án ${character}`" @click="answerDemo(character)">{{ character }}</button>
            </div>
            <p class="reflex-demo-feedback" role="status" aria-live="polite">
              <template v-if="demoState === 'idle'">Bấm “Phát tín hiệu”, nghe rồi chọn A–D. Kết quả chơi thử không ghi vào hồ sơ.</template>
              <template v-else-if="demoState === 'playing'">Đang phát mã Morse — hãy lắng nghe hết tín hiệu.</template>
              <template v-else-if="demoState === 'waiting'">Bạn nghe được chữ nào? Hãy chọn một đáp án.</template>
              <template v-else-if="demoState === 'correct'"><CheckCircle2 class="mr-1 inline size-4 align-[-3px]" />Chính xác: {{ demoTarget }}.</template>
              <template v-else><XCircle class="mr-1 inline size-4 align-[-3px]" />Chưa đúng. Đáp án là {{ demoTarget }}.</template>
            </p>
            <div v-if="demoState === 'incorrect'" class="reflex-demo-answer"><b>{{ demoTarget }}</b><MorsePattern :ch="demoTarget" big /><span class="text-xs text-muted-foreground">{{ patternOf(demoTarget) }}</span></div>
          </div>
          <span class="reflex-preview-note">CHƠI THỬ · KẾT QUẢ KHÔNG LƯU VÀO TIẾN ĐỘ</span>
        </div>
      </div>
    </section>

    <section id="story-training" data-guide="home-training" data-story-section data-story-index="3" class="story-screen story-section">
      <div class="story-section-meta" data-story-reveal><span class="eyebrow">03 / NHỊP ĐỘ CỦA BẠN</span><span class="story-section-count">LUYỆN TẬP CÁ NHÂN</span></div>
      <div class="story-training-intro" data-story-reveal><h2>Một lộ trình.<br><span>Nhiều cách tiến bộ.</span></h2><p>Không có lịch học chung áp cho tất cả. Chọn cách luyện hợp với bạn hôm nay, chuyển sang phương pháp khác khi đã sẵn sàng.</p></div>
      <div class="story-method-grid">
        <NuxtLink to="/train/speed" class="story-method" data-story-reveal><span class="story-method-number">01</span><span class="story-method-icon"><Gauge class="size-5" /></span><b>Luyện theo tốc độ</b><p>Điều chỉnh chữ/phút từ mức dễ đến nhanh, rõ ràng và chủ động.</p><span class="story-method-link">Chọn tốc độ <ArrowUpRight class="size-4" /></span></NuxtLink>
        <NuxtLink to="/train/farnsworth" class="story-method" data-story-reveal style="--reveal-delay: 80ms"><span class="story-method-number">02</span><span class="story-method-icon"><Timer class="size-5" /></span><b>Farnsworth</b><p>Nghe ký tự ở nhịp chuẩn, dùng khoảng nghỉ để xây nền cho người mới.</p><span class="story-method-link">Luyện với khoảng nghỉ <ArrowUpRight class="size-4" /></span></NuxtLink>
        <NuxtLink to="/train/koch" class="story-method" data-story-reveal style="--reveal-delay: 160ms"><span class="story-method-number">03</span><span class="story-method-icon"><AudioLines class="size-5" /></span><b>Koch</b><p>Thêm ký tự từng bước khi độ chính xác đã đạt mục tiêu.</p><span class="story-method-link">Học theo cấp độ <ArrowUpRight class="size-4" /></span></NuxtLink>
        <NuxtLink to="/train/adaptive" class="story-method" data-story-reveal style="--reveal-delay: 240ms"><span class="story-method-number">04</span><span class="story-method-icon"><Sparkles class="size-5" /></span><b>Luyện thông minh</b><p>Ưu tiên các ký tự bạn thường nhầm để thời gian luyện có ích hơn.</p><span class="story-method-link">Tập trung điểm yếu <ArrowUpRight class="size-4" /></span></NuxtLink>
      </div>
      <div class="story-method-grid story-method-grid-pair">
        <NuxtLink to="/send" class="story-method" data-story-reveal><span class="story-method-number">05</span><span class="story-method-icon"><Keyboard class="size-5" /></span><b>Luyện phát bằng phím Space</b><p>Tự phát tín hiệu bằng bàn phím, xem dạng sóng lên xuống theo thời gian thực và nhận chấm điểm nhịp tích, tà, khoảng nghỉ.</p><span class="story-method-link">Thử phát tín hiệu <ArrowUpRight class="size-4" /></span></NuxtLink>
        <NuxtLink to="/audio" class="story-method" data-story-reveal style="--reveal-delay: 80ms"><span class="story-method-number">06</span><span class="story-method-icon"><FileAudio class="size-5" /></span><b>Chấm tệp âm thanh</b><p>Tải tệp mp3/wav để đọc nội dung, xem dạng sóng và nghe lại đúng đoạn bị dính, rời hoặc méo. Xử lý ngay trên thiết bị.</p><span class="story-method-link">Tải tệp để chấm <ArrowUpRight class="size-4" /></span></NuxtLink>
      </div>
      <div class="story-note-line" data-story-reveal><span>GỢI Ý</span><p>Chỉ cần luyện vài phút đều đặn. Quan trọng là lắng nghe chủ động và quay lại với ký tự chưa chắc.</p></div>
    </section>

    <section id="story-progress" data-guide="home-progress" data-story-section data-story-index="4" class="story-screen story-section story-section-progress">
      <div class="story-section-meta" data-story-reveal><span class="eyebrow">04 / TIẾN BỘ CÁ NHÂN</span><span class="story-section-count">TIẾN BỘ CỦA TÔI</span></div>
      <div class="story-feature-grid">
        <div class="story-feature-copy" data-story-reveal>
          <div class="story-feature-icon"><ChartLine class="size-5" /></div>
          <h2>Đo tiến bộ.<br><span>Không đoán mò.</span></h2>
          <p>Mỗi buổi luyện trở thành dữ liệu cho chính bạn. Xem độ chính xác thay đổi ra sao, ký tự nào thường bị nhầm và thói quen luyện tập được duy trì thế nào.</p>
          <ul class="story-check-list"><li><span>✓</span> Lịch sử các buổi luyện</li><li><span>✓</span> Ký tự yếu và kiểu nhầm thường gặp</li><li><span>✓</span> Mục tiêu và chuỗi ngày luyện</li></ul>
          <NuxtLink to="/progress" class="story-text-link">Xem tiến bộ cá nhân <ArrowUpRight class="size-4" /></NuxtLink>
        </div>
        <div class="progress-preview" data-story-reveal style="--reveal-delay: 130ms">
          <div class="progress-preview-head"><div><span class="eyebrow">NHẬT KÝ LUYỆN TẬP / {{ hasRealProgress ? 'DỮ LIỆU HIỆN TẠI' : 'MINH HỌA' }}</span><h3>Tóm tắt cá nhân</h3></div><span class="progress-preview-badge">{{ hasRealProgress ? 'DỮ LIỆU THẬT' : 'DỮ LIỆU MẪU' }}</span></div>
          <div class="progress-metric-grid"><div><span class="eyebrow">ĐỘ CHÍNH XÁC</span><b>{{ hasRealProgress ? progressTotals.accuracy : 76 }}<small>%</small></b><p>{{ hasRealProgress ? `${progressTotals.n} lượt đã ghi nhận` : 'Số liệu mẫu để xem trước' }}</p></div><div><span class="eyebrow">THỜI GIAN</span><b>{{ hasRealProgress ? progressTotals.minutes : 18 }}<small>phút</small></b><p>{{ hasRealProgress ? 'Tổng thời gian đã lưu' : 'Số liệu minh họa' }}</p></div></div>
          <div class="progress-chart-title"><span>Độ chính xác theo buổi</span><span class="font-mono">{{ hasRealProgress ? `${previewChartValues.length} BUỔI GẦN NHẤT` : 'MINH HỌA 7 BUỔI' }}</span></div>
          <div class="progress-chart" :aria-label="hasRealProgress ? 'Biểu đồ độ chính xác từ lịch sử luyện tập hiện tại' : 'Biểu đồ tiến bộ minh họa, không được lưu vào hồ sơ'"><span v-for="(h, i) in previewChartValues" :key="`${i}-${h}`" :title="`Độ chính xác ${h}%`" :aria-label="`Độ chính xác ${h}%`" :style="{ height: `${h}%`, '--chart-i': i }" /></div>
          <div class="progress-chart-labels"><span>{{ hasRealProgress ? 'CŨ HƠN' : 'BUỔI 01' }}</span><span>{{ hasRealProgress ? 'MỚI NHẤT' : 'BUỔI 07' }}</span></div>
          <div class="progress-preview-foot"><span><i class="status-dot" /> {{ hasRealProgress ? 'DỮ LIỆU THẬT TỪ THIẾT BỊ' : 'DỮ LIỆU MẪU · KHÔNG GHI VÀO HỒ SƠ' }}</span><span>{{ hasRealProgress ? `${realSessions.length} buổi đã lưu · tự cập nhật theo tiến độ` : 'Biểu đồ minh họa sẽ tự thay bằng dữ liệu thật sau buổi luyện đầu tiên' }}</span></div>
        </div>
      </div>
    </section>

    <section id="story-finish" class="story-finish" data-story-reveal>
      <div class="story-finish-mark"><img src="/icons/morse-logo.png" alt="" width="32" height="32" /></div>
      <span class="eyebrow">BẮT ĐẦU TỪ MỘT TÍN HIỆU</span>
      <h2>Một tín hiệu mỗi lần.<br><span>Một bước tiến mỗi ngày.</span></h2>
      <p>Bắt đầu từ tốc độ phù hợp, rèn phản xạ, rồi để lịch sử cho bạn thấy mình đã đi xa đến đâu.</p>
      <div class="story-actions"><NuxtLink to="/reflex" class="story-button story-button-primary">Bắt đầu chơi <ArrowRight class="size-4" /></NuxtLink><NuxtLink to="/learn" class="story-button story-button-quiet">Học ký hiệu trước <ArrowUpRight class="size-4" /></NuxtLink></div>
      <div class="story-finish-footer"><span>MORSE / LUYỆN TẬP CÁ NHÂN</span><span>ĐƯỢC THIẾT KẾ THEO NHỊP ĐỘ CỦA BẠN</span></div>
    </section>
  </div>
</template>
