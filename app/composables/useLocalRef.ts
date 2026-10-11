/** Như `ref` nhưng lưu vào localStorage của thiết bị (không đồng bộ). Dùng cho tuỳ chọn riêng của máy. */
export function useLocalRef<T>(key: string, init: T) {
  const read = (): T => { try { const v = localStorage.getItem('morse:' + key); return v == null ? init : JSON.parse(v) as T } catch { return init } }
  const state = ref(read()) as Ref<T>
  watch(state, (v) => { try { localStorage.setItem('morse:' + key, JSON.stringify(v)) } catch { /* bỏ qua */ } }, { deep: true })
  return state
}
