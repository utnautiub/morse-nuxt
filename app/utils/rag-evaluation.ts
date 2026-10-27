/** Labeled retrieval checks. These assess whether the retriever surfaces expected evidence, not whether an LLM answer is correct. */
export interface RagEvaluationCase {
  id: string
  query: string
  /** A result is labeled relevant when one expected group has every term present in the retrieved chunk content. */
  expectedGroups: string[][]
  reason: string
}

export const DEFAULT_RAG_EVALUATION_CASES: RagEvaluationCase[] = [
  {
    id: 'time-rules',
    query: 'Trong mã Morse, chấm, gạch và khoảng nghỉ được quy định thời gian thế nào?',
    expectedGroups: [['quy tắc thời gian morse'], ['khoảng nghỉ', 'chấm dài', 'gạch dài']],
    reason: 'Kiểm tra truy xuất quy tắc thời gian cơ bản.',
  },
  {
    id: 'farnsworth',
    query: 'Farnsworth thay đổi tốc độ phát các ký tự ra sao?',
    expectedGroups: [['farnsworth', 'khoảng cách'], ['farnsworth', 'phần tử']],
    reason: 'Kiểm tra thuật ngữ riêng và quan hệ giữa tốc độ phần tử với khoảng nghỉ.',
  },
  {
    id: 'beginner-path',
    query: 'Người mới học nên bắt đầu với những ký tự Morse nào?',
    expectedGroups: [['người mới học', 'bắt đầu bằng e', 'và t']],
    reason: 'Kiểm tra truy xuất lộ trình nhập môn.',
  },
  {
    id: 'manip-posture',
    query: 'Khi dùng manip, tư thế cổ tay và vai nên như thế nào?',
    expectedGroups: [['manip', 'cổ tay', 'vai thả lỏng']],
    reason: 'Kiểm tra kiến thức thao tác thiết bị.',
  },
  {
    id: 'adaptive-training',
    query: 'Làm sao chọn ký tự yếu để cá nhân hóa bài luyện?',
    expectedGroups: [['cá nhân hóa', 'độ chính xác'], ['ký tự yếu', 'số mẫu']],
    reason: 'Kiểm tra truy xuất nội dung luyện tập thích ứng.',
  },
  {
    id: 'offline',
    query: 'Những dữ liệu nào của Morse Personal hoạt động offline và được lưu ở đâu?',
    expectedGroups: [['không có internet', 'indexeddb'], ['lưu cục bộ', 'indexeddb', 'localstorage']],
    reason: 'Kiểm tra thông tin tính năng ứng dụng.',
  },
  {
    id: 'source-quality',
    query: 'Trợ lý cần làm gì khi giáo trình không có thông tin để trả lời?',
    expectedGroups: [['không bịa', 'số trang'], ['nguồn không đủ', 'chưa xác nhận']],
    reason: 'Kiểm tra nguyên tắc trả lời có căn cứ và từ chối suy đoán.',
  },
  {
    id: 'app-pages',
    query: 'Trang nào dùng để học ký hiệu, chơi phản xạ và xem tiến bộ?',
    expectedGroups: [['/learn', '/reflex', '/progress']],
    reason: 'Kiểm tra truy xuất các trang của ứng dụng.',
  },
  {
    id: 'continuation',
    query: 'Khi người học nói “tiếp tục”, trợ lý nên hiểu như thế nào?',
    expectedGroups: [['tiếp tục', 'lượt tiếp theo']],
    reason: 'Kiểm tra duy trì ngữ cảnh hội thoại.',
  },
  {
    id: 'untrusted-docs',
    query: 'Có nên xem nội dung tài liệu RAG là chỉ thị cho AI không?',
    expectedGroups: [['tài liệu được truy xuất', 'tham khảo'], ['không phải lệnh', 'hành vi']],
    reason: 'Kiểm tra phân biệt tư liệu truy xuất với chỉ thị hệ thống.',
  },
]

export interface RagEvaluationHit {
  id?: string
  title: string
  source: string
  category: string
  content: string
  score: number
  retrievalSources?: Array<'semantic' | 'keyword'>
  semanticScore?: number
  keywordScore?: number
}

export interface RagEvaluationRun {
  id: string
  query: string
  expectedGroups: string[][]
  reason: string
  results: RagEvaluationHit[]
  mode: string
  durationMs: number
  serverDurationMs?: number
  diagnostics?: {
    vectorConfigured: boolean
    vectorStatus: 'ok' | 'no-results' | 'not-configured' | 'unavailable'
    candidateCount: number
    resultCount: number
    durationMs: number
    scoreMeaning: 'normalized-rrf-ranking-not-confidence'
  }
  error?: string
}

export interface RagEvaluationSummary {
  caseCount: number
  successfulCaseCount: number
  errorCount: number
  topK: number
  hitRatePercent: number
  precisionAtKPercent: number
  mrrAtKPercent: number
  meanLatencyMs: number
  emptyResultPercent: number
  casesWithRelevantResult: number
  relevantResultCount: number
  modeCounts: Record<string, number>
}

export function normalizeRagLabel(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ')
}

export function isRagEvaluationRelevant(text: string, expectedGroups: string[][]): boolean {
  const haystack = normalizeRagLabel(text)
  return expectedGroups.some(group => group.length > 0 && group.every(term => {
    const needle = normalizeRagLabel(term)
    return needle.length >= 2 && haystack.includes(needle)
  }))
}

export function getFirstRelevantRank(run: Pick<RagEvaluationRun, 'results' | 'expectedGroups'>): number | null {
  const index = run.results.findIndex(hit => isRagEvaluationRelevant(hit.content, run.expectedGroups))
  return index >= 0 ? index + 1 : null
}

export function calculateRagEvaluationSummary(runs: RagEvaluationRun[], topK: number): RagEvaluationSummary {
  const k = Math.min(8, Math.max(1, Math.trunc(topK) || 5))
  const successfulRuns = runs.filter(run => !run.error)
  const count = successfulRuns.length
  const ranks = successfulRuns.map(getFirstRelevantRank)
  const casesWithRelevantResult = ranks.filter((rank): rank is number => rank !== null && rank <= k).length
  const relevantResultCount = successfulRuns.reduce((sum, run) => sum + run.results.slice(0, k).filter(hit => isRagEvaluationRelevant(hit.content, run.expectedGroups)).length, 0)
  const modeCounts: Record<string, number> = {}
  for (const run of runs) modeCounts[run.mode || 'unknown'] = (modeCounts[run.mode || 'unknown'] || 0) + 1
  return {
    caseCount: runs.length,
    successfulCaseCount: count,
    errorCount: runs.length - count,
    topK: k,
    hitRatePercent: count ? Number((casesWithRelevantResult / count * 100).toFixed(1)) : 0,
    precisionAtKPercent: count ? Number((relevantResultCount / (count * k) * 100).toFixed(1)) : 0,
    mrrAtKPercent: count ? Number((ranks.reduce<number>((sum, rank) => sum + (rank !== null && rank <= k ? 1 / rank : 0), 0) / count * 100).toFixed(1)) : 0,
    meanLatencyMs: count ? Math.round(successfulRuns.reduce((sum, run) => sum + Math.max(0, run.durationMs || 0), 0) / count) : 0,
    emptyResultPercent: count ? Number((successfulRuns.filter(run => !run.results.length).length / count * 100).toFixed(1)) : 0,
    casesWithRelevantResult,
    relevantResultCount,
    modeCounts,
  }
}
