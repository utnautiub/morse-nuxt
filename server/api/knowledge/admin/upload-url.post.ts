import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { requireRagAdmin, getR2Config, safeRagDocumentId, safeRagFileName, ragObjectPrefix } from '../../../utils/rag-admin'
import { createR2UploadUrl, isR2Configured } from '../../../utils/r2'
import { RAG_MAX_UPLOAD_BYTES, RAG_SUPPORTED_EXTENSIONS } from '../../../utils/rag/extract'

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  md: 'text/markdown',
  markdown: 'text/markdown',
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  requireRagAdmin(event)
  const r2 = getR2Config(event)
  if (!isR2Configured(r2)) throw createError({ statusCode: 503, statusMessage: 'Hãy cấu hình đủ bốn biến Cloudflare R2 trên Vercel trước khi tải file.' })
  const body = await readBody<{ documentId?: unknown; fileName?: unknown; fileSize?: unknown }>(event)
  const documentId = safeRagDocumentId(body?.documentId)
  const fileName = safeRagFileName(body?.fileName)
  const ext = fileName.toLowerCase().split('.').pop() || ''
  const fileSize = Number(body?.fileSize)
  if (!documentId) throw createError({ statusCode: 400, statusMessage: 'Mã tài liệu không hợp lệ.' })
  if (!RAG_SUPPORTED_EXTENSIONS.includes(ext as typeof RAG_SUPPORTED_EXTENSIONS[number])) throw createError({ statusCode: 400, statusMessage: 'Chỉ nhận PDF, DOCX, TXT hoặc Markdown.' })
  if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > RAG_MAX_UPLOAD_BYTES) throw createError({ statusCode: 413, statusMessage: 'File phải lớn hơn 0 và không vượt quá 15 MB.' })
  const key = `${ragObjectPrefix(documentId)}${Date.now()}-${fileName}`
  try {
    const uploadUrl = await createR2UploadUrl(r2, key, MIME_BY_EXT[ext]!, 300)
    return { uploadUrl, objectKey: key, contentType: MIME_BY_EXT[ext], expiresIn: 300 }
  } catch (error) {
    console.error('[morse-rag] create upload URL failed', error instanceof Error ? error.message : 'unknown')
    throw createError({ statusCode: 502, statusMessage: 'Không tạo được URL upload R2. Kiểm tra API credentials và quyền bucket.' })
  }
})
