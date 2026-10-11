import type { Ref } from 'vue'
import { getData, putData, subscribe } from '~/utils/db'

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)) as T)

/**
 * Như `ref`, nhưng lưu vào kho offline (IndexedDB) và được đồng bộ khi có mạng.
 * Sửa `.value` (kể cả sâu bên trong) → tự ghi; bản ghi đến từ máy chủ → tự cập nhật.
 */
export function useSyncedRecord<T>(id: string, type: string, init: T): Ref<T> {
  const state = ref(clone(getData<T>(id, init))) as Ref<T>
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

  const off = subscribe((src, ids) => {
    if (src === 'clean' || !ids.includes(id)) return
    const nv = getData<T>(id, init)
    if (!same(nv, state.value)) state.value = clone(nv)
  })
  onScopeDispose(off)

  watch(state, (v) => {
    if (same(v, getData<T>(id, init))) return        // không ghi lại nếu không đổi (tránh vòng lặp với bản ghi từ máy chủ)
    putData(id, type, clone(v))
  }, { deep: true })

  return state
}
