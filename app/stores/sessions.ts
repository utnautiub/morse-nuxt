import { defineStore } from 'pinia'
import type { Session } from '~/types'
import { listType, putData, removeData, subscribe } from '~/utils/db'
import { buildSession, charTable, newSessionId, streakInfo } from '~/utils/stats'

/** Lịch sử luyện tập/thi. Mọi thống kê (ký tự yếu, chuỗi ngày, biểu đồ) tính lại từ danh sách này. */
export const useSessionsStore = defineStore('sessions', () => {
  const version = ref(0)
  const off = subscribe((src) => { if (src !== 'clean') version.value++ })
  onScopeDispose(off)

  /** Danh sách session, MỚI → CŨ. */
  const all = computed<Session[]>(() => {
    void version.value
    return listType<Session>('session').map(r => ({ ...r.data, id: r.id })).sort((a, b) => b.ts - a.ts)
  })
  const table = computed(() => charTable(all.value))
  const streak = computed(() => streakInfo(all.value))

  /** Ghi một lần luyện/thi (đã chấm). Trả về id. */
  function record(input: Parameters<typeof buildSession>[0]): string {
    const s = buildSession(input)
    const id = newSessionId(s.ts)
    putData(id, 'session', s)
    return id
  }
  const remove = (id: string) => removeData(id)

  return { all, table, streak, record, remove }
})
