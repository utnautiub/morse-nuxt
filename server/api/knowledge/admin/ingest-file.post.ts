import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { upsertKnowledgeDocument } from '../../../utils/rag'
import { extractDocumentText, RAG_MAX_UPLOAD_BYTES } from '../../../utils/rag/extract'
import {
  extractErrorMessage, getR2Config, getRagConfig, ragObjectPrefix, readRagManifest,
  requireRagAdmin, safeRagDocumentId, safeRagFileName, writeRagManifest,
} from '../../../utils/rag-admin'
import { isR2Configured, r2Delete, r2GetBytes, r2Head } from '../../../utils/r2'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  requireRagAdmin(event)
  const body = await readBody<{
    documentId?: unknown; title?: unknown; source?: unknown; category?: unknown
    objectKey?: unknown; fileName?: unknown
  }>(event)
  const documentId = safeRagDocumentId(body?.documentId)
  const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 180) : ''
  const source = typeof body?.source === 'string' ? body.source.trim().slice(0, 300) : title
  const category = typeof body?.category === 'string' ? body.category.trim().slice(0, 80) : 'curriculum'
  const objectKey = typeof body?.objectKey === 'string' ? body.objectKey : ''
  const fileName = safeRagFileName(body?.fileName)
  if (!documentId || !title || !objectKey) throw createError({ statusCode: 400, statusMessage: 'Cần mã tài liệu, tiêu đề và file đã tải lên R2.' })

  const r2 = getR2Config(event)
  if (!isR2Configured(r2)) throw createError({ statusCode: 503, statusMessage: 'Cloudflare R2 chưa được cấu hình.' })
  if (!objectKey.startsWith(ragObjectPrefix(documentId)) || objectKey.includes('..')) {
    throw createError({ statusCode: 400, statusMessage: 'Object key không thuộc thư mục của tài liệu này.' })
  }
  const ext = fileName.toLowerCase().split('.').pop() || ''
  const rag = getRagConfig(event)
  if (!rag.upstashVectorRestUrl || !rag.upstashVectorRestToken || !rag.geminiApiKey) {
    throw createError({ statusCode: 503, statusMessage: 'Cần cấu hình Gemini API key và Upstash Vector để nạp embedding.' })
  }

  const oldManifest = await readRagManifest(r2, documentId)
  try {
    const head = await r2Head(r2, objectKey)
    const size = Number(head.ContentLength || 0)
    if (!size || size > RAG_MAX_UPLOAD_BYTES) throw new Error('File phải lớn hơn 0 và không vượt quá 15 MB')
    const bytes = await r2GetBytes(r2, objectKey, RAG_MAX_UPLOAD_BYTES)
    const extracted = await extractDocumentText(bytes, fileName, String(head.ContentType || ''))
    const indexed = await upsertKnowledgeDocument({ title, source, category, documentId, text: extracted.text }, rag)
    const manifest = {
      documentId: indexed.documentId,
      title, source, category, fileName,
      contentType: String(head.ContentType || 'application/octet-stream'),
      originalKey: objectKey, fileSize: size, chunks: indexed.chunks,
      updatedAt: new Date().toISOString(), status: 'indexed' as const,
    }
    await writeRagManifest(r2, manifest)
    if (oldManifest?.originalKey && oldManifest.originalKey !== objectKey) {
      await r2Delete(r2, oldManifest.originalKey).catch(() => undefined)
    }
    return { ok: true, document: manifest, extractedCharacters: extracted.text.length, pages: extracted.pages ?? null, deletedOldChunks: indexed.deletedOldChunks }
  } catch (error) {
    const message = extractErrorMessage(error)
    if (/File too large|giới hạn|tách theo chương|PDF có|Không trích xuất|Định dạng chưa hỗ trợ|Document text is empty|Document is too large|Invalid documentId/i.test(message)) {
      throw createError({ statusCode: 400, statusMessage: message })
    }
    console.error('[morse-rag] file ingestion failed', message)
    throw createError({ statusCode: 502, statusMessage: 'Nạp file chưa thành công. Kiểm tra log máy chủ, Gemini Embedding và Upstash Vector; file gốc vẫn có thể đang nằm trong R2 để thử lại.' })
  }
})
