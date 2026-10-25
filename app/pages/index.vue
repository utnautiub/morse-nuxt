<script setup lang="ts">
import { ArrowDown, ArrowRight, ArrowUpRight, AudioLines, ChartLine, Gauge, RadioTower, Sparkles, Timer } from '@lucide/vue'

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
          <NuxtLink to="/reflex" class="story-button story-button-primary">Thử trò chơi phản xạ <ArrowRight class="size-4" /></NuxtLink>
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
          <div class="sample-character"><div class="sample-letter">A</div><MorsePattern ch="A" class="sample-glyph" big /></div>
          <div class="sample-character"><div class="sample-letter">B</div><MorsePattern ch="B" class="sample-glyph" big /></div>
          <div class="sample-character"><div class="sample-letter">C</div><MorsePattern ch="C" class="sample-glyph" big /></div>
          <div class="sample-character"><div class="sample-letter">D</div><MorsePattern ch="D" class="sample-glyph" big /></div>
          <div class="sample-board-foot"><span><i class="status-dot" /> 26 CHỮ CÁI</span><span>NGHE · NHẬN DIỆN · GHI NHỚ</span></div>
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
          <div class="reflex-preview-main"><span class="eyebrow">NHẬN DIỆN KÝ TỰ</span><div class="reflex-question">?</div><div class="reflex-preview-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div><p>Nghe hết tín hiệu, sau đó chọn phím tương ứng.</p></div>
          <div class="reflex-preview-metrics"><div><span class="eyebrow">TỐC ĐỘ</span><b>15 <small>chữ/phút</small></b></div><div><span class="eyebrow">PHẢN XẠ</span><b>01 <small>CHỮ / LƯỢT</small></b></div><div><span class="eyebrow">ĐÁP ÁN</span><b>ẨN</b></div></div>
          <div class="reflex-preview-keys"><span>Q</span><span>W</span><span>E</span><span>R</span><span>T</span><span>Y</span><span>U</span><span>I</span><span>O</span><span>P</span></div>
          <span class="reflex-preview-note">ĐÃ BẬT BÀN PHÍM</span>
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
          <div class="progress-preview-head"><div><span class="eyebrow">NHẬT KÝ LUYỆN TẬP / MINH HỌA</span><h3>Tóm tắt cá nhân</h3></div><span class="progress-preview-badge">TRÊN MÁY</span></div>
          <div class="progress-metric-grid"><div><span class="eyebrow">ĐỘ CHÍNH XÁC</span><b>—<small>%</small></b><p>Sau mỗi buổi luyện</p></div><div><span class="eyebrow">THỜI GIAN</span><b>—<small>phút</small></b><p>Thời gian tập trung</p></div></div>
          <div class="progress-chart-title"><span>Độ chính xác theo buổi</span><span class="font-mono">7 BUỔI GẦN NHẤT</span></div>
          <div class="progress-chart" aria-label="Minh họa biểu đồ tiến bộ"><span v-for="(h, i) in [26, 38, 32, 54, 48, 69, 84]" :key="i" :style="{ height: `${h}%`, '--chart-i': i }" /></div>
          <div class="progress-chart-labels"><span>Buổi 01</span><span>Buổi 07</span></div>
          <div class="progress-preview-foot"><span><i class="status-dot" /> MINH HỌA GIAO DIỆN</span><span>Dữ liệu thật hiện sau buổi luyện đầu tiên</span></div>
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
