import { MORSE } from './code'

export type MorseGuideKind = 'posture' | 'manip' | 'timing'
export type MorseExerciseKind = 'decode' | 'encode'

export interface LocalMorseAction {
  type: 'exercise'
  kind: MorseExerciseKind
  target: string
  targets?: string[]
}

export interface LocalMorseReply {
  content: string
  guide?: MorseGuideKind
  outOfScope?: boolean
  action?: LocalMorseAction
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const MORSE_CONTEXT = /\b(morse|manip|paddle|keyer|koch|farnsworth|cw|tin hieu|ma morse|cham gach|gach cham|ky tu|bai luyen|dien tin)\b/
const ACKNOWLEDGEMENT = /^(?:(?:roi|ok|oke|okay|duoc|uh|u|co|san sang|bat dau|tiep tuc|tiep di|lam di|hay|thu|tat nhien|vang|di|yes|yep)\s*)+$/
const START_INVITATION = /\b(san sang(?: nghe thu)?|bat dau ngay|nhan bat dau|mo bai luyen|bai luyen dau tien|nghe thu am thanh|hoc thu chu e|hoc thu e va t|muon bat dau)\b/
const EXERCISE_ALREADY_OPEN = /\b(bai luyen (?:dau tien )?(?:dang mo|da mo|hien ra)|nhap dap an|bam kiem tra|trong the bai luyen|o bai luyen ben duoi|tinh hieu dang hien thi)\b/

/**
 * Trả lời câu hỏi phổ biến và các lượt tiếp nối ngay trên thiết bị.
 * Các câu trả lời ngắn được xét theo ngữ cảnh gần nhất, không bị nhầm thành chủ đề ngoài Morse.
 */
export function resolveLocalMorseReply(question: string, priorContext = '', weakCharacters: string[] = []): LocalMorseReply | null {
  const q = normalize(question)
  const context = normalize(priorContext)
  // Chào hỏi / giới thiệu về trợ lý là thao tác điều hướng, không cần tốn một lượt AI.
  if (/\b(xin chao|chao ban|ban la ai|gioi thieu ve ban|ban co the lam gi|ban lam duoc gi)\b/.test(q)) {
    return {
      content: 'Mình là **Trợ lý Morse**. Mình hướng dẫn bạn học bảng mã, nhận diện và phát tín hiệu, sử dụng manip, giữ tư thế luyện tập thoải mái, rồi luyện từng câu để tăng phản xạ. Mình sẽ đi từng bước; phần chấm đúng/sai do ứng dụng kiểm tra theo bảng mã chuẩn. Bạn có thể nói **“Tôi muốn học Morse”** để bắt đầu từ đầu.',
    }
  }

  // Tool cục bộ: yêu cầu tạo/luyện bài sẽ thực sự mở bài tập, không chỉ mô tả bằng lời.
  const asksExercise = /\b(tao|cho|mo|ra|lam|bat dau|luyen|muon luyen|hay tao|hay cho)\b.*\b(bai tap|bai luyen|cau hoi|kiem tra|ky tu yeu)\b/.test(q)
    || /\b(bai tap|bai luyen)\b.*\b(phu hop|ca nhan|tiep theo|ky tu yeu|cho toi|cho minh)\b/.test(q)
    || /\b(luyen tiep|cau tiep theo)\b/.test(q)
    || /\b(luyen|on tap|tap trung)\b.*\b(ky tu yeu|hay nham|nham nhieu|tien do)\b/.test(q)
  if (asksExercise) {
    const personalised = /\b(du lieu|tien do|ket qua|ca nhan|phu hop|ky tu yeu|hay nham|nham nhieu)\b/.test(q)
    const validWeak = [...new Set(weakCharacters.map(char => char.toUpperCase()).filter(char => /^[A-Z0-9]$/.test(char) && MORSE[char]))].slice(0, 8)
    const targets = personalised && validWeak.length ? validWeak : ['E', 'T', 'I', 'M'].filter(char => MORSE[char])
    const wantsEncode = /\b(go ma|nhap ma|ma thanh ky tu|phat tin|thao tac phat)\b/.test(q)
    const target = targets[0] || 'E'
    return {
      content: personalised && validWeak.length
        ? `Mình đã tạo bài luyện ưu tiên các ký tự bạn còn yếu: **${validWeak.join(', ')}**. Kết quả sẽ được lưu vào tiến độ trên thiết bị để những bài sau có thể điều chỉnh tiếp.`
        : `Mình đã mở bài luyện ${wantsEncode ? 'gõ mã Morse' : 'nhận diện ký tự'}. Bắt đầu với **${targets.join(', ')}**; sau vài lượt, ứng dụng sẽ có dữ liệu để cá nhân hóa tốt hơn.`,
      action: { type: 'exercise', kind: wantsEncode ? 'encode' : 'decode', target, targets },
    }
  }

  // Lộ trình nhập môn được điều phối cục bộ để người học không cần hỏi AI cho từng bước.
  if (/\b(toi muon hoc morse|muon hoc morse|hoc morse tu dau|day toi hoc morse|day toi morse|bat dau hoc morse|huong dan hoc morse)\b/.test(q)) {
    return {
      content: 'Được, mình sẽ hướng dẫn từ căn bản, từng bước một. Ta bắt đầu với **E (·)** — một chấm ngắn — và **T (—)** — một gạch dài. Khi sẵn sàng, nhắn **“bắt đầu”** để mở bài luyện đầu tiên bên dưới. Bài đầu nhận diện tín hiệu bằng mắt; sau đó ta sẽ luyện nhịp và nghe/phát tín hiệu.',
    }
  }

  const hasMorseContext = MORSE_CONTEXT.test(context) || START_INVITATION.test(context)
  const isAcknowledgement = ACKNOWLEDGEMENT.test(q)
  if (isAcknowledgement && hasMorseContext) {
    // Nếu bài luyện đã xuất hiện, đừng mở lại bài mới chỉ vì người học nhắn "rồi".
    if (EXERCISE_ALREADY_OPEN.test(context)) {
      return {
        content: 'Bài luyện đang mở ngay bên dưới khung chat. Hãy nhập đáp án vào ô bài tập rồi bấm **Kiểm tra**; bạn không cần gửi lại “rồi” trong khung chat. Sau khi chấm xong, bấm **Câu tiếp theo** để tiếp tục.',
      }
    }

    // Nhận xác nhận sau khi trợ lý mời bắt đầu / hỏi người học đã sẵn sàng chưa.
    if (START_INVITATION.test(context)) {
      return {
        content: 'Bắt đầu nhé! Mình đã mở bài luyện đầu tiên ngay bên dưới. Hãy nhận diện tín hiệu đang hiển thị và nhập ký tự tương ứng, rồi bấm **Kiểm tra**. Ta sẽ luyện E và T trước để phân biệt chấm ngắn với gạch dài.',
        action: { type: 'exercise', kind: 'decode', target: 'E', targets: ['E', 'T'] },
      }
    }

    return {
      content: 'Được, ta tiếp tục nhé. Bạn có thể trả lời câu hỏi đang hiện trên màn hình, hoặc dùng **Đoán ký tự** / **Gõ mã Morse** để luyện ngay. Mình sẽ dựa vào lượt trước để hướng dẫn tiếp, không bắt bạn nhắc lại chủ đề.',
    }
  }

  const explicitMorse = /\b(morse|manip|paddle|keyer|telegraph|koch|farnsworth|cw|dien tin|tin hieu|bang ma|ma morse|ma dien|ma tin|cham gach|gach cham|phat tin|thu tin|nhan tin|toc do morse|nghe morse|luyen morse)\b/.test(q)
  const characterLookup = q.match(/\b(?:ma morse(?: cua)?|morse cua|ma cua ky tu|ky tu)(?: chu)?\s+([a-z0-9])\b/)
  const followsMorseContext = /^(?:vi du|them vi du|cho vi du|noi ro hon|giai thich them|noi them|tai sao|vi sao|the con|the con a|con sao|nhu the nao|the nao|cu the hon|luyen tiep|cau tiep theo|cho minh biet them|tiep tuc|tiep di|noi tiep)(?:\b|$)/.test(q) && hasMorseContext
  const postureTerms = /\b(tu the ngoi|ngoi dung|cach ngoi|cam manip|giu manip|tu the tay|co tay khi go)\b/.test(q)

  if (!explicitMorse && !postureTerms && !followsMorseContext) {
    // Không chặn cứng câu hỏi chưa nhận diện được. Chuyển cho AI + RAG xử lý ngữ cảnh rộng hơn.
    return null
  }

  if (characterLookup && explicitMorse) {
    const character = characterLookup[1]!.toUpperCase()
    const code = MORSE[character]
    if (code) return { content: `**${character}** có mã Morse là **${code}**. Hãy thử gõ hoặc nghe mã này vài lần rồi tự kiểm tra lại trong bài luyện.` }
  }

  if (/\b(tu the ngoi|ngoi dung|cach ngoi|lung thang|ngoi hoc|tu the khi luyen)\b/.test(q)) {
    return {
      guide: 'posture',
      content: [
        '### Tư thế ngồi khi luyện Morse',
        '- Ngồi thẳng tự nhiên, vai thả lỏng; không rướn cổ về phía thiết bị.',
        '- Khuỷu tay gần thân, góc khuỷu khoảng 90–110°; cẳng tay được đỡ và gần ngang mặt bàn.',
        '- Cổ tay giữ thẳng, bàn chân có điểm tựa. Đặt manip chắc chắn để không trượt khi gõ.',
        '- Sau mỗi 20–30 phút, thả lỏng vai và bàn tay một chút.',
      ].join('\n'),
    }
  }

  if (/\b(manip|paddle|keyer|cam manip|giu manip|cach cam|co tay khi go|ngon tay khi go)\b/.test(q)) {
    return {
      guide: 'manip',
      content: [
        '### Cầm manip thoải mái và đều nhịp',
        '- **Manip hai cần (paddle):** đặt ngón cái và ngón trỏ nhẹ lên hai cần theo thiết kế của thiết bị; tránh bóp chặt.',
        '- **Manip thẳng (straight key):** đặt ngón tay lên núm cần, thao tác ngắn và đều; không đè mạnh toàn bàn tay.',
        '- Giữ cổ tay gần thẳng, vai thả lỏng và để thiết bị cố định trên mặt bàn.',
        '- Nếu chưa rõ loại manip đang dùng, gửi tên hoặc ảnh thiết bị để được hướng dẫn đúng loại.',
      ].join('\n'),
    }
  }

  if (/\b(nhip|cham gach|gach cham|thoi gian|toc do|khoang cach|do dai cham|do dai gach|farnsworth)\b/.test(q)) {
    return {
      guide: 'timing',
      content: [
        '### Nhịp chuẩn của mã Morse',
        '- Chấm = 1 đơn vị thời gian; gạch = 3 đơn vị.',
        '- Khoảng nghỉ giữa hai phần tử trong cùng một ký tự = 1 đơn vị.',
        '- Khoảng nghỉ giữa hai ký tự = 3 đơn vị; giữa hai từ = 7 đơn vị.',
        '- Hãy ưu tiên nghe/nhận diện nhịp tổng thể, không chỉ đếm chấm và gạch bằng mắt.',
      ].join('\n'),
    }
  }

  return null
}

/** Deprecated: chatbot không còn chặn cứng câu hỏi chưa nhận diện; AI + RAG sẽ xử lý chúng. */
export function isOutsideMorseScope(_question: string, _priorContext = ''): boolean {
  return false
}
