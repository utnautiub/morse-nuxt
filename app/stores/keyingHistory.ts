import { defineStore } from 'pinia'
import type { KeyingAnalysis } from '~/utils/morse'
import { buildKeyingRecord, type KeyingRecord, type KeyingSource } from '~/utils/keying-coach'
import { listType, putData, removeData, subscribe } from '~/utils/db'

/** Lịch sử luyện phát Morse (bản ghi gọn, lưu trên thiết bị và đồng bộ như các bản ghi khác). */
export const useKeyingHistoryStore = defineStore('keyingHistory', () => {
  const version = ref(0)
  const off = subscribe((src) => { if (src !== 'clean') version.value++ })
  onScopeDispose(off)

  /** MỚI → CŨ. */
  const all = computed<KeyingRecord[]>(() => {
    void version.value
    return listType<KeyingRecord>('keying').map(r => ({ ...r.data, id: r.id })).sort((a, b) => b.ts - a.ts)
  })
  /** Điểm gần nhất, cũ → mới. */
  const recentScores = (n = 5): number[] => all.value.slice(0, n).map(r => r.score).reverse()

  function record(analysis: KeyingAnalysis, source: KeyingSource): string | null {
    const rec = buildKeyingRecord(analysis, source)
    if (!rec) return null
    const id = `k:${rec.ts}:${Math.random().toString(36).slice(2, 6)}`
    putData(id, 'keying', rec)
    return id
  }
  const remove = (id: string) => removeData(id)

  return { all, recentScores, record, remove }
})
