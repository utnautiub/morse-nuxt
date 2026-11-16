import test from 'node:test'
import assert from 'node:assert/strict'
import { chunkKnowledgeText, formatKnowledgeContext, fuseKnowledgeRankings, retrieveKnowledge, retrieveKnowledgeDetailed } from '../../server/utils/rag'
import { buildContextualRagQuery } from '../../app/utils/rag-query'
import { calculateRagEvaluationSummary, DEFAULT_RAG_EVALUATION_CASES, getFirstRelevantRank, isRagEvaluationRelevant, type RagEvaluationRun } from '../../app/utils/rag-evaluation'

test('RAG retrieval lõi tìm đúng nguồn cho câu hỏi về tư thế/manip', async () => {
  const results = await retrieveKnowledge('Tôi nên cầm manip và đặt cổ tay như thế nào?', {})
  assert.ok(results.length > 0)
  assert.ok(results.some(item => /manip/i.test(item.title) || /manip/i.test(item.content)))
  assert.match(formatKnowledgeContext(results), /Nguồn 1|Nguồn 2/)
})

test('RAG retrieval tìm được chức năng ứng dụng', async () => {
  const results = await retrieveKnowledge('Morse Personal có những trang luyện tập và tính năng offline nào?', {})
  assert.ok(results.some(item => /chức năng/i.test(item.title) || /offline/i.test(item.content)))
})

test('chunking giữ nội dung và tạo overlap', () => {
  const text = `${'A'.repeat(950)}\n\n${'B'.repeat(950)}\n\n${'C'.repeat(950)}`
  const chunks = chunkKnowledgeText(text, 800, 120)
  assert.ok(chunks.length >= 3)
  assert.ok(chunks.every(chunk => chunk.length > 0 && chunk.length <= 900))
  assert.ok(chunks.join('').includes('A'))
  assert.ok(chunks.join('').includes('C'))
})


test('truy xuất có chẩn đoán rõ chế độ và không biến điểm hạng thành độ tin cậy', async () => {
  const response = await retrieveKnowledgeDetailed('Farnsworth làm thay đổi khoảng cách ra sao?', {}, 5)
  assert.ok(response.results.length > 0)
  assert.equal(response.diagnostics.mode, 'keyword-only')
  assert.equal(response.diagnostics.scoreMeaning, 'normalized-rrf-ranking-not-confidence')
  assert.ok(response.results.every(item => item.score >= 0 && item.score <= 1))
})

test('RRF ưu tiên đoạn có thứ hạng tốt đồng thời từ vector và từ khóa', () => {
  const semantic = [
    { id: 'v1', title: 'Đúng', source: 'S', category: 'c', content: 'quy tắc thời gian morse chấm gạch', score: 0.58, semanticScore: 0.58, retrievalSources: ['semantic'] as Array<'semantic'> },
    { id: 'v2', title: 'Khác', source: 'S', category: 'c', content: 'một đoạn khác không trùng', score: 0.51, semanticScore: 0.51, retrievalSources: ['semantic'] as Array<'semantic'> },
  ]
  const keyword = [
    { id: 'k1', title: 'Đúng', source: 'S', category: 'c', content: 'quy tắc thời gian morse chấm gạch', score: 0.4, keywordScore: 0.4, retrievalSources: ['keyword'] as Array<'keyword'> },
    { id: 'k2', title: 'Khác từ khóa', source: 'S', category: 'c', content: 'một đoạn có từ khóa nhưng không trùng', score: 0.3, keywordScore: 0.3, retrievalSources: ['keyword'] as Array<'keyword'> },
  ]
  const fused = fuseKnowledgeRankings(semantic, keyword, 5)
  assert.equal(fused[0]?.title, 'Đúng')
  assert.equal(fused[0]?.score, 1)
  assert.deepEqual(fused[0]?.retrievalSources?.sort(), ['keyword', 'semantic'])
})

test('câu hỏi nối tiếp được bổ sung ngữ cảnh trước đó vào truy vấn RAG', () => {
  assert.equal(buildContextualRagQuery('Thế còn luyện thế nào?', 'Vì sao K dễ nhầm với R?'), 'Chủ đề/câu hỏi trước: Vì sao K dễ nhầm với R?\nCâu hỏi tiếp theo hiện tại: Thế còn luyện thế nào?')
  assert.equal(buildContextualRagQuery('Morse là gì?', 'Vì sao K dễ nhầm với R?'), 'Morse là gì?')
  assert.equal(buildContextualRagQuery('Hãy giải thích quy tắc thời gian Morse một cách đầy đủ.'), 'Hãy giải thích quy tắc thời gian Morse một cách đầy đủ.')
})

test('bộ nhãn đánh giá nhận diện cụm từ theo nhóm AND/OR và tính Hit/MRR/Precision', () => {
  assert.ok(isRagEvaluationRelevant('Farnsworth thay đổi khoảng cách giữa các ký tự và từ.', [['Farnsworth', 'khoảng cách'], ['Farnsworth', 'phần tử']]))
  assert.ok(!isRagEvaluationRelevant('Farnsworth chỉ nói về âm sắc.', [['Farnsworth', 'khoảng cách']]))
  const testCase = DEFAULT_RAG_EVALUATION_CASES.find(item => item.id === 'farnsworth')!
  const runs: RagEvaluationRun[] = [{
    ...testCase,
    results: [
      { title: 'Đoạn không liên quan', source: 's', category: 'c', content: 'thông tin khác', score: 0.6 },
      { title: 'Farnsworth', source: 's', category: 'c', content: 'Farnsworth thay đổi khoảng cách giữa các ký tự', score: 0.5 },
    ],
    mode: 'hybrid-rrf', durationMs: 100,
  }]
  assert.equal(getFirstRelevantRank(runs[0]!), 2)
  const summary = calculateRagEvaluationSummary(runs, 5)
  assert.equal(summary.hitRatePercent, 100)
  assert.equal(summary.mrrAtKPercent, 50)
  assert.equal(summary.meanLatencyMs, 100)
})


test('bộ đánh giá không tính lỗi mạng như kết quả truy xuất thất bại', () => {
  const testCase = DEFAULT_RAG_EVALUATION_CASES.find(item => item.id === 'time-rules')!
  const runs: RagEvaluationRun[] = [
    { ...testCase, results: [{ title: 'Quy tắc thời gian mã Morse', source: 'core', category: 'morse-basics', content: 'Quy tắc thời gian Morse chấm dài một đơn vị', score: 1 }], mode: 'keyword-only', durationMs: 120 },
    { ...testCase, results: [], mode: 'error', durationMs: 5000, error: 'network unavailable' },
  ]
  const summary = calculateRagEvaluationSummary(runs, 5)
  assert.equal(summary.caseCount, 2)
  assert.equal(summary.successfulCaseCount, 1)
  assert.equal(summary.errorCount, 1)
  assert.equal(summary.hitRatePercent, 100)
  assert.equal(summary.meanLatencyMs, 120)
})


test('10 câu kiểm thử mặc định có thể tìm thấy ít nhất một đoạn phù hợp trong kho lõi', async () => {
  for (const testCase of DEFAULT_RAG_EVALUATION_CASES) {
    const results = await retrieveKnowledge(testCase.query, {}, 5)
    assert.ok(getFirstRelevantRank({ results, expectedGroups: testCase.expectedGroups }) !== null, `Không tìm thấy đoạn phù hợp cho ca ${testCase.id}`)
  }
})

test('câu hỏi ngoài chủ đề không kéo về đoạn tài liệu không liên quan', async () => {
  for (const query of ['Thời tiết hôm nay ở Hà Nội thế nào?', 'Giá bitcoin hôm nay']) {
    const response = await retrieveKnowledgeDetailed(query, {}, 5)
    assert.equal(response.results.length, 0, `${query} → ${response.results.map(item => item.id).join(', ')}`)
    assert.equal(response.diagnostics.mode, 'no-results')
  }
})
