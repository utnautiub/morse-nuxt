<script setup lang="ts">
import type { MorseGuideKind } from '~/utils/morse/chat-scope'

withDefaults(defineProps<{ kind: MorseGuideKind }>(), { kind: 'posture' })

const guideLabel = (kind: MorseGuideKind) => kind === 'posture'
  ? 'Minh họa tư thế ngồi luyện Morse'
  : kind === 'manip'
    ? 'Minh họa cách cầm manip'
    : 'Minh họa nhịp thời gian Morse'
</script>

<template>
  <figure class="chat-guide mt-3 overflow-hidden rounded-xl border bg-muted/20 p-2.5 sm:p-3" :aria-label="guideLabel(kind)">
    <img
      v-if="kind === 'posture'"
      src="/images/morse/sitting-posture.svg"
      width="620"
      height="250"
      class="block h-auto w-full rounded-lg"
      alt="Ảnh minh họa tư thế ngồi luyện Morse đang cập nhật"
      loading="lazy"
      decoding="async"
    />
    <img
      v-else-if="kind === 'manip'"
      src="/images/morse/manip-technique.svg"
      width="620"
      height="250"
      class="block h-auto w-full rounded-lg"
      alt="Ảnh minh họa cách cầm manip Morse đang cập nhật"
      loading="lazy"
      decoding="async"
    />
    <svg v-else viewBox="0 0 620 280" class="block h-auto w-full" role="img" aria-labelledby="timing-title timing-desc">
      <title id="timing-title">Tỉ lệ thời gian chấm và gạch</title>
      <desc id="timing-desc">Một chấm dài một đơn vị, một gạch dài ba đơn vị, khoảng nghỉ ký tự và khoảng nghỉ giữa từ.</desc>
      <rect x="1" y="1" width="618" height="278" rx="14" fill="currentColor" opacity=".025" />
      <text x="28" y="38" fill="currentColor" font-size="15" font-weight="700">Độ dài tín hiệu</text>
      <rect x="35" y="57" width="26" height="10" rx="5" fill="#b91c2c" />
      <text x="78" y="66" fill="currentColor" font-size="14">Chấm = 1 đơn vị</text>
      <rect x="35" y="88" width="78" height="10" rx="5" fill="#b91c2c" />
      <text x="130" y="97" fill="currentColor" font-size="14">Gạch = 3 đơn vị</text>
      <path d="M30 130H590" stroke="currentColor" stroke-opacity=".15" stroke-width="1.5" />
      <text x="28" y="157" fill="currentColor" font-size="15" font-weight="700">Khoảng nghỉ · tỉ lệ tương đối</text>
      <g fill="#16a34a">
        <rect x="35" y="171" width="16" height="8" rx="4" />
        <rect x="35" y="203" width="48" height="8" rx="4" />
        <rect x="35" y="235" width="112" height="8" rx="4" />
      </g>
      <g fill="currentColor" font-size="13">
        <text x="65" y="179">1 đơn vị · giữa phần tử trong cùng ký tự</text>
        <text x="97" y="211">3 đơn vị · giữa hai ký tự</text>
        <text x="161" y="243">7 đơn vị · giữa hai từ</text>
      </g>
      <text x="310" y="268" text-anchor="middle" fill="currentColor" opacity=".68" font-size="12">Giữ nhịp đều; không rút ngắn khoảng nghỉ giữa các ký tự</text>
    </svg>
    <figcaption class="mt-2 text-[11px] leading-4 text-muted-foreground">{{ kind === 'timing' ? 'Tỉ lệ chuẩn theo thời gian Morse; tốc độ có thể thay đổi nhưng tỉ lệ chấm–gạch và khoảng nghỉ cần được giữ đúng.' : 'Ảnh được tách riêng trong public/images/morse để có thể thay thế mà không sửa component.' }}</figcaption>
  </figure>
</template>
