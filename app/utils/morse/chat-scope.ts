import { MORSE } from './code'

export type MorseGuideKind = 'posture' | 'manip' | 'timing'

export interface LocalMorseReply {
  content: string
  guide?: MorseGuideKind
  outOfScope?: boolean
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

const OUT_OF_SCOPE_REPLY = 'Mình chỉ hỗ trợ **mã Morse và kỹ năng luyện Morse**: bảng mã, nghe/phát tín hiệu, thao tác manip, tư thế ngồi, nhịp chấm–gạch và cách luyện tập. Bạn hãy hỏi lại theo một trong các chủ đề này nhé.'

/**
 * Trả lời những câu hỏi thường gặp ngay trên thiết bị để tiết kiệm token.
 * Trả về null khi câu hỏi thuộc Morse nhưng cần AI giải thích thêm.
 */
export function resolveLocalMorseReply(question: string, priorContext = ''): LocalMorseReply | null {
  const q = normalize(question)
  const context = normalize(priorContext)

  const unrelated = /\b(ke hoach du lich|bong da|chinh tri|nau an|tieng anh|lap trinh|toan hoc|thoi tiet|dien thoai|mua hang|chung khoan|phim anh)\b/.test(q)
  const explicitMorse = /\b(morse|manip|paddle|keyer|telegraph|koch|farnsworth|cw|dien tin|tin hieu|bang ma|ma morse|ma dien|ma tin|cham gach|gach cham|phat tin|thu tin|nhan tin|toc do morse|nghe morse|luyen morse)\b/.test(q)
  const characterLookup = q.match(/\b(?:ma morse(?: cua)?|morse cua|ma cua ky tu|ky tu)(?: chu)?\s+([a-z0-9])\b/)
  const followsMorseContext = /^(?:vi du|them vi du|cho vi du|noi ro hon|giai thich them|noi them|tai sao|vi sao|the con|the con a|con sao|nhu the nao|the nao|cu the hon|luyen tiep|cau tiep theo|cho minh biet them)(?:\b|$)/.test(q) && /\b(morse|manip|paddle|keyer|koch|farnsworth|cw|tin hieu|ma morse|cham gach|gach cham|luyen morse)\b/.test(context)

  if (unrelated || (!explicitMorse && !/\b(tu the ngoi|ngoi dung|cach ngoi|cam manip|giu manip|tu the tay|co tay khi go)\b/.test(q) && !followsMorseContext)) {
    return { content: OUT_OF_SCOPE_REPLY, outOfScope: true }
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

/** Dùng ở API demo để chặn câu hỏi ngoài phạm vi trước khi tiêu token. */
export function isOutsideMorseScope(question: string, priorContext = ''): boolean {
  return resolveLocalMorseReply(question, priorContext)?.outOfScope === true
}
