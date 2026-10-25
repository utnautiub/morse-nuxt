import { createError, defineEventHandler, setResponseHeader } from 'h3'
import { getRagConfig, getR2Config, requireRagAdmin, type RagDocumentManifest } from '../../../utils/rag-admin'
import { isR2Configured, r2GetText, r2ListKeys } from '../../../utils/r2'

interface VectorListRow { id?: string; metadata?: Record<string, unknown> }

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  requireRagAdmin(event)
  const r2 = getR2Config(event)
  if (isR2Configured(r2)) {
    const keys = await r2ListKeys(r2, 'morse-rag/manifests/', 500)
    const docs: RagDocumentManifest[] = []
    for (let i = 0; i < keys.length; i += 5) {
      const rows = await Promise.all(keys.slice(i, i + 5).map(async item => {
        const raw = await r2GetText(r2, item.key)
        if (!raw) return null
        try {
          const parsed = JSON.parse(raw) as RagDocumentManifest
          if (!parsed.documentId || !parsed.title || !parsed.originalKey) return null
          return parsed
        } catch { return null }
      }))
      docs.push(...rows.filter((item): item is RagDocumentManifest => Boolean(item)))
    }
    const manifestIds = new Set(docs.map(item => item.documentId))
    // Also show legacy documents ingested before the R2 manifest catalog existed.
    const config = getRagConfig(event)
    if (config.upstashVectorRestUrl && config.upstashVectorRestToken) {
      const legacy = await listVectorDocuments(config)
      for (const item of legacy) if (!manifestIds.has(item.documentId)) docs.push(item)
    }
    return { documents: docs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), mode: 'r2-manifest' }
  }

  const config = getRagConfig(event)
  if (!config.upstashVectorRestUrl || !config.upstashVectorRestToken) {
    throw createError({ statusCode: 503, statusMessage: 'Cần cấu hình Cloudflare R2 hoặc Upstash Vector để liệt kê tài liệu.' })
  }
  return { documents: await listVectorDocuments(config), mode: 'vector-only' }
})

async function listVectorDocuments(config: ReturnType<typeof getRagConfig>): Promise<RagDocumentManifest[]> {
  const url = config.upstashVectorRestUrl.replace(/\/+$/, '')
  let cursor = '0'
  const unique = new Map<string, RagDocumentManifest>()
  for (let page = 0; page < 10; page++) {
    const response = await $fetch<{ result?: { nextCursor?: string; vectors?: VectorListRow[] }; error?: string }>(`${url}/range`, {
      method: 'POST', headers: { Authorization: `Bearer ${config.upstashVectorRestToken}` },
      body: { cursor, limit: 100, prefix: 'curriculum:', includeMetadata: true }, timeout: 8000,
    })
    const rows = response.result?.vectors || []
    for (const row of rows) {
      const meta = row.metadata || {}
      const id = String(meta.documentId || row.id || '').replace(/^curriculum:/, '').split(':')[0]
      if (!id || unique.has(id)) continue
      unique.set(id, {
        documentId: id,
        title: String(meta.title || id),
        source: String(meta.source || ''),
        category: String(meta.category || 'curriculum'),
        fileName: '', contentType: 'application/x-vector-only', originalKey: '', fileSize: 0,
        chunks: Number(meta.chunkCount || 0), updatedAt: String(meta.updatedAt || ''), status: 'indexed',
      })
    }
    const next = String(response.result?.nextCursor || '')
    if (!next || next === cursor) break
    cursor = next
  }
  return [...unique.values()]
}
