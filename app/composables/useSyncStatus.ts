import type { SyncStatus } from '~/types'
import { onSyncStatus } from '~/utils/db'

/** Trạng thái đồng bộ dạng reactive. */
export function useSyncStatus() {
  const status = ref<SyncStatus>({ state: 'idle', last: 0, error: '', pending: 0 })
  let off: (() => void) | null = null
  onMounted(() => { off = onSyncStatus((s) => { status.value = { ...s } }) })
  onBeforeUnmount(() => off?.())
  return status
}
