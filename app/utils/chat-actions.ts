import { KOCH } from './morse/code'

export interface ChatAction {
  label: string
  to: string
}

function mentionedCharacters(text: string): string[] {
  const found = [...text.toUpperCase().matchAll(/(?:^|[^\p{L}\p{N}])([A-Z0-9])(?=$|[^\p{L}\p{N}])/gu)]
    .map(match => match[1]!)
    .filter(character => KOCH.includes(character))
  return [...new Set(found)].slice(0, 6)
}

function focusedCharacters(response: string, weakCharacters: string[]): string[] {
  const mentioned = mentionedCharacters(response)
  const weak = [...new Set(weakCharacters.map(character => character.toUpperCase()))]
    .filter(character => KOCH.includes(character) && mentioned.includes(character))
  return weak.length ? weak : mentioned
}

export function suggestChatActions(question: string, response: string, weakCharacters: string[] = []): ChatAction[] {
  const prompt = question.toLocaleLowerCase('vi')
  const answer = response.toLocaleLowerCase('vi')
  const chars = focusedCharacters(response, weakCharacters)
  const actions: ChatAction[] = []
  const add = (label: string, to: string) => {
    if (!actions.some(action => action.to === to)) actions.push({ label, to })
  }
  const charQuery = chars.length ? `?chars=${encodeURIComponent(chars.join(''))}` : ''

  if (/bảng điện|bản điện/.test(prompt) && /bảng điện|bản điện|ôn|luyện/.test(answer)) {
    add(chars.length ? `Mở bản điện ôn ${chars.join(' · ')}` : 'Mở trang tạo bản điện', `/train/koch${charQuery}`)
  }
  if (/trang bài tập|trang luyện|bài tập/.test(answer)) {
    add(chars.length ? `Mở Bài tập · ${chars.join(' · ')}` : 'Mở trang Bài tập', `/reflex${charQuery}`)
  }
  if (/trang học ký hiệu|học ký hiệu|trang học/.test(answer)) add('Mở trang Học ký hiệu', '/learn')
  if (/bài luyện của tôi|kế hoạch luyện/.test(answer)) add('Mở Bài luyện của tôi', '/plans')
  if (/luyện thông minh/.test(answer)) add(chars.length ? `Mở Luyện thông minh · ${chars.join(' · ')}` : 'Mở Luyện thông minh', `/train/adaptive${charQuery}`)
  if (/huấn luyện viên/.test(answer)) add('Mở Huấn luyện viên', '/coach')
  if (/trang tiến bộ|xem tiến bộ/.test(answer)) add('Mở trang Tiến bộ', '/progress')
  if (/luyện phát|phím space/.test(answer)) add('Mở Luyện phát', '/send')
  if (/chấm tệp âm thanh|tệp âm thanh/.test(answer)) add('Mở Chấm tệp âm thanh', '/audio')
  if (/bảng mã morse|tra cứu mã morse/.test(answer)) add('Mở Bảng mã Morse', '/code')

  return actions.slice(0, 2)
}