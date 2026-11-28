<script setup lang="ts">
import { ArrowRight, BookOpen, Check, ClipboardList, CopyPlus, Pencil, Plus, Trash2 } from '@lucide/vue'
import type { PracticePlan, PracticePlanKind, PracticePlanStep } from '~/types/practice-plan'
import { normalizeKochFocusCharacters } from '~/utils/morse'

useHead({ title: 'Bài luyện của tôi' })
const plansStore = usePracticePlansStore()
const systemDialog = useSystemDialog()
const { push } = useToast()

interface DraftStep extends Omit<PracticePlanStep, 'focusCharacters'> { focusText: string }
const formOpen = ref(false)
const editingId = ref<string | null>(null)
const draftTitle = ref('')
const draftDescription = ref('')
const draftSteps = ref<DraftStep[]>([])
const methodOptions = [
  { value: 'reflex', label: 'Trò chơi phản xạ' },
  { value: 'adaptive', label: 'Luyện thông minh' },
  { value: 'learn', label: 'Học ký hiệu' },
  { value: 'speed', label: 'Luyện theo tốc độ' },
  { value: 'farnsworth', label: 'Luyện Farnsworth' },
  { value: 'koch', label: 'Luyện Koch' },
]
const userPlans = computed(() => plansStore.userPlans)
const aiPlans = computed(() => plansStore.aiPlans)

function makeStep(): DraftStep {
  return { id: `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, title: 'Luyện nhóm ký tự', minutes: 3, kind: 'reflex', goal: 'Nghe chính xác trước, sau đó mới tăng tốc.', focusText: '', waterfall: false }
}
function createPlan() {
  editingId.value = null
  draftTitle.value = ''
  draftDescription.value = ''
  draftSteps.value = [makeStep()]
  formOpen.value = true
}
function editPlan(plan: PracticePlan) {
  if (plan.source !== 'user') return
  editingId.value = plan.id
  draftTitle.value = plan.title
  draftDescription.value = plan.description
  draftSteps.value = plan.steps.map(step => ({ ...step, focusText: step.focusCharacters.join(' ') }))
  formOpen.value = true
}
function addStep() {
  if (draftSteps.value.length >= 8) { push('Mỗi lộ trình có tối đa 8 bước.', 'warn'); return }
  draftSteps.value.push(makeStep())
}
function removeStep(index: number) {
  if (draftSteps.value.length <= 1) { push('Lộ trình cần có ít nhất một bước.', 'warn'); return }
  draftSteps.value.splice(index, 1)
}
function cleanSteps(): PracticePlanStep[] {
  return draftSteps.value.map((step, index) => ({
    id: step.id || `step-${index + 1}`,
    title: step.title.trim() || `Bước ${index + 1}`,
    minutes: Math.max(1, Math.min(30, Math.round(Number(step.minutes) || 1))),
    kind: step.kind as PracticePlanKind,
    goal: step.goal.trim() || 'Tập trung vào độ chính xác trước khi tăng tốc.',
    focusCharacters: normalizeKochFocusCharacters(step.focusText),
    waterfall: !!step.waterfall,
  }))
}
function savePlan() {
  if (!draftTitle.value.trim()) { push('Hãy đặt tên cho lộ trình.', 'warn'); return }
  const steps = cleanSteps()
  if (!steps.length) { push('Hãy thêm ít nhất một bước luyện.', 'warn'); return }
  if (editingId.value) {
    const ok = plansStore.update(editingId.value, { title: draftTitle.value, description: draftDescription.value, steps })
    if (!ok) { push('Chỉ có thể sửa lộ trình do bạn tạo.', 'warn'); return }
    push('Đã cập nhật lộ trình của bạn.', 'ok')
  } else {
    plansStore.create({ source: 'user', title: draftTitle.value, description: draftDescription.value, steps })
    push('Đã lưu lộ trình trên thiết bị.', 'ok')
  }
  formOpen.value = false
}
function routeFor(step: PracticePlanStep) {
  const chars = normalizeKochFocusCharacters(step.focusCharacters.join(''))
  const queryParts: string[] = []
  if (chars.length && step.kind !== 'learn') queryParts.push(`chars=${encodeURIComponent(chars.join(''))}`)
  if (step.waterfall && step.kind !== 'reflex' && step.kind !== 'learn') queryParts.push('waterfall=1')
  const query = queryParts.length ? `?${queryParts.join('&')}` : ''
  if (step.kind === 'reflex') return `/reflex${query}`
  if (step.kind === 'learn') return '/learn'
  return `/train/${step.kind}${query}`
}
function methodLabel(kind: PracticePlanKind) {
  return methodOptions.find(option => option.value === kind)?.label ?? 'Luyện Morse'
}
async function deletePlan(plan: PracticePlan) {
  const approved = await systemDialog.confirm({
    title: `Xóa “${plan.title}”?`,
    description: plan.source === 'ai' ? 'Kế hoạch AI sẽ bị xóa khỏi danh sách trên thiết bị. Bạn có thể tạo lại từ Huấn luyện viên AI.' : 'Lộ trình và các bước do bạn tạo sẽ bị xóa khỏi thiết bị.',
    confirmText: 'Xóa lộ trình', cancelText: 'Giữ lại', destructive: true,
  })
  if (!approved) return
  plansStore.remove(plan.id)
  push('Đã xóa lộ trình.', 'ok')
}
</script>

<template>
  <div class="flex flex-col gap-6" data-guide="page-root">
    <div data-guide="plans-intro"><LayoutPageHead title="Bài luyện của tôi" desc="Lưu các lộ trình tự thiết kế hoặc kế hoạch được Huấn luyện viên AI đề xuất. Dữ liệu được giữ trên thiết bị." /></div>

    <section class="rounded-xl border bg-card p-4 sm:p-5" data-guide="plans-user">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-start gap-3"><span class="grid size-10 shrink-0 place-items-center rounded-lg border bg-muted/40"><ClipboardList class="size-5" /></span><div><h2 class="font-semibold">Lộ trình do bạn tạo</h2><p class="mt-1 text-sm text-muted-foreground">Tự chọn phương pháp, ký tự, mục tiêu và thời lượng. Có thể sửa bất cứ lúc nào.</p></div></div>
        <Button @click="createPlan"><Plus class="size-4" />Tạo lộ trình</Button>
      </div>
      <div v-if="userPlans.length" class="mt-4 grid gap-3 lg:grid-cols-2">
        <article v-for="plan in userPlans" :key="plan.id" class="min-w-0 rounded-xl border p-4">
          <div class="flex items-start gap-3"><span class="rounded-md bg-muted px-2 py-1 text-[10px] font-semibold tracking-wide">BẠN TẠO</span><div class="ml-auto flex gap-1"><Button variant="ghost" size="icon" :aria-label="`Sửa ${plan.title}`" title="Sửa lộ trình" @click="editPlan(plan)"><Pencil class="size-4" /></Button><Button variant="ghost" size="icon" :aria-label="`Xóa ${plan.title}`" title="Xóa lộ trình" @click="deletePlan(plan)"><Trash2 class="size-4" /></Button></div></div>
          <h3 class="mt-3 text-base font-semibold">{{ plan.title }}</h3><p v-if="plan.description" class="mt-1 text-sm leading-5 text-muted-foreground">{{ plan.description }}</p>
          <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span>{{ plan.steps.length }} bước</span><span>·</span><span>{{ plan.steps.reduce((sum, step) => sum + step.minutes, 0) }} phút</span></div>
          <div class="mt-4 flex flex-col gap-2">
            <div v-for="(step, index) in plan.steps" :key="step.id" class="rounded-lg bg-muted/35 p-3">
              <div class="flex items-start gap-2"><span class="grid size-6 shrink-0 place-items-center rounded-full bg-background font-mono text-[11px]">{{ index + 1 }}</span><div class="min-w-0 flex-1"><div class="flex flex-wrap items-center justify-between gap-2"><b class="text-sm">{{ step.title }}</b><span class="font-mono text-[11px] text-muted-foreground">{{ step.minutes }} phút</span></div><p class="mt-1 text-xs leading-5 text-muted-foreground">{{ step.goal }}</p><div class="mt-2 flex flex-wrap gap-1.5"><Badge variant="outline">{{ methodLabel(step.kind) }}</Badge><Badge v-if="step.focusCharacters.length" variant="secondary">{{ step.focusCharacters.join(' · ') }}</Badge><Badge v-if="step.waterfall" variant="secondary">Thu nước chảy</Badge></div><NuxtLink :to="routeFor(step)" class="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary no-underline hover:underline">Bắt đầu bước này <ArrowRight class="size-4" /></NuxtLink></div></div>
            </div>
          </div>
        </article>
      </div>
      <div v-else class="mt-4 rounded-lg border border-dashed p-6 text-center"><CopyPlus class="mx-auto size-6 text-muted-foreground" /><p class="mt-2 text-sm font-medium">Chưa có lộ trình tự tạo</p><p class="mt-1 text-xs text-muted-foreground">Tạo một lộ trình nhiều bước, ví dụ luyện S/H, sau đó thử phản xạ không gợi ý.</p><Button variant="outline" class="mt-3" @click="createPlan">Tạo lộ trình đầu tiên</Button></div>
    </section>

    <section class="rounded-xl border bg-card p-4 sm:p-5" data-guide="plans-ai">
      <div class="flex items-start gap-3"><span class="grid size-10 shrink-0 place-items-center rounded-lg border bg-muted/40"><BookOpen class="size-5" /></span><div><h2 class="font-semibold">Kế hoạch từ Huấn luyện viên AI</h2><p class="mt-1 text-sm text-muted-foreground">Các kế hoạch đã lưu từ AI là bản chỉ đọc. Có thể bắt đầu từng bước hoặc xóa khỏi danh sách, nhưng không có nút sửa.</p></div></div>
      <div v-if="aiPlans.length" class="mt-4 flex flex-col gap-3">
        <article v-for="plan in aiPlans" :key="plan.id" class="rounded-xl border border-primary/20 bg-primary/[.025] p-4">
          <div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><Badge variant="secondary">AI ĐỀ XUẤT · CHỈ ĐỌC</Badge><h3 class="mt-2 text-base font-semibold">{{ plan.title }}</h3><p v-if="plan.description" class="mt-1 text-sm leading-5 text-muted-foreground">{{ plan.description }}</p></div><Button variant="ghost" size="icon" :aria-label="`Xóa ${plan.title}`" title="Xóa khỏi danh sách" @click="deletePlan(plan)"><Trash2 class="size-4" /></Button></div>
          <div class="mt-4 grid gap-2 md:grid-cols-2">
            <div v-for="(step, index) in plan.steps" :key="step.id" class="rounded-lg border bg-card p-3"><div class="flex items-center justify-between gap-2"><b class="text-sm">{{ index + 1 }}. {{ step.title }}</b><span class="font-mono text-xs text-muted-foreground">{{ step.minutes }} phút</span></div><p class="mt-1 text-xs leading-5 text-muted-foreground">{{ step.goal }}</p><div class="mt-2 flex flex-wrap gap-1.5"><Badge variant="outline">{{ methodLabel(step.kind) }}</Badge><Badge v-if="step.focusCharacters.length" variant="secondary">{{ step.focusCharacters.join(' · ') }}</Badge></div><NuxtLink :to="routeFor(step)" class="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary no-underline hover:underline">Bắt đầu <ArrowRight class="size-4" /></NuxtLink></div>
          </div>
        </article>
      </div>
      <div v-else class="mt-4 rounded-lg border border-dashed p-6 text-center"><p class="text-sm font-medium">Chưa lưu kế hoạch AI nào</p><p class="mt-1 text-xs text-muted-foreground">Mở Huấn luyện viên AI, chọn “Tối ưu kế hoạch bằng AI”, sau đó lưu kế hoạch vào đây.</p><NuxtLink to="/coach" class="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary no-underline hover:underline">Mở Huấn luyện viên AI <ArrowRight class="size-4" /></NuxtLink></div>
    </section>

    <Dialog v-model:open="formOpen" :title="editingId ? 'Sửa lộ trình của bạn' : 'Tạo lộ trình luyện tập'" description="Mỗi bước có thể dùng phương pháp và nhóm ký tự khác nhau. Tối đa 8 bước trong một lộ trình.">
      <div class="flex max-h-[58vh] flex-col gap-4 overflow-y-auto pr-1">
        <Field label="Tên lộ trình"><Input v-model="draftTitle" maxlength="80" placeholder="Ví dụ: Phân biệt S và H" /></Field>
        <Field label="Mô tả ngắn"><Textarea v-model="draftDescription" rows="2" placeholder="Mục tiêu bạn muốn đạt được…" /></Field>
        <div class="flex items-center justify-between gap-2 border-t pt-3"><b class="text-sm">Các bước luyện</b><Button variant="outline" size="sm" :disabled="draftSteps.length >= 8" @click="addStep"><Plus class="size-4" />Thêm bước</Button></div>
        <section v-for="(step, index) in draftSteps" :key="step.id" class="rounded-lg border p-3">
          <div class="mb-3 flex items-center justify-between gap-2"><b class="text-sm">Bước {{ index + 1 }}</b><Button variant="ghost" size="icon" aria-label="Xóa bước" :disabled="draftSteps.length <= 1" @click="removeStep(index)"><Trash2 class="size-4" /></Button></div>
          <div class="grid gap-3 sm:grid-cols-2">
            <Field label="Tên bước"><Input v-model="step.title" maxlength="72" placeholder="Tên bước luyện" /></Field>
            <Field label="Phương pháp"><Select v-model="step.kind" :options="methodOptions" aria-label="Phương pháp luyện" /></Field>
            <Field label="Thời lượng (phút)"><Input v-model.number="step.minutes" type="number" min="1" max="30" inputmode="numeric" /></Field>
            <Field label="Ký tự tập trung" hint="Để trống để dùng toàn bộ ký tự của phương pháp."><Input v-model="step.focusText" placeholder="Ví dụ: S H E T 1 2" /></Field>
          </div>
          <Field class="mt-3" label="Mục tiêu"><Textarea v-model="step.goal" rows="2" maxlength="240" placeholder="Bạn muốn luyện điều gì ở bước này?" /></Field>
          <SwitchRow v-if="step.kind !== 'reflex' && step.kind !== 'learn'" class="mt-3" label="Thu nước chảy (ghi lùi một ký tự)" hint="Chỉ áp dụng cho bài luyện nghe, không áp dụng trò chơi phản xạ." :model-value="step.waterfall || false" @update:model-value="step.waterfall = $event" />
        </section>
      </div>
      <template #footer><Button variant="outline" @click="formOpen = false">Hủy</Button><Button @click="savePlan"><Check class="size-4" />Lưu lộ trình</Button></template>
    </Dialog>
  </div>
</template>
