<script setup lang="ts">
import {
  AlertCircle, ArrowLeft, ArrowRight, BookOpen, CheckCircle2, CircleHelp, Cloud, Database, FileText, KeyRound,
  LoaderCircle, RefreshCw, Search, ShieldCheck, Trash2, UploadCloud, X,
} from '@lucide/vue'
import {
  DEFAULT_RAG_EVALUATION_CASES, calculateRagEvaluationSummary, getFirstRelevantRank, isRagEvaluationRelevant,
  type RagEvaluationCase, type RagEvaluationRun,
} from '~/utils/rag-evaluation'

useHead({
  title: 'Quản lý kho tri thức RAG · Morse Personal',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

type RagDocument = {
  documentId: string
  title: string
  source: string
  category: string
  fileName: string
  contentType: string
  originalKey: string
  fileSize: number
  chunks: number
  updatedAt: string
  status: 'indexed'
}
type RagStatus = {
  services: { vector: boolean; embeddings: boolean; r2: boolean; documentCatalog: boolean; uploadAndExtract: boolean }
  embeddingModel: string
  documentCount: number | null
  maxUploadBytes: number
  maxExtractedCharacters: number
}
type SearchResult = { id: string; title: string; source: string; category: string; content: string; score: number; semanticScore?: number; keywordScore?: number; retrievalSources?: Array<'semantic' | 'keyword'> }
type EvaluationRun = RagEvaluationRun & { results: SearchResult[] }

const TOKEN_KEY = 'morse-rag-admin-token'
const adminToken = ref('')
const unlocked = ref(false)
const loading = ref(false)
const uploading = ref(false)
const deletingId = ref('')
const searching = ref(false)
const errorText = ref('')
const noticeText = ref('')
const status = ref<RagStatus | null>(null)
const documents = ref<RagDocument[]>([])
const listMode = ref('')
const activeTab = ref<'documents' | 'test' | 'evaluation' | 'setup'>('documents')

const title = ref('')
const documentId = ref('')
const manualDocumentId = ref(false)
const source = ref('')
const category = ref('curriculum')
const sourceMode = ref<'file' | 'text'>('file')
const selectedFile = ref<File | null>(null)
const rawText = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const testQuery = ref('')
const searchResults = ref<SearchResult[]>([])
const searchMode = ref('')
const evaluationJson = ref(JSON.stringify(DEFAULT_RAG_EVALUATION_CASES, null, 2))
const evaluationTopK = ref(5)
const evaluationRunTopK = ref(5)
const evaluationRunning = ref(false)
const evaluationProgress = ref({ done: 0, total: 0 })
const evaluationRuns = ref<EvaluationRun[]>([])
const evaluationCreatedAt = ref('')
const evaluationInputError = ref('')
const evaluationNotice = ref('')
const evaluationSummary = computed(() => evaluationRuns.value.length ? calculateRagEvaluationSummary(evaluationRuns.value, evaluationRunTopK.value) : null)
const evaluationCaseCount = computed(() => {
  try { const parsed = JSON.parse(evaluationJson.value); return Array.isArray(parsed) ? parsed.length : 0 } catch { return 0 }
})

type RagTourStep = {
  target: string
  title: string
  description: string
  tab?: 'documents' | 'test' | 'evaluation' | 'setup'
}

const RAG_TOUR_SEEN_KEY = 'morse-rag-admin-tour-seen-v1'
const tourActive = ref(false)
const tourIndex = ref(0)
const tourTarget = shallowRef<HTMLElement | null>(null)
const tourBox = ref<{ x: number; y: number; width: number; height: number } | null>(null)
const tourPanel = ref<HTMLElement | null>(null)
const tourPanelTop = ref(16)
const tourPanelLeft = ref(16)
const tourPanelWidth = ref(440)
const tourViewport = ref({ width: 1280, height: 800 })
let tourResizeFrame = 0

const ragTourSteps: RagTourStep[] = [
  { target: 'rag-intro', title: 'Chào mừng đến kho tri thức RAG', description: 'Trang này giúp bạn nạp giáo trình để chatbot có thể truy xuất nội dung làm căn cứ trả lời.' },
  { target: 'rag-status', title: 'Bước 1 · Kiểm tra dịch vụ', description: 'Xem R2, Upstash Vector và Gemini Embedding đã sẵn sàng chưa. Nếu dịch vụ nào chưa cấu hình, mở mục Cấu hình ở cuối hướng dẫn.' },
  { target: 'rag-tabs', title: 'Bước 2 · Ba khu vực chính', description: 'Tài liệu dùng để nạp và quản lý nguồn; Kiểm thử truy xuất để xem các đoạn được xếp hạng; Đánh giá & báo cáo để chạy bộ kiểm thử lặp lại; Cấu hình để xem biến môi trường.' },
  { target: 'rag-upload-intro', title: 'Bước 3 · Nạp giáo trình', description: 'Bắt đầu với một chương hoặc một tài liệu ngắn. Hệ thống tải file gốc lên R2 rồi xử lý văn bản để lập chỉ mục.', tab: 'documents' },
  { target: 'rag-source-mode', title: 'Bước 4 · Chọn cách nhập', description: 'Chọn Tải file để đưa PDF/DOCX/TXT/Markdown lên R2, hoặc Dán văn bản nếu bạn đã trích xuất và rà soát nội dung.', tab: 'documents' },
  { target: 'rag-document-meta', title: 'Bước 5 · Đặt tên và phân loại', description: 'Tên giúp bạn nhận diện tài liệu; mã tài liệu nên ổn định để cập nhật đúng tài liệu cũ; nhóm nội dung giúp tổ chức kho tri thức.', tab: 'documents' },
  { target: 'rag-content-input', title: 'Bước 6 · Chọn file hoặc đưa nội dung', description: 'PDF cần có lớp văn bản. PDF scan cần OCR trước. Nên nạp theo chương/mục để câu trả lời có nguồn rõ ràng và không vượt giới hạn xử lý.', tab: 'documents' },
  { target: 'rag-ingest-button', title: 'Bước 7 · Nạp vào kho RAG', description: 'Khi đã điền đủ thông tin và dịch vụ cần thiết sẵn sàng, nhấn nút này để trích xuất, chia đoạn, tạo embedding và ghi vào Vector.', tab: 'documents' },
  { target: 'rag-doc-list', title: 'Bước 8 · Quản lý tài liệu đã nạp', description: 'Danh sách hiển thị mã tài liệu, nguồn, số đoạn và thời điểm cập nhật. Xóa tài liệu sẽ gỡ các vector tương ứng, vì vậy hãy kiểm tra trước khi xác nhận.', tab: 'documents' },
  { target: 'rag-tab-test', title: 'Bước 9 · Kiểm thử truy xuất', description: 'Chuyển sang tab này để thử câu hỏi giống người học. Hãy diễn đạt câu hỏi theo nhiều cách để kiểm tra chất lượng tìm kiếm.', tab: 'test' },
  { target: 'rag-test-form', title: 'Bước 10 · Đặt câu hỏi thử nghiệm', description: 'Ví dụ: “Tư thế cổ tay khi dùng manip thế nào?”. Hãy chọn câu hỏi mà câu trả lời phải có trong giáo trình bạn vừa nạp.', tab: 'test' },
  { target: 'rag-test-results', title: 'Bước 11 · Đọc các đoạn được tìm thấy', description: 'Kiểm tra tiêu đề, nguồn, nội dung và điểm truy xuất. Nếu đoạn không liên quan, hãy cải thiện tiêu đề, chia lại chương hoặc bổ sung nội dung rõ ràng hơn.', tab: 'test' },
  { target: 'rag-tab-evaluation', title: 'Bước 12 · Đo chất lượng truy xuất', description: 'Chạy bộ câu hỏi đã gắn nhãn để tính Hit@K, Precision@K, MRR@K và thời gian. Các chỉ số chỉ đo truy xuất; cần rà soát câu trả lời AI riêng.', tab: 'evaluation' },
  { target: 'rag-tab-setup', title: 'Bước 13 · Kiểm tra cấu hình', description: 'Nếu chưa nạp được tài liệu, chuyển tới đây để xem biến môi trường nào đang thiếu hoặc chưa nhận diện.', tab: 'setup' },
  { target: 'rag-setup-config', title: 'Bước 14 · Trạng thái biến môi trường', description: 'Secret chỉ được cấu hình ở server trên Vercel, không đặt vào mã frontend. Sau khi sửa Environment Variables, hãy redeploy để chúng có hiệu lực.', tab: 'setup' },
  { target: 'rag-setup-cors', title: 'Bước 15 · CORS cho R2 và hoàn tất', description: 'Nếu trình duyệt không upload được lên R2, kiểm tra AllowedOrigins và cho phép PUT cùng Content-Type. Nên bắt đầu với một tài liệu nhỏ, kiểm thử truy xuất thành công rồi mới nạp thêm giáo trình.', tab: 'setup' },
]
const activeTourStep = computed(() => ragTourSteps[tourIndex.value] || null)
const tourMaskPath = computed(() => {
  const width = tourViewport.value.width
  const height = tourViewport.value.height
  const outer = `M 0 0 H ${width} V ${height} H 0 Z`
  const box = tourBox.value
  if (!box) return outer
  const x = box.x, y = box.y, w = box.width, h = box.height
  const r = Math.min(14, w / 3, h / 3)
  const hole = `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`
  return `${outer} ${hole}`
})

const headers = computed(() => ({ Authorization: `Bearer ${adminToken.value.trim()}` }))
const hasValidTokenText = computed(() => adminToken.value.trim().length >= 20)
const indexedCharactersLimit = computed(() => status.value?.maxExtractedCharacters ?? 22000)
const maxUploadMb = computed(() => Math.round((status.value?.maxUploadBytes ?? 15 * 1024 * 1024) / 1024 / 1024))
const readyToIngest = computed(() => {
  if (!title.value.trim() || !documentId.value.trim() || uploading.value) return false
  if (sourceMode.value === 'file') return Boolean(selectedFile.value)
  return rawText.value.trim().length >= 30 && rawText.value.length <= indexedCharactersLimit.value
})

function slugify(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70)
}
watch(title, (value) => {
  if (!manualDocumentId.value) documentId.value = slugify(value)
})
watch(documentId, (value) => {
  const safe = slugify(value)
  if (value !== safe) documentId.value = safe
})

function getMessage(error: unknown) {
  if (error && typeof error === 'object') {
    const data = 'data' in error ? (error as { data?: { statusMessage?: string; message?: string } }).data : undefined
    if (data?.statusMessage) return data.statusMessage
    if (data?.message) return data.message
    if ('statusMessage' in error && typeof error.statusMessage === 'string') return error.statusMessage
    if ('message' in error && typeof error.message === 'string') return error.message
  }
  return 'Có lỗi xảy ra. Kiểm tra cấu hình hoặc log máy chủ rồi thử lại.'
}

async function loadData(showNotice = false) {
  loading.value = true
  errorText.value = ''
  try {
    const [statusResult, docsResult] = await Promise.all([
      $fetch<RagStatus>('/api/knowledge/admin/status', { headers: headers.value }),
      $fetch<{ documents: RagDocument[]; mode: string }>('/api/knowledge/admin/documents', { headers: headers.value }),
    ])
    documents.value = docsResult.documents || []
    status.value = { ...statusResult, documentCount: docsResult.documents.length }
    listMode.value = docsResult.mode
    unlocked.value = true
    if (import.meta.client) sessionStorage.setItem(TOKEN_KEY, adminToken.value.trim())
    if (showNotice) noticeText.value = 'Đã cập nhật trạng thái và danh sách tài liệu.'
  } catch (error) {
    unlocked.value = false
    errorText.value = getMessage(error)
    if (import.meta.client && /401|Token|quản trị/i.test(errorText.value)) sessionStorage.removeItem(TOKEN_KEY)
  } finally {
    loading.value = false
    if (unlocked.value && import.meta.client && !localStorage.getItem(RAG_TOUR_SEEN_KEY) && !tourActive.value) {
      await nextTick()
      window.setTimeout(() => {
        if (unlocked.value && !tourActive.value && !localStorage.getItem(RAG_TOUR_SEEN_KEY)) startGuide()
      }, 180)
    }
  }
}

async function unlock() {
  errorText.value = ''
  noticeText.value = ''
  if (!hasValidTokenText.value) {
    errorText.value = 'Nhập token quản trị RAG đã cấu hình ở NUXT_RAG_INGEST_TOKEN trên Vercel.'
    return
  }
  await loadData()
}

function lockPanel() {
  unlocked.value = false
  status.value = null
  documents.value = []
  adminToken.value = ''
  if (import.meta.client) sessionStorage.removeItem(TOKEN_KEY)
}

function clearSelectedFile() {
  selectedFile.value = null
  if (fileInput.value) fileInput.value.value = ''
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] || null
  errorText.value = ''
  if (!file) { selectedFile.value = null; return }
  if (file.size > maxUploadMb.value * 1024 * 1024) {
    errorText.value = `File vượt giới hạn ${maxUploadMb.value} MB.`
    input.value = ''
    selectedFile.value = null
    return
  }
  const extension = file.name.toLowerCase().split('.').pop()
  if (!['pdf', 'docx', 'txt', 'md', 'markdown'].includes(extension || '')) {
    errorText.value = 'Chỉ hỗ trợ PDF, DOCX, TXT và Markdown.'
    input.value = ''
    selectedFile.value = null
    return
  }
  selectedFile.value = file
  if (!title.value.trim()) title.value = file.name.replace(/\.(pdf|docx|txt|md|markdown)$/i, '').replace(/[-_]+/g, ' ')
  if (!source.value.trim()) source.value = file.name
}

async function ingestDocument() {
  if (!readyToIngest.value) return
  uploading.value = true
  errorText.value = ''
  noticeText.value = ''
  try {
    let result: { document?: RagDocument; chunks?: number; extractedCharacters?: number; pages?: number | null; deletedOldChunks?: number }
    if (sourceMode.value === 'text') {
      result = await $fetch('/api/knowledge/admin/ingest-text', {
        method: 'POST', headers: headers.value,
        body: { documentId: documentId.value, title: title.value, source: source.value || title.value, category: category.value, text: rawText.value },
      })
    } else {
      const file = selectedFile.value!
      const sign = await $fetch<{ uploadUrl: string; objectKey: string; contentType: string }>('/api/knowledge/admin/upload-url', {
        method: 'POST', headers: headers.value,
        body: { documentId: documentId.value, fileName: file.name, fileSize: file.size },
      })
      const uploadResponse = await fetch(sign.uploadUrl, {
        method: 'PUT', headers: { 'Content-Type': sign.contentType }, body: file,
      })
      if (!uploadResponse.ok) {
        throw new Error('Không tải được file lên R2. Kiểm tra CORS của bucket: cho phép PUT từ domain Vercel và header Content-Type.')
      }
      result = await $fetch('/api/knowledge/admin/ingest-file', {
        method: 'POST', headers: headers.value,
        body: { documentId: documentId.value, title: title.value, source: source.value || file.name, category: category.value, objectKey: sign.objectKey, fileName: file.name },
      })
    }
    const chunks = Number(result.document?.chunks ?? result.chunks ?? 0)
    const chars = Number(result.extractedCharacters || rawText.value.length || 0)
    noticeText.value = `Đã nạp “${title.value}”: ${chunks} đoạn vector${chars ? ` · ${chars.toLocaleString('vi-VN')} ký tự` : ''}.`
    selectedFile.value = null
    if (fileInput.value) fileInput.value.value = ''
    rawText.value = ''
    await loadData()
  } catch (error) {
    errorText.value = getMessage(error)
  } finally {
    uploading.value = false
  }
}

async function deleteDocument(item: RagDocument) {
  if (!import.meta.client || !window.confirm(`Xóa “${item.title}” khỏi kho vector và danh sách tài liệu? Thao tác này không thể hoàn tác.`)) return
  deletingId.value = item.documentId
  errorText.value = ''
  noticeText.value = ''
  try {
    const result = await $fetch<{ deletedVectors: number }>('/api/knowledge/admin/delete', {
      method: 'POST', headers: headers.value, body: { documentId: item.documentId },
    })
    noticeText.value = `Đã xóa tài liệu ${item.title}; xóa ${result.deletedVectors} vector.`
    await loadData()
  } catch (error) {
    errorText.value = getMessage(error)
  } finally {
    deletingId.value = ''
  }
}

async function runSearch() {
  if (!testQuery.value.trim() || searching.value) return
  searching.value = true
  errorText.value = ''
  searchResults.value = []
  try {
    const result = await $fetch<{ results: SearchResult[]; mode: string; diagnostics?: EvaluationRun['diagnostics'] }>('/api/knowledge/admin/test-search', {
      method: 'POST', headers: headers.value, body: { query: testQuery.value, topK: 5 },
    })
    searchResults.value = result.results
    searchMode.value = `${result.mode}${result.diagnostics ? ` · vector: ${result.diagnostics.vectorStatus} · ${result.diagnostics.candidateCount} ứng viên` : ''}`
  } catch (error) { errorText.value = getMessage(error) }
  finally { searching.value = false }
}

function validateEvaluationCases(value: unknown): RagEvaluationCase[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 30) throw new Error('Bộ kiểm thử cần từ 1 đến 30 câu hỏi.')
  const seen = new Set<string>()
  return value.map((candidate, index) => {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) throw new Error(`Câu ${index + 1}: định dạng phải là object JSON.`)
    const row = candidate as Record<string, unknown>
    const id = typeof row.id === 'string' ? row.id.trim().slice(0, 60) : `case-${index + 1}`
    const query = typeof row.query === 'string' ? row.query.trim().slice(0, 1200) : ''
    const reason = typeof row.reason === 'string' ? row.reason.trim().slice(0, 240) : ''
    if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id) || seen.has(id)) throw new Error(`Câu ${index + 1}: id phải duy nhất và chỉ gồm chữ, số, _ hoặc -.`)
    seen.add(id)
    if (query.length < 5) throw new Error(`Câu ${index + 1}: câu hỏi phải có ít nhất 5 ký tự.`)
    if (!Array.isArray(row.expectedGroups) || row.expectedGroups.length < 1 || row.expectedGroups.length > 5) throw new Error(`Câu ${index + 1}: expectedGroups cần 1–5 nhóm nhãn.`)
    const expectedGroups = row.expectedGroups.map((group, groupIndex) => {
      if (!Array.isArray(group) || group.length < 1 || group.length > 6) throw new Error(`Câu ${index + 1}, nhóm ${groupIndex + 1}: cần 1–6 cụm từ.`)
      const terms = group.map(term => typeof term === 'string' ? term.trim().slice(0, 100) : '')
      if (terms.some(term => term.length < 2)) throw new Error(`Câu ${index + 1}: mỗi cụm từ mong đợi phải có ít nhất 2 ký tự.`)
      return terms
    })
    return { id, query, reason, expectedGroups }
  })
}

async function runEvaluation() {
  evaluationInputError.value = ''
  evaluationNotice.value = ''
  let cases: RagEvaluationCase[]
  try { cases = validateEvaluationCases(JSON.parse(evaluationJson.value)) }
  catch (error) { evaluationInputError.value = error instanceof Error ? error.message : 'JSON bộ kiểm thử không hợp lệ.'; return }
  const runTopK = evaluationTopK.value
  evaluationRunTopK.value = runTopK
  evaluationRunning.value = true
  evaluationProgress.value = { done: 0, total: cases.length }
  evaluationRuns.value = []
  const output: EvaluationRun[] = new Array(cases.length)
  let nextIndex = 0
  const worker = async () => {
    while (true) {
      const index = nextIndex++
      if (index >= cases.length) return
      const testCase = cases[index]!
      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
      try {
        const response = await $fetch<{ results: SearchResult[]; mode: string; diagnostics?: EvaluationRun['diagnostics'] }>('/api/knowledge/admin/test-search', {
          method: 'POST', headers: headers.value, body: { query: testCase.query, topK: runTopK },
        })
        const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
        output[index] = { ...testCase, results: response.results || [], mode: response.mode || 'unknown', durationMs: Math.max(0, Math.round(endedAt - startedAt)), serverDurationMs: response.diagnostics?.durationMs, diagnostics: response.diagnostics }
      } catch (error) {
        const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
        output[index] = { ...testCase, results: [], mode: 'error', durationMs: Math.max(0, Math.round(endedAt - startedAt)), error: getMessage(error) }
      }
      evaluationProgress.value = { done: evaluationProgress.value.done + 1, total: cases.length }
      // Keep provider concurrency small to avoid embedding quota spikes.
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(3, cases.length) }, () => worker()))
    evaluationRuns.value = output
    evaluationCreatedAt.value = new Date().toISOString()
    const failed = evaluationRuns.value.filter(run => Boolean(run.error)).length
    evaluationNotice.value = failed
      ? `Hoàn tất ${evaluationRuns.value.length} câu; ${failed} câu lỗi đã được loại khỏi mẫu tính chỉ số. Hãy chạy lại các câu lỗi trước khi nộp báo cáo.`
      : `Đã hoàn tất ${evaluationRuns.value.length} câu kiểm thử. Kết quả đo chất lượng truy xuất, chưa phải độ đúng của câu trả lời do AI sinh.`
  } finally { evaluationRunning.value = false }
}

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  if (!import.meta.client) return
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = filename; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function evaluationPayload() {
  const summary = evaluationSummary.value
  if (!summary) return null
  return {
    reportTitle: 'Báo cáo đánh giá truy xuất RAG — Morse Personal',
    generatedAt: evaluationCreatedAt.value,
    version: 'v47',
    evaluationType: 'retrieval-only; not a measurement of final answer correctness',
    configuration: { topK: summary.topK, suiteSize: evaluationRuns.value.length, embeddingModel: status.value?.embeddingModel || 'unknown' },
    metrics: summary,
    metricsAvailable: summary.successfulCaseCount > 0,
    metricDefinitions: {
      hitAtK: 'Tỷ lệ câu hỏi chạy thành công có ít nhất một đoạn được nhãn kiểm thử xác nhận trong Top K.',
      precisionAtK: 'Số đoạn khớp nhãn chia cho K × số câu hỏi chạy thành công. Đây là ước lượng theo nhãn từ khóa của bộ kiểm thử.',
      mrrAtK: 'Trung bình 1/rank của đoạn đầu tiên khớp nhãn; đoạn đúng càng đứng gần đầu thì điểm càng cao.',
      meanLatency: 'Thời gian phía trình duyệt của các câu chạy thành công, từ lúc gửi đến khi nhận kết quả; gồm mạng và embedding nếu có.',
      emptyRate: 'Tỷ lệ truy vấn chạy thành công nhưng không trả về đoạn nào; không đồng nghĩa với tỷ lệ trả lời sai. Lỗi kết nối được báo riêng.',
      score: 'Điểm RRF là điểm xếp hạng đã chuẩn hóa, không phải xác suất đúng hay độ tin cậy của câu trả lời.',
    },
    caveat: 'Nhãn tự động dựa trên expectedGroups do người đánh giá cung cấp. Đây không phải đánh giá ngữ nghĩa độc lập và không xác minh câu trả lời cuối cùng. Câu lỗi được loại khỏi các chỉ số tổng hợp và phải chạy lại. Cần rà soát thủ công mẫu câu trả lời AI.',
    runs: evaluationRuns.value.map(run => ({
      id: run.id, query: run.query, reason: run.reason, expectedGroups: run.expectedGroups,
      hitAtK: (getFirstRelevantRank(run) || Infinity) <= summary.topK,
      firstRelevantRank: getFirstRelevantRank(run), mode: run.mode, durationMs: run.durationMs, serverDurationMs: run.serverDurationMs, diagnostics: run.diagnostics || null, error: run.error || null,
      results: run.results.slice(0, summary.topK).map(hit => ({
        id: hit.id, title: hit.title, source: hit.source, category: hit.category,
        score: hit.score, semanticScore: hit.semanticScore, keywordScore: hit.keywordScore,
        retrievalSources: hit.retrievalSources, relevantByLabel: isRagEvaluationRelevant(hit.content, run.expectedGroups),
        content: hit.content,
      })),
    })),
  }
}

function exportEvaluationJson() {
  const payload = evaluationPayload()
  if (!payload) return
  downloadTextFile(`morse-rag-evaluation-${evaluationCreatedAt.value.slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8')
}

function csvCell(value: unknown) {
  const text = String(value ?? '')
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}
function exportEvaluationCsv() {
  if (!evaluationSummary.value) return
  const rows = [
    ['ID', 'Câu hỏi', 'Mục tiêu kiểm thử', 'Tìm thấy đoạn phù hợp trong Top K', 'Hạng đoạn phù hợp đầu tiên', 'Số kết quả', 'Chế độ truy xuất', 'Trạng thái vector', 'Ứng viên hợp nhất', 'Thời gian trình duyệt ms', 'Thời gian server ms', 'Lỗi', 'Tiêu đề kết quả đầu tiên', 'Điểm xếp hạng đầu tiên'],
    ...evaluationRuns.value.map(run => [run.id, run.query, run.reason, run.error ? 'Lỗi' : (getFirstRelevantRank(run) || Infinity) <= evaluationSummary.value!.topK ? 'Có' : 'Không', run.error ? '' : getFirstRelevantRank(run) ?? '', run.results.length, run.mode, run.diagnostics?.vectorStatus || '', run.diagnostics?.candidateCount ?? '', run.durationMs, run.serverDurationMs ?? '', run.error || '', run.results[0]?.title || '', run.results[0]?.score ?? '']),
  ]
  downloadTextFile(`morse-rag-evaluation-${evaluationCreatedAt.value.slice(0, 10)}.csv`, '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
}

function exportEvaluationMarkdown() {
  const summary = evaluationSummary.value
  if (!summary) return
  const lines = [
    '# Báo cáo đánh giá truy xuất RAG — Morse Personal', '',
    `- Thời điểm chạy: ${evaluationCreatedAt.value}`, `- Phiên bản mã nguồn: v47`, `- Bộ kiểm thử: ${summary.caseCount} câu (${summary.successfulCaseCount} thành công, ${summary.errorCount} lỗi)`, `- K: ${summary.topK}`, `- Model embedding: ${status.value?.embeddingModel || 'không xác định'}`, '',
    '## Kết quả', '',
    ...(summary.successfulCaseCount ? [
      '| Chỉ số | Kết quả | Ý nghĩa |', '|---|---:|---|',
      `| Hit@${summary.topK} | ${summary.hitRatePercent}% | Tỷ lệ câu chạy thành công có ít nhất một đoạn phù hợp theo nhãn trong Top ${summary.topK}. |`,
    `| Precision@${summary.topK} | ${summary.precisionAtKPercent}% | Tỷ lệ vị trí kết quả được nhãn xác nhận phù hợp, tính trên K vị trí mỗi câu chạy thành công. |`,
    `| MRR@${summary.topK} | ${summary.mrrAtKPercent}% | Đo mức độ đoạn phù hợp đầu tiên được xếp gần đầu danh sách. |`,
    `| Thời gian trung bình | ${summary.meanLatencyMs} ms | Bao gồm mạng và embedding khi có. |`,
      `| Truy vấn không có kết quả | ${summary.emptyResultPercent}% | Không trả về đoạn nào; không đồng nghĩa với trả lời sai. |`,
    ] : ['Chưa thể tính chỉ số vì không có câu truy xuất thành công. Khắc phục cấu hình hoặc lỗi mạng rồi chạy lại.']), '',
    '## Kết quả theo từng câu', '',
    '| ID | Câu hỏi | Hạng đoạn phù hợp đầu tiên | Chế độ | Vector | Server ms | Client ms |', '|---|---|---:|---|---|---:|---:|',
    ...evaluationRuns.value.map(run => `| ${run.id} | ${run.query.replace(/\|/g, '\\|')} | ${run.error ? 'Lỗi' : getFirstRelevantRank(run) ?? 'Không thấy'} | ${run.mode} | ${run.diagnostics?.vectorStatus || 'không có dữ liệu'} | ${run.serverDurationMs ?? '—'} | ${run.durationMs} |`), '',
    '## Giới hạn và diễn giải', '',
    `- Câu chạy thành công: ${summary.successfulCaseCount}/${summary.caseCount}; lỗi cần chạy lại: ${summary.errorCount}. Các câu lỗi không được tính vào chỉ số chất lượng truy xuất.`,
    '- Bộ kiểm thử đánh dấu đoạn phù hợp bằng các nhóm cụm từ `expectedGroups` do người đánh giá khai báo. Kết quả là chỉ báo lặp lại được về truy xuất, không phải người chấm ngữ nghĩa độc lập.',
    '- Điểm RRF chỉ là điểm xếp hạng tương đối, không phải phần trăm đúng hoặc xác suất tin cậy.',
    '- Bản báo cáo này **chưa đo tính đúng sự thật của câu trả lời cuối cùng do Gemini sinh**. Cần lấy mẫu câu trả lời, kiểm tra từng mệnh đề theo nguồn, tính mức bám nguồn và khả năng thừa nhận thiếu căn cứ.',
    '- Khi so sánh hai phiên bản, giữ nguyên bộ câu hỏi, nhãn kỳ vọng, K và cấu hình; chỉ thay một thành phần mỗi lần.', '',
  ]
  downloadTextFile(`morse-rag-report-${evaluationCreatedAt.value.slice(0, 10)}.md`, lines.join('\n'), 'text/markdown;charset=utf-8')
}

function setTab(id: string) {
  if (id === 'documents' || id === 'test' || id === 'evaluation' || id === 'setup') activeTab.value = id
}

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
function formatBytes(value: number) {
  if (!value) return '—'
  return value < 1024 * 1024 ? `${Math.max(1, Math.round(value / 1024))} KB` : `${(value / 1024 / 1024).toFixed(1)} MB`
}

function clearTourTarget() {
  tourTarget.value?.classList.remove('rag-tour-target')
  tourTarget.value = null
  tourBox.value = null
}

function updateTourFocus() {
  if (!import.meta.client) return
  tourViewport.value = { width: window.innerWidth, height: window.innerHeight }
  const target = tourTarget.value
  if (!target || !tourActive.value) return
  const rect = target.getBoundingClientRect()
  const pad = 9
  const x = Math.max(6, rect.left - pad)
  const y = Math.max(6, rect.top - pad)
  const right = Math.min(window.innerWidth - 6, rect.right + pad)
  const bottom = Math.min(window.innerHeight - 6, rect.bottom + pad)
  tourBox.value = { x, y, width: Math.max(24, right - x), height: Math.max(24, bottom - y) }

  const margin = 14
  const panelWidth = Math.min(440, window.innerWidth - margin * 2)
  const panelHeight = tourPanel.value?.offsetHeight || 260
  const spaceLeft = rect.left - margin * 2
  const spaceRight = window.innerWidth - rect.right - margin * 2
  let left: number
  let top: number
  // Với hai thẻ cấu hình đặt cạnh nhau, luôn đưa hộp hướng dẫn sang bên đối diện mục tiêu.
  const targetCenterX = rect.left + rect.width / 2
  if (targetCenterX > window.innerWidth / 2 && spaceLeft >= panelWidth) {
    left = rect.left - panelWidth - margin
    top = rect.top + (rect.height - panelHeight) / 2
  } else if (targetCenterX <= window.innerWidth / 2 && spaceRight >= panelWidth) {
    left = rect.right + margin
    top = rect.top + (rect.height - panelHeight) / 2
  } else {
    left = rect.left + rect.width / 2 - panelWidth / 2
    const below = window.innerHeight - rect.bottom - margin
    const above = rect.top - margin
    if (below >= panelHeight + 12) top = rect.bottom + 12
    else if (above >= panelHeight + 12) top = rect.top - panelHeight - 12
    else top = rect.top > window.innerHeight * 0.55 ? margin : window.innerHeight - panelHeight - margin
  }
  tourPanelWidth.value = panelWidth
  tourPanelLeft.value = Math.round(Math.max(margin, Math.min(window.innerWidth - panelWidth - margin, left)))
  tourPanelTop.value = Math.round(Math.max(margin, Math.min(window.innerHeight - panelHeight - margin, top)))
}

function scheduleTourMeasure() {
  if (!tourActive.value || !import.meta.client) return
  if (tourResizeFrame) cancelAnimationFrame(tourResizeFrame)
  tourResizeFrame = requestAnimationFrame(() => updateTourFocus())
}

async function activateTourStep() {
  const step = activeTourStep.value
  if (!step || !tourActive.value) return
  clearTourTarget()
  if (step.tab) activeTab.value = step.tab
  await nextTick()
  const element = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)
  if (!element) {
    tourBox.value = null
    return
  }
  tourTarget.value = element
  element.classList.add('rag-tour-target')
  element.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' })
  await nextTick()
  updateTourFocus()
  tourPanel.value?.focus({ preventScroll: true })
  requestAnimationFrame(() => updateTourFocus())
}

function startGuide() {
  if (!unlocked.value) return
  tourIndex.value = 0
  tourActive.value = true
  void activateTourStep()
}

function finishGuide() {
  clearTourTarget()
  tourActive.value = false
  tourBox.value = null
  if (import.meta.client) {
    localStorage.setItem(RAG_TOUR_SEEN_KEY, '1')
    void nextTick(() => document.querySelector<HTMLButtonElement>('[data-tour-start]')?.focus())
  }
}

function previousGuideStep() {
  if (tourIndex.value <= 0) return
  tourIndex.value -= 1
  void activateTourStep()
}

function nextGuideStep() {
  if (tourIndex.value >= ragTourSteps.length - 1) {
    finishGuide()
    return
  }
  tourIndex.value += 1
  void activateTourStep()
}

onMounted(() => {
  const cached = sessionStorage.getItem(TOKEN_KEY)
  if (cached) { adminToken.value = cached; void loadData() }
  window.addEventListener('resize', scheduleTourMeasure)
  window.addEventListener('scroll', scheduleTourMeasure, true)
})

onBeforeUnmount(() => {
  clearTourTarget()
  window.removeEventListener('resize', scheduleTourMeasure)
  window.removeEventListener('scroll', scheduleTourMeasure, true)
  if (tourResizeFrame) cancelAnimationFrame(tourResizeFrame)
})
</script>

<template>
  <div class="mx-auto flex w-full max-w-[1180px] flex-col gap-6 pb-10">
    <header class="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end">
      <div class="min-w-0" data-tour="rag-intro">
        <div class="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground"><ShieldCheck class="size-3.5" /> Khu vực quản trị riêng</div>
        <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Quản lý kho tri thức RAG</h1>
        <p class="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Nạp giáo trình, lưu file gốc trên Cloudflare R2, lập chỉ mục vector và thử xem chatbot truy xuất được đoạn nào.</p>
      </div>
      <div v-if="unlocked" class="flex shrink-0 flex-wrap gap-2">
        <button type="button" class="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-primary/5 px-3 text-sm font-medium hover:bg-primary/10" @click="startGuide" data-tour-start><CircleHelp class="size-4" /> Hướng dẫn từng bước</button>
        <button type="button" class="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm hover:bg-muted disabled:opacity-50" :disabled="loading" @click="loadData(true)"><RefreshCw class="size-4" :class="loading ? 'animate-spin' : ''" /> Làm mới</button>
        <button type="button" class="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm hover:bg-muted" @click="lockPanel"><X class="size-4" /> Khóa</button>
      </div>
    </header>

    <section v-if="!unlocked" class="mx-auto w-full max-w-lg rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
      <div class="mb-4 grid size-12 place-items-center rounded-xl bg-muted"><KeyRound class="size-5" /></div>
      <h2 class="text-lg font-semibold">Xác thực quản trị</h2>
      <p class="mt-1 text-sm leading-6 text-muted-foreground">Nhập giá trị của <code class="rounded bg-muted px-1.5 py-0.5">NUXT_RAG_INGEST_TOKEN</code> đã cấu hình trên Vercel. Token chỉ được giữ trong session của tab trình duyệt và gửi trong header Authorization.</p>
      <form class="mt-5 flex flex-col gap-3" @submit.prevent="unlock">
        <label for="rag-admin-token" class="text-sm font-medium">Token quản trị</label>
        <input id="rag-admin-token" v-model="adminToken" type="password" autocomplete="current-password" spellcheck="false" class="min-h-11 w-full rounded-lg border bg-background px-3 font-mono text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" placeholder="Dán token quản trị…" />
        <button type="submit" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50" :disabled="loading"><LoaderCircle v-if="loading" class="size-4 animate-spin" /> Mở trang quản lý</button>
      </form>
      <p class="mt-4 text-xs leading-5 text-muted-foreground">Đây là lớp xác thực ứng dụng, không thay thế xác thực toàn trang. Khi có thể, hãy bảo vệ route này bằng Cloudflare Access hoặc Vercel Deployment Protection.</p>
    </section>

    <template v-else>
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" data-tour="rag-status">
        <div class="rounded-xl border bg-card p-4">
          <div class="flex items-center justify-between text-sm text-muted-foreground"><span>Upstash Vector</span><Database class="size-4" /></div>
          <div class="mt-3 flex items-center gap-2 text-sm font-semibold"><span class="size-2 rounded-full" :class="status?.services.vector ? 'bg-emerald-500' : 'bg-amber-500'" />{{ status?.services.vector ? 'Đã cấu hình' : 'Chưa cấu hình' }}</div>
          <p class="mt-1 text-xs text-muted-foreground">Lưu embedding và các đoạn tri thức.</p>
        </div>
        <div class="rounded-xl border bg-card p-4">
          <div class="flex items-center justify-between text-sm text-muted-foreground"><span>Cloudflare R2</span><Cloud class="size-4" /></div>
          <div class="mt-3 flex items-center gap-2 text-sm font-semibold"><span class="size-2 rounded-full" :class="status?.services.r2 ? 'bg-emerald-500' : 'bg-amber-500'" />{{ status?.services.r2 ? 'Đã cấu hình' : 'Chưa cấu hình' }}</div>
          <p class="mt-1 text-xs text-muted-foreground">Lưu file PDF/DOCX/TXT/Markdown gốc.</p>
        </div>
        <div class="rounded-xl border bg-card p-4">
          <div class="flex items-center justify-between text-sm text-muted-foreground"><span>Gemini Embedding</span><BookOpen class="size-4" /></div>
          <div class="mt-3 flex items-center gap-2 text-sm font-semibold"><span class="size-2 rounded-full" :class="status?.services.embeddings ? 'bg-emerald-500' : 'bg-amber-500'" />{{ status?.services.embeddings ? 'Đã cấu hình' : 'Chưa cấu hình' }}</div>
          <p class="mt-1 truncate text-xs text-muted-foreground">{{ status?.embeddingModel || 'Chưa chọn model' }}</p>
        </div>
        <div class="rounded-xl border bg-card p-4">
          <div class="flex items-center justify-between text-sm text-muted-foreground"><span>Tài liệu đã lập chỉ mục</span><FileText class="size-4" /></div>
          <div class="mt-3 text-2xl font-semibold tabular-nums">{{ status?.documentCount ?? documents.length }}</div>
          <p class="mt-1 text-xs text-muted-foreground">{{ listMode === 'r2-manifest' ? 'Danh mục lưu trên R2' : 'Suy ra từ Vector' }}</p>
        </div>
      </div>

      <div v-if="noticeText" class="flex items-start gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-3 text-sm text-emerald-800 dark:text-emerald-300"><CheckCircle2 class="mt-0.5 size-4 shrink-0" /><span>{{ noticeText }}</span><button type="button" class="ml-auto shrink-0" aria-label="Đóng thông báo" @click="noticeText = ''"><X class="size-4" /></button></div>
      <div v-if="errorText" class="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle class="mt-0.5 size-4 shrink-0" /><span>{{ errorText }}</span><button type="button" class="ml-auto shrink-0" aria-label="Đóng lỗi" @click="errorText = ''"><X class="size-4" /></button></div>

      <nav class="flex gap-1 overflow-x-auto rounded-xl border bg-muted/40 p-1" aria-label="Các phần quản lý RAG" data-tour="rag-tabs">
        <button v-for="tab in [{ id: 'documents', label: 'Tài liệu' }, { id: 'test', label: 'Kiểm thử truy xuất' }, { id: 'evaluation', label: 'Đánh giá & báo cáo' }, { id: 'setup', label: 'Cấu hình' }]" :key="tab.id" type="button" class="min-h-10 shrink-0 rounded-lg px-4 text-sm font-medium transition-colors" :data-tour="`rag-tab-${tab.id}`" :class="activeTab === tab.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'" @click="setTab(tab.id)">{{ tab.label }}</button>
      </nav>

      <section v-if="activeTab === 'documents'" class="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,.9fr)]">
        <div class="rounded-2xl border bg-card p-4 sm:p-5" data-tour="rag-upload-form">
          <div class="mb-5 flex items-start gap-3" data-tour="rag-upload-intro">
            <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-muted"><UploadCloud class="size-5" /></div>
            <div><h2 class="font-semibold">Nạp giáo trình hoặc tài liệu</h2><p class="mt-1 text-sm leading-5 text-muted-foreground">File gốc được tải trực tiếp lên R2 bằng URL có thời hạn; sau đó server trích xuất text và lập chỉ mục lên Vector.</p></div>
          </div>
          <div class="mb-4 flex rounded-lg border bg-muted/30 p-1" data-tour="rag-source-mode">
            <button type="button" class="min-h-9 flex-1 rounded-md px-3 text-sm" :class="sourceMode === 'file' ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground'" @click="sourceMode = 'file'">Tải file</button>
            <button type="button" class="min-h-9 flex-1 rounded-md px-3 text-sm" :class="sourceMode === 'text' ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground'" @click="sourceMode = 'text'">Dán văn bản</button>
          </div>
          <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-4" data-tour="rag-document-meta">
            <div>
              <label for="rag-title" class="mb-1.5 block text-sm font-medium">Tên tài liệu *</label>
              <input id="rag-title" v-model="title" maxlength="180" class="min-h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" placeholder="Ví dụ: Giáo trình Morse cơ bản — Chương 2" />
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label for="rag-id" class="mb-1.5 block text-sm font-medium">Mã tài liệu *</label>
                <input id="rag-id" v-model="documentId" maxlength="70" @input="manualDocumentId = true" class="min-h-10 w-full rounded-lg border bg-background px-3 font-mono text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" placeholder="giao-trinh-morse-chuong-2" />
                <p class="mt-1 text-[11px] text-muted-foreground">Giữ nguyên mã khi cập nhật tài liệu đã có.</p>
              </div>
              <div>
                <label for="rag-category" class="mb-1.5 block text-sm font-medium">Nhóm nội dung</label>
                <select id="rag-category" v-model="category" class="min-h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15">
                  <option value="curriculum">Giáo trình</option><option value="manip-technique">Thao tác manip</option><option value="morse-basics">Kiến thức Morse</option><option value="radio-procedure">Quy trình liên lạc</option><option value="app-guide">Hướng dẫn ứng dụng</option><option value="other">Khác</option>
                </select>
              </div>
            </div>
            <div>
              <label for="rag-source" class="mb-1.5 block text-sm font-medium">Nguồn / chương / số trang</label>
              <input id="rag-source" v-model="source" maxlength="300" class="min-h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" placeholder="Ví dụ: Giáo trình nội bộ, chương 2, trang 15–22" />
            </div>
            </div>
            <div data-tour="rag-content-input">
            <div v-if="sourceMode === 'file'" class="rounded-xl border border-dashed p-4">
              <label for="rag-file" class="flex cursor-pointer flex-col items-center gap-2 py-3 text-center">
                <span class="grid size-11 place-items-center rounded-full bg-muted"><FileText class="size-5" /></span>
                <span class="text-sm font-medium">{{ selectedFile ? selectedFile.name : 'Chọn PDF, DOCX, TXT hoặc Markdown' }}</span>
                <span class="text-xs text-muted-foreground">Tối đa {{ maxUploadMb }} MB · file gốc lưu riêng tư trên R2</span>
              </label>
              <input id="rag-file" ref="fileInput" type="file" accept=".pdf,.docx,.txt,.md,.markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" class="sr-only" @change="onFileChange" />
              <div v-if="selectedFile" class="mt-2 flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs"><span class="truncate">{{ formatBytes(selectedFile.size) }}</span><button type="button" class="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground" @click="clearSelectedFile"><X class="size-3.5" /> Bỏ file</button></div>
            </div>
            <div v-else>
              <div class="mb-1.5 flex justify-between gap-2"><label for="rag-text" class="text-sm font-medium">Nội dung đã trích xuất *</label><span class="text-xs tabular-nums text-muted-foreground">{{ rawText.length.toLocaleString('vi-VN') }} / {{ indexedCharactersLimit.toLocaleString('vi-VN') }}</span></div>
              <textarea id="rag-text" v-model="rawText" rows="9" :maxlength="indexedCharactersLimit" class="w-full resize-y rounded-lg border bg-background p-3 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" placeholder="Dán nội dung text/Markdown đã rà soát. Nên chia theo chương/mục để giữ ngữ cảnh…" />
            </div>
            </div>
            <div class="rounded-lg bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">Tài liệu dài tối đa {{ indexedCharactersLimit.toLocaleString('vi-VN') }} ký tự mỗi lần nạp trong bản hiện tại. PDF scan không có lớp văn bản cần OCR trước. Nội dung được đưa vào RAG như dữ liệu tham khảo, không phải lệnh hệ thống.</div>
            <button data-tour="rag-ingest-button" type="button" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50" :disabled="!readyToIngest || !status?.services.vector || !status?.services.embeddings || (sourceMode === 'file' && !status?.services.r2)" @click="ingestDocument"><LoaderCircle v-if="uploading" class="size-4 animate-spin" /><UploadCloud v-else class="size-4" />{{ uploading ? 'Đang nạp và lập chỉ mục…' : 'Nạp vào kho RAG' }}</button>
            <p v-if="!status?.services.vector || !status?.services.embeddings" class="text-xs text-amber-700 dark:text-amber-300">Cần cấu hình Gemini API key và Upstash Vector trước khi lập chỉ mục.</p>
            <p v-else-if="sourceMode === 'file' && !status?.services.r2" class="text-xs text-amber-700 dark:text-amber-300">Cần cấu hình R2 để tải file gốc trực tiếp.</p>
          </div>
        </div>

        <div class="rounded-2xl border bg-card p-4 sm:p-5" data-tour="rag-doc-list">
          <div class="mb-4 flex items-center justify-between gap-3"><div><h2 class="font-semibold">Tài liệu đã lập chỉ mục</h2><p class="mt-1 text-sm text-muted-foreground">Chọn lại cùng mã tài liệu để cập nhật phiên bản.</p></div><span class="rounded-full border px-2.5 py-1 text-xs tabular-nums">{{ documents.length }}</span></div>
          <div v-if="!documents.length" class="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center"><FileText class="size-8 text-muted-foreground/50" /><p class="text-sm font-medium">Chưa có tài liệu nào</p><p class="max-w-xs text-xs leading-5 text-muted-foreground">Nạp chương giáo trình đầu tiên. Các chunk sẽ được cập nhật vào kho vector sau khi xử lý thành công.</p></div>
          <div v-else class="flex flex-col divide-y">
            <article v-for="item in documents" :key="item.documentId" class="flex min-w-0 items-start gap-3 py-3 first:pt-0 last:pb-0">
              <div class="grid size-9 shrink-0 place-items-center rounded-lg bg-muted"><FileText class="size-4" /></div>
              <div class="min-w-0 flex-1">
                <h3 class="break-words text-sm font-medium">{{ item.title }}</h3>
                <p class="mt-1 break-words text-xs text-muted-foreground">{{ item.source || item.fileName || item.documentId }}</p>
                <div class="mt-2 flex flex-wrap gap-1.5"><span class="rounded border px-1.5 py-0.5 text-[10px]">{{ item.category }}</span><span class="rounded border px-1.5 py-0.5 text-[10px]">{{ item.chunks }} chunks</span><span v-if="item.fileSize" class="rounded border px-1.5 py-0.5 text-[10px]">{{ formatBytes(item.fileSize) }}</span></div>
                <p class="mt-1.5 text-[10px] text-muted-foreground">{{ formatDate(item.updatedAt) }} · <code>{{ item.documentId }}</code></p>
              </div>
              <button type="button" class="grid size-9 shrink-0 place-items-center rounded-lg border text-muted-foreground hover:border-destructive/40 hover:text-destructive disabled:opacity-40" :disabled="deletingId === item.documentId" :aria-label="`Xóa ${item.title}`" title="Xóa tài liệu" @click="deleteDocument(item)"><LoaderCircle v-if="deletingId === item.documentId" class="size-4 animate-spin" /><Trash2 v-else class="size-4" /></button>
            </article>
          </div>
        </div>
      </section>

      <section v-else-if="activeTab === 'test'" class="grid items-start gap-5 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
        <div class="rounded-2xl border bg-card p-4 sm:p-5" data-tour="rag-test-form">
          <div class="mb-4 grid size-10 place-items-center rounded-xl bg-muted"><Search class="size-5" /></div>
          <h2 class="font-semibold">Thử truy xuất RAG</h2>
          <p class="mt-1 text-sm leading-6 text-muted-foreground">Nhập một câu hỏi giống người học. Xem đoạn nào được tìm thấy trước khi đánh giá câu trả lời chatbot.</p>
          <form class="mt-4 flex flex-col gap-3" @submit.prevent="runSearch">
            <label for="rag-test-query" class="text-sm font-medium">Câu hỏi kiểm thử</label>
            <textarea id="rag-test-query" v-model="testQuery" rows="4" maxlength="1200" class="w-full resize-y rounded-lg border bg-background p-3 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" placeholder="Ví dụ: Vì sao khi dùng manip cần giữ cổ tay trung tính?" />
            <button type="submit" class="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium hover:bg-muted disabled:opacity-50" :disabled="!testQuery.trim() || searching"><LoaderCircle v-if="searching" class="size-4 animate-spin" /><Search v-else class="size-4" />Tìm đoạn phù hợp</button>
          </form>
          <p v-if="searchMode" class="mt-3 text-xs text-muted-foreground">Chế độ truy xuất: <code>{{ searchMode }}</code></p><p class="mt-2 text-xs leading-5 text-muted-foreground">Điểm hạng đã hợp nhất bằng RRF chỉ dùng để sắp xếp kết quả; không phải xác suất đúng hoặc độ tin cậy của câu trả lời AI.</p>
        </div>
        <div class="flex flex-col gap-3" data-tour="rag-test-results">
          <div v-if="!searchResults.length" class="rounded-2xl border border-dashed p-8 text-center"><Search class="mx-auto size-8 text-muted-foreground/50" /><p class="mt-2 text-sm text-muted-foreground">Kết quả truy xuất sẽ hiển thị tại đây.</p></div>
          <article v-for="(item, index) in searchResults" :key="item.id || `${item.title}-${index}`" class="rounded-xl border bg-card p-4">
            <div class="flex flex-wrap items-start justify-between gap-2"><div class="min-w-0"><span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Nguồn {{ index + 1 }} · {{ item.category }}</span><h3 class="mt-1 font-semibold">{{ item.title }}</h3><p class="mt-1 text-xs text-muted-foreground">{{ item.source }}</p></div><span class="shrink-0 rounded-full border px-2 py-1 text-xs tabular-nums">Điểm RRF {{ Number(item.score).toFixed(3) }}</span></div>
            <p class="mt-3 whitespace-pre-wrap text-sm leading-6">{{ item.content }}</p>
          </article>
        </div>
      </section>

      <section v-else-if="activeTab === 'evaluation'" class="flex flex-col gap-5">
        <div class="rounded-2xl border bg-card p-4 sm:p-5">
          <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h2 class="text-lg font-semibold">Đánh giá chất lượng truy xuất RAG</h2>
              <p class="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">Chạy cùng một bộ câu hỏi qua hệ thống tìm kiếm, đối chiếu các đoạn nhận được với nhãn kỳ vọng và xuất dữ liệu để đưa vào báo cáo. Mặc định có 10 ca kiểm thử nền tảng. K bên phải là thiết lập cho lần chạy tiếp theo; báo cáo đã có sẽ giữ K của lần chạy đó.</p>
            </div>
            <label class="flex shrink-0 items-center gap-2 text-sm">Số kết quả K
              <select v-model.number="evaluationTopK" class="min-h-10 rounded-lg border bg-background px-3" :disabled="evaluationRunning"><option :value="3">3</option><option :value="5">5</option><option :value="8">8</option></select>
            </label>
          </div>
          <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article class="rounded-xl border p-3"><p class="text-xs text-muted-foreground">Hit@{{ evaluationSummary?.topK ?? evaluationTopK }}</p><p class="mt-1 text-2xl font-semibold tabular-nums">{{ evaluationSummary?.successfulCaseCount ? `${evaluationSummary.hitRatePercent}%` : '—' }}</p><p class="mt-1 text-xs leading-5 text-muted-foreground">Tỷ lệ câu chạy thành công có ít nhất một đoạn khớp nhãn trong Top {{ evaluationSummary?.topK ?? evaluationTopK }}.</p></article>
            <article class="rounded-xl border p-3"><p class="text-xs text-muted-foreground">Precision@{{ evaluationSummary?.topK ?? evaluationTopK }}</p><p class="mt-1 text-2xl font-semibold tabular-nums">{{ evaluationSummary?.successfulCaseCount ? `${evaluationSummary.precisionAtKPercent}%` : '—' }}</p><p class="mt-1 text-xs leading-5 text-muted-foreground">Tỷ lệ vị trí kết quả được nhãn xác nhận phù hợp trên K vị trí mỗi câu chạy thành công.</p></article>
            <article class="rounded-xl border p-3"><p class="text-xs text-muted-foreground">MRR@{{ evaluationSummary?.topK ?? evaluationTopK }}</p><p class="mt-1 text-2xl font-semibold tabular-nums">{{ evaluationSummary?.successfulCaseCount ? `${evaluationSummary.mrrAtKPercent}%` : '—' }}</p><p class="mt-1 text-xs leading-5 text-muted-foreground">Đo đoạn phù hợp đầu tiên đứng gần đầu danh sách đến mức nào.</p></article>
            <article class="rounded-xl border p-3"><p class="text-xs text-muted-foreground">Thời gian truy xuất trung bình</p><p class="mt-1 text-2xl font-semibold tabular-nums">{{ evaluationSummary?.successfulCaseCount ? `${evaluationSummary.meanLatencyMs.toLocaleString('vi-VN')} ms` : '—' }}</p><p class="mt-1 text-xs leading-5 text-muted-foreground">Tính cả mạng và embedding; chỉ tính câu chạy thành công.</p></article>
          </div>
          <div class="mt-4 rounded-xl border border-amber-600/25 bg-amber-500/5 p-3 text-sm leading-6">
            <p class="font-semibold">Lưu ý khi viết báo cáo</p>
            <p class="mt-1 text-muted-foreground">Các chỉ số ở đây đo khả năng truy xuất đoạn tài liệu theo nhãn do bạn khai báo. Chúng <b>không phải</b> một phần trăm duy nhất chứng minh câu trả lời cuối cùng của AI đúng. Để báo cáo đầy đủ, cần kiểm tra thủ công một mẫu câu trả lời xem có bám nguồn, đúng nội dung và biết thừa nhận thiếu căn cứ không.</p>
          </div>
        </div>

        <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
          <section class="rounded-2xl border bg-card p-4 sm:p-5">
            <h3 class="font-semibold">1. Bộ câu hỏi và nhãn kỳ vọng</h3>
            <p class="mt-1 text-sm leading-6 text-muted-foreground">Mỗi câu hỏi có <code>expectedGroups</code>: hệ thống xem nội dung của một kết quả là phù hợp nếu tất cả cụm từ trong ít nhất một nhóm xuất hiện trong phần văn bản của cùng kết quả. Các nhóm là lựa chọn OR; các cụm từ bên trong một nhóm là AND. Hãy sửa nhãn dựa trên tài liệu thật của bạn.</p>
            <label for="rag-eval-json" class="mb-1.5 mt-4 block text-sm font-medium">Bộ kiểm thử JSON · {{ evaluationCaseCount }} câu</label>
            <textarea id="rag-eval-json" v-model="evaluationJson" rows="22" spellcheck="false" class="w-full resize-y rounded-lg border bg-background p-3 font-mono text-xs leading-5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" :disabled="evaluationRunning" />
            <p v-if="evaluationInputError" class="mt-2 text-sm text-destructive">{{ evaluationInputError }}</p>
            <div class="mt-3 flex flex-wrap gap-2">
              <button type="button" class="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50" :disabled="evaluationRunning || !unlocked" @click="runEvaluation"><LoaderCircle v-if="evaluationRunning" class="size-4 animate-spin" /><Search v-else class="size-4" />{{ evaluationRunning ? `Đang chạy ${evaluationProgress.done}/${evaluationProgress.total}…` : 'Chạy đánh giá' }}</button>
              <button type="button" class="min-h-10 rounded-lg border px-3 text-sm hover:bg-muted disabled:opacity-50" :disabled="evaluationRunning" @click="evaluationJson = JSON.stringify(DEFAULT_RAG_EVALUATION_CASES, null, 2); evaluationInputError = ''">Khôi phục bộ mẫu</button>
            </div>
            <div class="mt-4 rounded-lg bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">
              <b class="text-foreground">Ví dụ nhãn:</b> <code>[["Farnsworth", "khoảng cách"], ["Farnsworth", "phần tử"]]</code>. Một đoạn đạt nhãn khi chứa cả “Farnsworth” và “khoảng cách”, hoặc chứa cả “Farnsworth” và “phần tử”. Tránh dùng từ đơn quá ngắn như A, T vì có thể khớp nhầm.
            </div>
          </section>

          <section class="flex flex-col gap-4">
            <div class="rounded-2xl border bg-card p-4 sm:p-5">
              <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div><h3 class="font-semibold">2. Kết quả chạy</h3><p class="mt-1 text-xs text-muted-foreground">{{ evaluationCreatedAt ? `Chạy lúc ${formatDate(evaluationCreatedAt)}` : 'Chưa có lần chạy nào trong phiên này.' }}</p></div>
                <div v-if="evaluationSummary" class="flex flex-wrap gap-2">
                  <button type="button" class="min-h-9 rounded-lg border px-3 text-xs font-medium hover:bg-muted" @click="exportEvaluationMarkdown">Tải báo cáo Markdown</button>
                  <button type="button" class="min-h-9 rounded-lg border px-3 text-xs font-medium hover:bg-muted" @click="exportEvaluationCsv">Tải CSV</button>
                  <button type="button" class="min-h-9 rounded-lg border px-3 text-xs font-medium hover:bg-muted" @click="exportEvaluationJson">Tải JSON</button>
                </div>
              </div>
              <div v-if="evaluationRunning" class="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-primary transition-[width]" :style="{ width: `${evaluationProgress.total ? evaluationProgress.done / evaluationProgress.total * 100 : 0}%` }" /></div>
              <div v-if="evaluationNotice" class="mt-3 rounded-lg border p-3 text-sm leading-5" :class="evaluationSummary?.errorCount ? 'border-amber-600/25 bg-amber-500/5' : 'border-emerald-600/25 bg-emerald-500/5'">{{ evaluationNotice }}</div>
              <div v-if="evaluationSummary" class="mt-4 grid gap-2 sm:grid-cols-3">
                <div class="rounded-lg border p-3"><p class="text-xs text-muted-foreground">Có bằng chứng phù hợp</p><p class="mt-1 text-xl font-semibold">{{ evaluationSummary.casesWithRelevantResult }}/{{ evaluationSummary.successfulCaseCount }}</p><p class="mt-1 text-xs text-muted-foreground">{{ evaluationSummary.errorCount }} câu lỗi không tính vào chỉ số</p></div>
                <div class="rounded-lg border p-3"><p class="text-xs text-muted-foreground">Không có kết quả</p><p class="mt-1 text-xl font-semibold">{{ evaluationSummary.successfulCaseCount ? `${evaluationSummary.emptyResultPercent}%` : '—' }}</p></div>
                <div class="rounded-lg border p-3"><p class="text-xs text-muted-foreground">Kết quả khớp nhãn trong Top K</p><p class="mt-1 text-xl font-semibold">{{ evaluationSummary.relevantResultCount }}</p></div>
              </div>
              <p class="mt-3 text-xs leading-5 text-muted-foreground">Chế độ truy xuất trong lần chạy: <span v-if="evaluationSummary" v-for="(count, mode) in evaluationSummary.modeCounts" :key="mode" class="mr-2 inline-block rounded border px-1.5 py-0.5"><code>{{ mode }}</code> × {{ count }}</span><span v-else>chưa có dữ liệu.</span></p>
            </div>

            <div class="flex flex-col gap-3">
              <div v-if="!evaluationRuns.length" class="rounded-2xl border border-dashed p-8 text-center"><FileText class="mx-auto size-8 text-muted-foreground/50" /><p class="mt-2 font-medium">Chưa có báo cáo</p><p class="mt-1 text-sm leading-6 text-muted-foreground">Chạy bộ kiểm thử để lấy chỉ số và tải báo cáo. Không nên dùng kết quả một vài câu làm kết luận cuối cùng.</p></div>
              <article v-for="run in evaluationRuns" :key="run.id" class="rounded-xl border bg-card p-4">
                <div class="flex flex-wrap items-start justify-between gap-2"><div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><span class="rounded border px-1.5 py-0.5 text-[10px] font-mono">{{ run.id }}</span><span class="text-xs" :class="run.error ? 'text-destructive' : getFirstRelevantRank(run) ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'">{{ run.error ? 'Lỗi truy vấn — chưa có kết quả đánh giá' : getFirstRelevantRank(run) ? `Khớp nhãn ở hạng ${getFirstRelevantRank(run)}` : 'Chưa tìm thấy đoạn khớp nhãn' }}</span></div><h4 class="mt-2 text-sm font-medium leading-5">{{ run.query }}</h4><p class="mt-1 text-xs leading-5 text-muted-foreground">{{ run.reason }}</p></div><span class="shrink-0 rounded-full border px-2 py-1 text-xs tabular-nums">{{ run.durationMs }} ms trình duyệt<span v-if="run.serverDurationMs !== undefined"> · {{ run.serverDurationMs }} ms server</span></span></div>
                <p v-if="run.error" class="mt-2 text-xs text-destructive">{{ run.error }}</p>
                <div v-if="run.results[0]" class="mt-3 rounded-lg bg-muted/40 p-3"><p class="text-xs font-semibold">Kết quả đầu tiên: {{ run.results[0].title }}</p><p class="mt-1 text-xs leading-5 text-muted-foreground">{{ run.results[0].source }} · điểm RRF {{ run.results[0].score.toFixed(3) }} · {{ run.results[0].retrievalSources?.join(' + ') || 'không rõ tín hiệu' }}<template v-if="run.diagnostics"> · {{ run.diagnostics.candidateCount }} ứng viên · vector {{ run.diagnostics.vectorStatus }}</template></p></div>
              </article>
            </div>
          </section>
        </div>
      </section>

      <section v-else-if="activeTab === 'setup'" class="grid gap-5 lg:grid-cols-2">
        <div class="rounded-2xl border bg-card p-4 sm:p-5" data-tour="rag-setup-config">
          <h2 class="font-semibold">Cấu hình Vercel</h2><p class="mt-1 text-sm leading-6 text-muted-foreground">Tất cả secret phải nằm ở server-side Environment Variables, không được đặt dưới tiền tố PUBLIC.</p>
          <div class="mt-4 overflow-hidden rounded-lg border text-sm">
            <div v-for="item in [
              { key: 'NUXT_GEMINI_API_KEY', ready: status?.services.embeddings, desc: 'Tạo embedding tài liệu và phản hồi demo' },
              { key: 'NUXT_UPSTASH_VECTOR_REST_URL', ready: status?.services.vector, desc: 'Endpoint của index vector 768 chiều, cosine' },
              { key: 'NUXT_UPSTASH_VECTOR_REST_TOKEN', ready: status?.services.vector, desc: 'Token truy cập Upstash Vector' },
              { key: 'NUXT_RAG_INGEST_TOKEN', ready: true, desc: 'Token quản trị đang dùng để xác thực' },
              { key: 'NUXT_R2_ACCOUNT_ID', ready: status?.services.r2, desc: 'Cloudflare Account ID' },
              { key: 'NUXT_R2_ACCESS_KEY_ID', ready: status?.services.r2, desc: 'R2 S3 Access Key ID' },
              { key: 'NUXT_R2_SECRET_ACCESS_KEY', ready: status?.services.r2, desc: 'R2 S3 Secret Access Key' },
              { key: 'NUXT_R2_BUCKET_NAME', ready: status?.services.r2, desc: 'Tên bucket riêng tư' },
            ]" :key="item.key" class="flex items-start gap-3 border-b p-3 last:border-b-0"><component :is="item.ready ? CheckCircle2 : AlertCircle" class="mt-0.5 size-4 shrink-0" :class="item.ready ? 'text-emerald-600' : 'text-amber-600'" /><div class="min-w-0"><code class="break-all text-xs font-semibold">{{ item.key }}</code><p class="mt-1 text-xs leading-5 text-muted-foreground">{{ item.desc }}</p></div></div>
          </div>
        </div>
        <div class="rounded-2xl border bg-card p-4 sm:p-5" data-tour="rag-setup-cors">
          <h2 class="font-semibold">Cấu hình CORS cho R2</h2>
          <p class="mt-1 text-sm leading-6 text-muted-foreground">Vào Cloudflare → R2 → bucket → Settings → CORS Policy. Cho phép domain production và localhost khi phát triển.</p>
          <pre class="mt-4 overflow-x-auto rounded-xl bg-muted p-3 text-xs leading-5"><code>{{ JSON.stringify([{ AllowedOrigins: ['https://YOUR-DOMAIN.vercel.app', 'http://localhost:3000'], AllowedMethods: ['PUT', 'GET', 'HEAD'], AllowedHeaders: ['content-type'], ExposeHeaders: ['ETag'], MaxAgeSeconds: 3600 }], null, 2) }}</code></pre>
          <div class="mt-4 rounded-lg border p-3 text-xs leading-5 text-muted-foreground"><b class="text-foreground">Quan trọng</b><br />Bucket nên để private. Token R2 chỉ cấp Object Read & Write cho bucket này. URL upload ký sẵn có hạn 5 phút; file upload trực tiếp tới R2 không đi qua body của Vercel Function.</div>
          <p class="mt-3 text-xs leading-5 text-muted-foreground">Mỗi lần nạp hiện giới hạn 15 MB file gốc, 120 trang PDF và 22.000 ký tự trích xuất để tránh vượt thời gian xử lý serverless. PDF scan cần OCR ở bước riêng; tài liệu dài nên tách theo chương.</p>
        </div>
      </section>
    </template>

    <Teleport to="body">
      <div v-if="tourActive" class="rag-tour-layer" @keydown.esc.stop.prevent="finishGuide">
        <svg class="rag-tour-scrim" :viewBox="`0 0 ${tourViewport.width} ${tourViewport.height}`" preserveAspectRatio="none" aria-hidden="true">
          <path :d="tourMaskPath" fill="rgba(8, 12, 24, .76)" fill-rule="evenodd" />
        </svg>
        <section ref="tourPanel" class="rag-tour-card" role="dialog" aria-modal="true" aria-labelledby="rag-tour-title" tabindex="-1" :style="{ top: `${tourPanelTop}px`, left: `${tourPanelLeft}px`, width: `${tourPanelWidth}px` }">
          <div class="flex items-start gap-3">
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><CircleHelp class="size-5" /></span>
            <div class="min-w-0 flex-1">
              <div class="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{{ tourIndex === 0 ? 'Giới thiệu' : `Bước ${tourIndex}` }} · {{ tourIndex + 1 }}/{{ ragTourSteps.length }}</div>
              <h2 id="rag-tour-title" class="text-base font-semibold leading-6">{{ activeTourStep?.title }}</h2>
            </div>
            <button type="button" class="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Đóng hướng dẫn" @click="finishGuide"><X class="size-4" /></button>
          </div>
          <p class="mt-3 text-sm leading-6 text-muted-foreground">{{ activeTourStep?.description }}</p>
          <div class="mt-4 h-1.5 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-primary transition-[width] duration-200" :style="{ width: `${((tourIndex + 1) / ragTourSteps.length) * 100}%` }" /></div>
          <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button type="button" class="min-h-9 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" @click="finishGuide">Bỏ qua</button>
            <div class="flex items-center gap-2">
              <button type="button" class="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40" :disabled="tourIndex === 0" @click="previousGuideStep"><ArrowLeft class="size-3.5" /> Quay lại</button>
              <button type="button" class="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90" @click="nextGuideStep">{{ tourIndex === ragTourSteps.length - 1 ? 'Hoàn tất' : 'Tiếp theo' }}<ArrowRight v-if="tourIndex < ragTourSteps.length - 1" class="size-3.5" /></button>
            </div>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<style>
.rag-tour-target {
  position: relative !important;
  outline: 3px solid #60a5fa !important;
  outline-offset: 5px !important;
  box-shadow: 0 0 0 9px rgba(96, 165, 250, .2) !important;
  border-radius: 12px;
}
.rag-tour-layer { position: fixed; inset: 0; z-index: 19990; pointer-events: none; }
.rag-tour-scrim { position: fixed; inset: 0; z-index: 0; width: 100%; height: 100%; pointer-events: auto; }
.rag-tour-card {
  position: fixed; z-index: 2; width: min(440px, calc(100vw - 28px));
  max-height: calc(100vh - 24px); overflow-y: auto; transform: none;
  border: 1px solid var(--border); border-radius: 18px; padding: 16px;
  background: hsl(var(--card)); color: hsl(var(--card-foreground)); border-color: hsl(var(--border));
  box-shadow: 0 22px 70px rgba(0, 0, 0, .32); pointer-events: auto;
}
@media (max-width: 480px) {
  .rag-tour-card { padding: 14px; border-radius: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .rag-tour-target { scroll-behavior: auto; }
}
</style>
