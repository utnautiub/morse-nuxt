import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { upsertKnowledgeDocument } from '../../../utils/rag'
import {
  getR2Config, getRagConfig, ragObjectPrefix, readRagManifest, requireRagAdmin,
  safeRagDocumentId, safeRagFileName, writeRagManifest,
} from '../../../utils/rag-admin'
import { isR2Configured, r2Delete, r2Put } from '../../../utils/r2'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  requireRagAdmin(event)
  const body = await readBody<{ documentId?: unknown; title?: unknown; source?: unknown; category?: unknown; text?: unknown }>(event)
  if (!body || JSON.stringify(body).length > 90_000) throw createError({ statusCode: 413, statusMessage: 'Dữ liệu quá lớn cho một lần nạp.' })
  const documentId = safeRagDocumentId(body.documentId)
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : ''
  const source = typeof body.source === 'string' ? body.source.trim().slice(0, 300) : title
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 80) : 'curriculum'
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  if (!documentId || !title || !text) throw createError({ statusCode: 400, statusMessage: 'Cần mã tài liệu, tiêu đề và nội dung văn bản.' })
  if (text.length > 22_000) throw createError({ statusCode: 413, statusMessage: 'Giới hạn hiện tại là 22.000 ký tự mỗi lần nạp. Hãy tách theo chương/mục.' })
  const config = getRagConfig(event)
  const r2 = getR2Config(event)
  const oldManifest = isR2Configured(r2) ? await readRagManifest(r2, documentId) : null
  try {
    const indexed = await upsertKnowledgeDocument({ title, source, category, documentId, text }, config)
    let manifest = null
    if (isR2Configured(r2)) {
      const fileName = `${documentId}.md`
      const objectKey = `${ragObjectPrefix(documentId)}${Date.now()}-${safeRagFileName(fileName)}`
      await r2Put(r2, objectKey, text, 'text/markdown; charset=utf-8')
      manifest = {
        documentId: indexed.documentId, title, source, category, fileName,
        contentType: 'text/markdown', originalKey: objectKey, fileSize: Buffer.byteLength(text, 'utf8'),
        chunks: indexed.chunks, updatedAt: new Date().toISOString(), status: 'indexed' as const,
      }
      await writeRagManifest(r2, manifest)
      if (oldManifest?.originalKey && oldManifest.originalKey !== objectKey) await r2Delete(r2, oldManifest.originalKey).catch(() => undefined)
    }
    return { ok: true, documentId: indexed.documentId, chunks: indexed.chunks, deletedOldChunks: indexed.deletedOldChunks, manifest }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Nạp văn bản thất bại'
    if (/not configured/i.test(message)) throw createError({ statusCode: 503, statusMessage: 'Cần cấu hình Gemini embedding và Upstash Vector.' })
    if (/too large|empty|Invalid/i.test(message)) throw createError({ statusCode: 400, statusMessage: message })
    console.error('[morse-rag] text ingestion failed', message)
    throw createError({ statusCode: 502, statusMessage: 'Không thể nạp văn bản vào RAG. Kiểm tra cấu hình kho vector và R2.' })
  }
})
