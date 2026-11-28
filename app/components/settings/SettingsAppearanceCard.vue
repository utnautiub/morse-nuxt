<script setup lang="ts">
import { ArrowUpDown, Check } from '@lucide/vue'

const theme = useAppTheme()
const palettes = [
  { id: 'light', label: 'Trắng', note: 'Sáng, trung tính', swatch: '#fafafa', ink: '#18181b' },
  { id: 'cream', label: 'Kem', note: 'Ấm mắt, dịu hơn', swatch: '#f8f4e9', ink: '#393026' },
  { id: 'signal', label: 'Sĩ quan Thông tin', note: 'Đỏ truyền thống · vàng tín hiệu', swatch: 'linear-gradient(110deg, #fff8e5 0 48%, #c51f32 48% 74%, #ffd72e 74% 100%)', ink: '#9f1729' },
  { id: 'dark', label: 'Tối', note: 'Dùng nơi thiếu sáng', swatch: '#101012', ink: '#f4f4f5' },
] as const
function onFontScale(event: Event) {
  theme.setFontScale((event.target as HTMLInputElement).valueAsNumber)
}
const openNavOrder = () => { navOrderOpen.value = true }
</script>

<template>
  <Card>
    <CardHeader><CardTitle>Giao diện</CardTitle><CardDescription>Tùy chỉnh màu nền và độ dễ đọc.</CardDescription></CardHeader>
    <CardContent class="flex flex-col gap-4">
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button v-for="item in palettes" :key="item.id" type="button" class="palette-choice flex-col items-start gap-2 p-2.5" :aria-pressed="theme.palette.value === item.id" @click="theme.setPalette(item.id)">
          <span class="palette-swatch" :style="{ background: item.swatch, boxShadow: `inset 0 0 0 1px ${item.ink}12` }"><span v-if="item.id !== 'signal'" class="block h-full w-1/3 border-r" :style="{ borderColor: item.ink + '20' }" /></span>
          <span class="text-xs font-medium">{{ item.label }}</span>
          <span class="text-[10px] leading-snug text-muted-foreground">{{ item.note }}</span>
          <Check v-if="theme.palette.value === item.id" class="size-3.5 text-muted-foreground" />
        </button>
      </div>

      <div class="border-t pt-4">
        <div class="mb-2 flex items-center justify-between gap-3"><label for="font-scale" class="text-sm font-medium">Cỡ chữ</label><span class="font-mono text-xs text-muted-foreground">{{ Math.round(theme.fontScale.value * 100) }}%</span></div>
        <input id="font-scale" type="range" min="0.9" max="1.2" step="0.05" :value="theme.fontScale.value" class="range" :style="{ '--pct': `${((theme.fontScale.value - 0.9) / 0.3) * 100}%` }" aria-label="Điều chỉnh cỡ chữ" @input="onFontScale" />
        <div class="flex justify-between text-[10px] text-muted-foreground"><span>Nhỏ</span><span>Mặc định</span><span>Lớn</span></div>
        <p class="mt-3 rounded-md border bg-background p-3 text-muted-foreground" :style="{ fontSize: `${theme.fontScale.value}em` }">Morse rõ ràng hơn khi bạn đọc ở cỡ chữ phù hợp.</p>
      </div>
      <Field label="Thanh điều hướng" hint="Đưa mục hay dùng lên đầu. Trên điện thoại, 5 mục đầu nằm ở thanh dưới màn hình.">
        <div><Button variant="outline" size="sm" @click="openNavOrder"><ArrowUpDown />Sắp xếp thanh điều hướng</Button></div>
      </Field>
    </CardContent>
  </Card>
</template>
