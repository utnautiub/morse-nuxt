import { defineStore } from 'pinia'
import type { PracticePlan, PracticePlanInput, PracticePlanStep } from '~/types/practice-plan'
import { listType, putData, removeData, subscribe } from '~/utils/db'

const planId = () => `practice-plan:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 9)}`
const stepId = () => `step-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

/** Bài luyện riêng được lưu offline trong IndexedDB; kế hoạch AI là chỉ đọc, kế hoạch do người dùng tạo có thể sửa. */
export const usePracticePlansStore = defineStore('practice-plans', () => {
  const version = ref(0)
  const off = subscribe((_src, ids) => {
    if (!ids.length || ids.some(id => id.startsWith('practice-plan:'))) version.value++
  })
  onScopeDispose(off)

  const all = computed<PracticePlan[]>(() => {
    void version.value
    return listType<PracticePlan>('practice-plan')
      .map(record => ({ ...record.data, id: record.id }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  })
  const userPlans = computed(() => all.value.filter(plan => plan.source === 'user'))
  const aiPlans = computed(() => all.value.filter(plan => plan.source === 'ai'))

  function normalizeSteps(steps: PracticePlanStep[]): PracticePlanStep[] {
    return steps.slice(0, 8).map(step => ({
      id: step.id || stepId(),
      title: step.title.trim().slice(0, 72),
      minutes: Math.max(1, Math.min(30, Math.round(Number(step.minutes) || 1))),
      kind: step.kind,
      goal: step.goal.trim().slice(0, 240),
      focusCharacters: [...new Set(step.focusCharacters.map(c => c.toUpperCase()))].slice(0, 12),
      waterfall: !!step.waterfall,
    })).filter(step => step.title && step.goal)
  }

  function create(input: PracticePlanInput): string {
    const id = planId()
    const now = Date.now()
    const data: PracticePlan = {
      id,
      title: input.title.trim().slice(0, 80) || (input.source === 'ai' ? 'Kế hoạch AI' : 'Bài luyện mới'),
      description: input.description.trim().slice(0, 240),
      source: input.source,
      steps: normalizeSteps(input.steps),
      createdAt: now,
      updatedAt: now,
    }
    putData(id, 'practice-plan', data, now)
    return id
  }

  function update(id: string, input: Partial<Omit<PracticePlanInput, 'source'>>): boolean {
    const current = all.value.find(plan => plan.id === id)
    if (!current || current.source !== 'user') return false
    const now = Date.now()
    const next: PracticePlan = {
      ...current,
      ...input,
      source: 'user',
      title: (input.title ?? current.title).trim().slice(0, 80),
      description: (input.description ?? current.description).trim().slice(0, 240),
      steps: normalizeSteps(input.steps ?? current.steps),
      updatedAt: now,
    }
    putData(id, 'practice-plan', next, now)
    return true
  }

  function remove(id: string): boolean {
    const current = all.value.find(plan => plan.id === id)
    if (!current) return false
    removeData(id)
    return true
  }

  function saveAiPlan(title: string, description: string, steps: Omit<PracticePlanStep, 'id'>[]): string {
    return create({
      source: 'ai', title, description,
      steps: steps.map(step => ({ ...step, id: stepId() })),
    })
  }

  return { all, userPlans, aiPlans, create, update, remove, saveAiPlan }
})
