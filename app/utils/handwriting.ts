// Luyện thu viết chữ (Beta): đọc chữ viết tay bằng Gemini (API key cá nhân) và chấm từng ô.
// Mỗi ô là một ảnh PNG nhỏ chứa đúng một ký tự. Ảnh chỉ gửi khi người dùng bật quyền chia sẻ AI và bấm "Nhờ AI đọc".
import type { AlignResult } from '../types'
import { friendlyError } from './gemini-personal'

export type HandwritingPool = 'letters' | 'digits' | 'both'
export const POOL_CHARS: Record<HandwritingPool, string> = { letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', both: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' }
export const UNREADABLE = '?'

export const HANDWRITING_INSTRUCTIONS = `Bạn đọc chữ viết tay cho bài tập chép tín hiệu Morse. Mỗi ảnh là MỘT ô chứa đúng một ký tự viết tay (nét đen trên nền trắng).
Trả về DUY NHẤT một mảng JSON các chuỗi, theo đúng thứ tự ô, mỗi phần tử là một ký tự IN HOA trong bảng cho phép, hoặc "?" nếu ô trống hoặc không đọc chắc chắn.
Không đoán theo ngữ cảnh, không sửa lỗi hộ người viết, không thêm giải thích. Chú ý phân biệt O/0, I/1, Z/2, S/5, B/8 theo hình nét thực tế.`

export interface HandwritingRequestBody {
  systemInstruction: { parts: { text: string }[] }
  contents: { role: 'user'; parts: ({ text: string } | { inlineData: { mimeType: 'image/png'; data: string } })[] }[]
  generationConfig: { maxOutputTokens: number; responseMimeType: 'application/json'; thinkingConfig: { thinkingLevel: 'MINIMAL' } }
}
/** `images`: PNG dạng base64 thuần (không có tiền tố data:). */
export function buildHandwritingRequest(images: string[], pool: HandwritingPool): HandwritingRequestBody {
  const parts: HandwritingRequestBody['contents'][number]['parts'] = [{ text: `Bảng ký tự cho phép: ${POOL_CHARS[pool]}. Có ${images.length} ô, đọc lần lượt từ ô 1.` }]
  images.forEach((data, i) => { parts.push({ text: `Ô ${i + 1}:` }); parts.push({ inlineData: { mimeType: 'image/png', data } }) })
  return {
    systemInstruction: { parts: [{ text: HANDWRITING_INSTRUCTIONS }] },
    contents: [{ role: 'user', parts }],
    generationConfig: { maxOutputTokens: Math.max(256, images.length * 8 + 64), responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'MINIMAL' } },
  }
}

/** Chuẩn hóa phản hồi: luôn trả về đúng `n` phần tử, mỗi phần tử là một ký tự hợp lệ trong bảng hoặc "?". */
export function parseHandwritingResponse(text: string, n: number, pool: HandwritingPool): string[] {
  const allowed = POOL_CHARS[pool]
  let raw: unknown
  const body = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try { raw = JSON.parse(body) } catch { raw = null }
  if (raw && !Array.isArray(raw) && typeof raw === 'object') raw = (raw as Record<string, unknown>).chars ?? (raw as Record<string, unknown>).result ?? Object.values(raw as object)[0]
  const arr = Array.isArray(raw) ? raw : typeof raw === 'string' ? [...raw] : []
  return Array.from({ length: n }, (_, i) => {
    const v = arr[i]
    const ch = typeof v === 'string' ? v.trim().toUpperCase()[0] : undefined
    return ch && allowed.includes(ch) ? ch : UNREADABLE
  })
}

export async function requestHandwritingRead(req: { apiKey: string; model: string; images: string[]; pool: HandwritingPool; signal?: AbortSignal }): Promise<string[]> {
  if (!req.images.length) return []
  let response: Response
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(req.model)}:generateContent`, {
      method: 'POST', signal: req.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': req.apiKey.trim() },
      body: JSON.stringify(buildHandwritingRequest(req.images, req.pool)),
    })
  } catch { throw new Error(friendlyError(0)) }
  if (!response.ok) throw new Error(friendlyError(response.status))
  const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: unknown; thought?: boolean }> } }> }
  const text = (payload.candidates?.[0]?.content?.parts || []).filter(p => p.thought !== true).map(p => (typeof p.text === 'string' ? p.text : '')).join('').trim()
  if (!text) throw new Error('Gemini không trả về nội dung hợp lệ. Hãy thử lại hoặc chọn model khác.')
  return parseHandwritingResponse(text, req.images.length, req.pool)
}

export type CellVerdict = 'ok' | 'bad' | 'blank'
export interface HandwritingGrade { verdicts: CellVerdict[]; align: AlignResult }
/**
 * Chấm từng ô. `read[i]` là ký tự AI đọc được ("?" hoặc rỗng = không rõ). `manual[i]` (đúng/sai do người viết tự đánh dấu) ghi đè kết quả AI.
 * `written[i]` = false nghĩa là ô bỏ trống → tính là bỏ sót.
 */
export function gradeHandwriting(expected: string[], read: (string | undefined)[], manual: (boolean | null | undefined)[] = [], written: boolean[] = []): HandwritingGrade {
  const r: AlignResult = { per: {}, conf: {}, correct: 0, wrong: 0, missed: 0, extra: 0, n: expected.length, acc: 0 }
  const verdicts = expected.map((ch, i): CellVerdict => {
    const e = (r.per[ch] ||= [0, 0]); e[0]++
    if (written.length && written[i] === false) { r.missed++; return 'blank' }
    const got = read[i] && read[i] !== UNREADABLE ? read[i]!.toUpperCase() : undefined
    const ok = manual[i] ?? (got === ch)
    if (ok) { r.correct++; e[1]++; return 'ok' }
    r.wrong++
    if (got && got !== ch) { const c = (r.conf[ch] ||= {}); c[got] = (c[got] || 0) + 1 }
    return 'bad'
  })
  r.acc = r.n ? r.correct / r.n : 0
  return { verdicts, align: r }
}
