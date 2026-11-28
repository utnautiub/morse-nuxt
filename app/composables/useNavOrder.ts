import { BOTTOM_COUNT, LEARNER_MAIN } from '~/config/navigation'

export type NavKind = 'learner' | 'manager'
export const MANAGER_IDS = ['overview', 'monitor', 'exams', 'accounts', 'rank', 'audit']
export const DEFAULT_ORDER: Record<NavKind, string[]> = { learner: LEARNER_MAIN.map(i => i.id), manager: MANAGER_IDS }

/** Mở hộp thoại sắp xếp thanh điều hướng (dùng chung toàn ứng dụng). */
export const navOrderOpen = ref(false)

/**
 * Thứ tự các mục điều hướng do người dùng tự sắp xếp (kéo thả). Lưu như một tùy chọn cá nhân
 * (đồng bộ theo tài khoản người học). Mục mới thêm vào ứng dụng tự nối vào cuối.
 */
export function useNavOrder() {
  const rec = useSyncedRecord<Partial<Record<NavKind, string[]>>>('nav-order', 'pref', {})
  function order(kind: NavKind): string[] {
    const defaults = DEFAULT_ORDER[kind]
    const saved = (rec.value[kind] ?? []).filter(id => defaults.includes(id))
    return [...saved, ...defaults.filter(id => !saved.includes(id))]
  }
  function save(kind: NavKind, ids: string[]) { rec.value = { ...rec.value, [kind]: [...ids] } }
  function reset(kind: NavKind) { const next = { ...rec.value }; delete next[kind]; rec.value = next }
  const isCustom = (kind: NavKind) => !!rec.value[kind]?.length
  /** 5 mục đầu cho thanh dưới trên điện thoại. */
  const bottom = computed(() => order('learner').map(id => LEARNER_MAIN.find(i => i.id === id)!).filter(Boolean).slice(0, BOTTOM_COUNT))
  return { order, save, reset, isCustom, bottom }
}
