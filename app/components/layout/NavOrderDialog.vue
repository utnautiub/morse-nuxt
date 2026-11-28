<script setup lang="ts">
import { ArrowDown, ArrowUp, ClipboardCheck, GripVertical, History, LayoutDashboard, Radar, RotateCcw, Trophy, Users } from '@lucide/vue'
import type { Component } from 'vue'
import { BOTTOM_COUNT, LEARNER_MAIN } from '~/config/navigation'
import type { NavKind } from '~/composables/useNavOrder'

/**
 * Sắp xếp thanh điều hướng: kéo thả (chuột và cảm ứng) hoặc dùng nút lên / xuống.
 * Mục trên cùng luôn hiện; thiếu chỗ thì mục cuối chuyển vào menu "Thêm". Điện thoại: 5 mục đầu nằm ở thanh dưới.
 */
const auth = useAuth()
const nav = useNavOrder()
const { push } = useToast()
const kind = computed<NavKind>(() => auth.loggedIn.value && auth.isManager.value ? 'manager' : 'learner')

const MANAGER_META: Record<string, { label: string; icon: Component }> = {
  overview: { label: 'Tổng quan', icon: LayoutDashboard }, monitor: { label: 'Theo dõi', icon: Radar }, exams: { label: 'Kiểm tra', icon: ClipboardCheck },
  accounts: { label: 'Tài khoản & đơn vị', icon: Users }, rank: { label: 'Xếp hạng', icon: Trophy }, audit: { label: 'Nhật ký', icon: History },
}
const meta = (id: string) => kind.value === 'manager' ? MANAGER_META[id] : LEARNER_MAIN.find(i => i.id === id)

const open = computed({ get: () => navOrderOpen.value, set: (v: boolean) => { navOrderOpen.value = v } })
const list = ref<string[]>([])
watch(navOrderOpen, (v) => { if (v) list.value = nav.order(kind.value) }, { immediate: true })

function move(from: number, to: number) {
  if (to < 0 || to >= list.value.length || from === to) return
  const next = [...list.value]
  const [x] = next.splice(from, 1)
  next.splice(to, 0, x!)
  list.value = next
}

// ---- kéo thả bằng Pointer Events (chạy được cả chuột lẫn ngón tay)
const rows = ref<HTMLElement[]>([])
const dragging = ref<string | null>(null)
let pointer: number | null = null
function onGrip(e: PointerEvent, id: string) {
  pointer = e.pointerId
  dragging.value = id
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  e.preventDefault()
}
function onMove(e: PointerEvent) {
  if (pointer !== e.pointerId || !dragging.value) return
  const from = list.value.indexOf(dragging.value)
  // vị trí mới = số hàng có tâm nằm trên con trỏ
  let to = 0
  for (const el of rows.value) { const r = el.getBoundingClientRect(); if (e.clientY > r.top + r.height / 2) to++ }
  to = Math.min(list.value.length - 1, Math.max(0, to > from ? to - 1 : to))
  move(from, to)
}
function onUp(e: PointerEvent) { if (pointer === e.pointerId) { pointer = null; dragging.value = null } }

function save() {
  nav.save(kind.value, list.value)
  navOrderOpen.value = false
  push('Đã lưu thứ tự thanh điều hướng.', 'ok')
}
function reset() { nav.reset(kind.value); list.value = nav.order(kind.value); push('Đã khôi phục thứ tự mặc định.', 'info') }
</script>

<template>
  <Dialog v-model:open="open" title="Sắp xếp thanh điều hướng" description="Kéo biểu tượng ⋮⋮ (hoặc bấm mũi tên) để đưa mục hay dùng lên đầu. Thiếu chỗ thì các mục cuối tự vào menu “Thêm”.">
    <ol class="m-0 flex list-none flex-col gap-1.5 p-0" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
      <li v-for="(id, i) in list" :key="id" ref="rows"
        class="flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5 transition-shadow"
        :class="dragging === id ? 'z-10 border-primary/50 shadow-lg ring-2 ring-primary/20' : ''">
        <button type="button" class="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
          :aria-label="`Kéo để đổi vị trí ${meta(id)?.label}`" @pointerdown="onGrip($event, id)"><GripVertical class="size-4" /></button>
        <span class="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><component :is="meta(id)?.icon" class="size-4" /></span>
        <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ meta(id)?.label }}</span>
        <span v-if="kind === 'learner' && i < BOTTOM_COUNT" class="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline" title="Hiện ở thanh dưới trên điện thoại">thanh dưới</span>
        <Button size="icon-sm" variant="ghost" :disabled="i === 0" :aria-label="`Đưa ${meta(id)?.label} lên`" @click="move(i, i - 1)"><ArrowUp /></Button>
        <Button size="icon-sm" variant="ghost" :disabled="i === list.length - 1" :aria-label="`Đưa ${meta(id)?.label} xuống`" @click="move(i, i + 1)"><ArrowDown /></Button>
      </li>
    </ol>
    <p v-if="kind === 'learner'" class="mb-0 mt-3 text-xs text-muted-foreground">Trên điện thoại, {{ BOTTOM_COUNT }} mục đầu nằm ở thanh dưới màn hình.</p>
    <template #footer>
      <Button variant="ghost" class="mr-auto" :disabled="!nav.isCustom(kind)" @click="reset"><RotateCcw />Mặc định</Button>
      <Button variant="outline" @click="open = false">Hủy</Button>
      <Button @click="save">Lưu thứ tự</Button>
    </template>
  </Dialog>
</template>
