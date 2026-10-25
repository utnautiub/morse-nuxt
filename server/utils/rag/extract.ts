import mammoth from 'mammoth'

export interface ExtractedDocumentText {
  text: string
  pages?: number
}

const MAX_EXTRACTED_CHARS = 22_000
const MAX_PDF_PAGES = 120

export async function extractDocumentText(bytes: Uint8Array, fileName: string, contentType = ''): Promise<ExtractedDocumentText> {
  const extension = fileName.toLowerCase().split('.').pop() || ''
  let text = ''
  let pages: number | undefined

  if (['txt', 'md', 'markdown'].includes(extension) || /text\/plain|text\/markdown/i.test(contentType)) {
    text = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  } else if (extension === 'pdf' || contentType === 'application/pdf') {
    const { extractText, getDocumentProxy } = await import('unpdf')
    const pdf = await getDocumentProxy(bytes)
    pages = Number(pdf.numPages || 0)
    if (pages > MAX_PDF_PAGES) throw new Error(`PDF có ${pages} trang; giới hạn mỗi lần nạp là ${MAX_PDF_PAGES} trang. Hãy tách theo chương.`)
    const result = await extractText(pdf, { mergePages: true })
    text = typeof result.text === 'string' ? result.text : result.text.join('\n\n')
  } else if (extension === 'docx' || contentType.includes('wordprocessingml')) {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) })
    text = result.value
  } else {
    throw new Error('Định dạng chưa hỗ trợ. Hãy dùng PDF, DOCX, TXT hoặc Markdown.')
  }

  text = text.replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim()
  if (text.length < 30) throw new Error('Không trích xuất được đủ văn bản. Nếu PDF là bản scan, cần OCR trước khi nạp.')
  if (text.length > MAX_EXTRACTED_CHARS) {
    throw new Error(`Tài liệu trích xuất được ${text.length.toLocaleString('vi-VN')} ký tự; giới hạn hiện tại là ${MAX_EXTRACTED_CHARS.toLocaleString('vi-VN')} ký tự mỗi lần nạp. Hãy tách tài liệu theo chương/mục để không vượt giới hạn xử lý của serverless.`)
  }
  return { text, pages }
}

export const RAG_MAX_UPLOAD_BYTES = 15 * 1024 * 1024
export const RAG_SUPPORTED_EXTENSIONS = ['pdf', 'docx', 'txt', 'md', 'markdown'] as const
