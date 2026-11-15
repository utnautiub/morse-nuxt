import { MORSE } from './morse/code'
import { KEYING_COACH_INSTRUCTIONS } from './keying-coach'

export type PersonalCoachTask = 'explain' | 'plan'

export interface PersonalCoachRequest {
  task: PersonalCoachTask
  apiKey: string
  model: string
  maxOutputTokens: number
  question?: string
  snapshot: Record<string, unknown>
  assessment?: Record<string, unknown> | null
}

const COACH_INSTRUCTIONS = `Bạn là huấn luyện viên cá nhân cho ứng dụng học mã Morse, trả lời bằng tiếng Việt tự nhiên, thực tế và ngắn gọn. Với tác vụ giải thích, trả lời tối đa khoảng 90 từ, thường 3–5 câu; kết luận trước, không chào hỏi, không dùng Markdown và không nêu quá 3 ý. Chỉ dựa trên dữ liệu tổng hợp được cung cấp. Không tự sửa bảng mã Morse chuẩn, không tự chấm câu trả lời và không phỏng đoán dữ liệu chưa có. Khi mô tả mã, ưu tiên nói số chấm/gạch và vị trí khác nhau thay vì chèn chuỗi chấm-gạch thô; giao diện sẽ hiển thị mã bằng ký hiệu trực quan. Không yêu cầu thông tin nhận dạng cá nhân. Nếu số mẫu ít, phải nói rõ đó mới là nhận xét sơ bộ. Nếu có assessment, hãy đánh giá chính xác kết quả sau luyện: nêu số đúng, tỷ lệ, thời gian phản hồi và lượt hết giờ; chỉ coi là đạt sơ bộ nếu có ít nhất 10 lượt, độ chính xác từ 90% trở lên và không hết giờ, đồng thời khuyến nghị kiểm tra lại sau nghỉ để xác nhận độ bền. Đề xuất tối đa 2 việc tiếp theo, ưu tiên các ký tự trong assessment. Với tác vụ plan, chỉ trả về JSON hợp lệ, không markdown, theo đúng dạng: {"focusCharacters":["E"],"sessions":[{"title":"...","minutes":3,"kind":"reflex","goal":"..."}],"explanation":"..."}. sessions tối đa 3 mục; kind chỉ nhận reflex, adaptive, learn; minutes là số từ 1 đến 10; ký tự phải thuộc danh sách hợp lệ được cung cấp. QUAN TRỌNG KHI LẬP KẾ HOẠCH: weakCharacters chỉ chứa ký tự đã ghi nhận dưới 90%, được sắp theo độ chính xác tăng dần; hãy ưu tiên những ký tự này theo thứ tự, không được chọn ký tự đạt từ 90% trở lên làm điểm yếu. focusCharacters phải là tập con của snapshot.focusCharacters; không tự thêm ký tự ngoài danh sách này. Nếu samples nhỏ, ghi rõ đó mới là tín hiệu sơ bộ. Nếu không có ký tự yếu, trả focusCharacters là [] và lên kế hoạch kiểm tra trộn, không bịa ra điểm yếu. Nếu snapshot có effect (so sánh trước/sau trên ký tự yếu, đã trừ tiến bộ chung): verdict improved → giữ hướng luyện hiện tại và tăng độ khó từ từ; no_change hoặc declined → đổi cách luyện (chia nhỏ ký tự, giảm tốc độ, xen ôn lại), không lặp lại y nguyên; unclear → nói rõ chưa đủ dữ liệu. Luôn nói đây là số liệu quan sát của một người, không phải kết luận khoa học.`

export function friendlyError(status: number) {
  if (status === 400) return 'Yêu cầu chưa hợp lệ hoặc model không hỗ trợ thiết lập này. Kiểm tra model trong Cài đặt.'
  if (status === 401 || status === 403) return 'API key cá nhân chưa hợp lệ hoặc chưa được cấp quyền cho model đã chọn. Kiểm tra key trong Google AI Studio.'
  if (status === 404) return 'Không tìm thấy model đã chọn. Chọn model khác trong Cài đặt.'
  if (status === 429) return 'Google đang giới hạn lượt gọi hoặc key cá nhân đã hết quota. Hãy kiểm tra quota trong Google AI Studio.'
  return 'Chưa kết nối được Gemini bằng API key cá nhân. Kiểm tra mạng và cấu hình key.'
}

export async function requestPersonalCoach(request: PersonalCoachRequest): Promise<{ text: string; model: string }> {
  const taskData = request.task === 'explain'
    ? { task: request.task, question: (request.question || '').trim().slice(0, 600), snapshot: request.snapshot, ...(request.assessment ? { assessment: request.assessment } : {}) }
    : {
        task: request.task,
        snapshot: request.snapshot,
        allowedCharacters: Object.keys(MORSE),
        allowedKinds: ['reflex', 'adaptive', 'learn'],
        requirements: 'Đề xuất 2–3 bài ngắn, thực hiện được ngay bằng các đường dẫn trong app: reflex=/reflex, adaptive=/train/adaptive, learn=/learn.',
      }

  let response: Response
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(request.model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': request.apiKey.trim() },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: COACH_INSTRUCTIONS }] },
        contents: [{ role: 'user', parts: [{ text: JSON.stringify(taskData) }] }],
        generationConfig: {
          maxOutputTokens: Math.max(256, Math.min(8192, Number(request.maxOutputTokens) || 1024)),
          thinkingConfig: { thinkingLevel: 'MINIMAL' },
          ...(request.task === 'plan' ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    })
  } catch {
    throw new Error(friendlyError(0))
  }

  if (!response.ok) throw new Error(friendlyError(response.status))
  const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: unknown; thought?: boolean }> } }> }
  const parts = payload.candidates?.[0]?.content?.parts || []
  const text = parts.filter(part => part.thought !== true).map(part => typeof part.text === 'string' ? part.text : '').join('\n').trim()
  if (!text) throw new Error('Gemini không trả về nội dung hợp lệ. Hãy thử model khác hoặc giảm giới hạn đầu ra.')
  return { text: text.slice(0, request.task === 'plan' ? 6000 : 1800), model: request.model }
}

/** Nhận xét nhịp phát Morse bằng API key cá nhân (gọi thẳng từ trình duyệt). `summary` là bản tóm tắt đã lọc từ summarizeKeying(). */
export async function requestPersonalKeying(request: { apiKey: string; model: string; maxOutputTokens: number; summary: Record<string, unknown> }): Promise<{ text: string; model: string }> {
  let response: Response
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(request.model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': request.apiKey.trim() },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: KEYING_COACH_INSTRUCTIONS }] },
        contents: [{ role: 'user', parts: [{ text: JSON.stringify({ task: 'keying', summary: request.summary }) }] }],
        generationConfig: { maxOutputTokens: Math.max(256, Math.min(8192, Number(request.maxOutputTokens) || 1024)), thinkingConfig: { thinkingLevel: 'MINIMAL' } },
      }),
    })
  } catch {
    throw new Error(friendlyError(0))
  }
  if (!response.ok) throw new Error(friendlyError(response.status))
  const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: unknown; thought?: boolean }> } }> }
  const parts = payload.candidates?.[0]?.content?.parts || []
  const text = parts.filter(part => part.thought !== true).map(part => typeof part.text === 'string' ? part.text : '').join('\n').trim()
  if (!text) throw new Error('Gemini không trả về nội dung hợp lệ. Hãy thử model khác hoặc giảm giới hạn đầu ra.')
  return { text: text.slice(0, 1800), model: request.model }
}
