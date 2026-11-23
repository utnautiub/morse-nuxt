/**
 * Slide báo cáo ~8 phút: chức năng giống hệ thống cũ + cải tiến.
 * Chạy: node scripts/build-bao-cao-8phut-cu-vs-moi.mjs
 */
import pptxgen from 'pptxgenjs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT = path.join(ROOT, 'docs', 'MORSE_PERSONAL_BAO_CAO_8PHUT_CU_VS_MOI.pptx')
const APPLY_THEME = path.join(
  'C:\\Users\\buituantu\\.claude\\skills\\synced\\5380bc8c-4341-4a93-a677-207f4295c1ea_23ff113e-fd88-449a-8d0d-58295a77aad5\\pptx\\scripts\\apply_theme.js',
)

const THEME = {
  name: 'Morse SQTT Report',
  headFontFace: 'Calibri',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '1A1514',
    lt1: 'FFFFFF',
    dk2: '4A3030',
    lt2: 'F7F1F1',
    accent1: '990011',
    accent2: '2F3C7E',
    accent3: 'B85042',
    accent4: '5C6B8A',
    accent5: '6B4F4F',
    accent6: 'C4A35A',
    hlink: '2F3C7E',
    folHlink: '990011',
  },
}

const C = {
  ink: '1A1514',
  muted: '5C4A4A',
  red: '990011',
  navy: '2F3C7E',
  soft: 'F7F1F1',
  card: 'FFF8F8',
  white: 'FFFFFF',
  line: 'E8DADA',
  good: '1F6B4A',
  old: '6B4F4F',
}

function shadow() {
  return { type: 'outer', color: '1A1514', blur: 8, offset: 3, opacity: 0.08 }
}

async function main() {
  const pres = new pptxgen()
  pres.defineLayout({ name: 'LAYOUT_16x9', width: 10, height: 5.625 })
  pres.layout = 'LAYOUT_16x9'
  pres.author = 'Bùi Tuấn Tú'
  pres.title = 'Morse Personal — Báo cáo 8 phút (giống cũ & cải tiến)'
  pres.subject = 'Đối chiếu hệ thống HL_MORSE và Morse Personal'
  pres.company = 'Trường Sĩ quan Thông tin'
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace }

  const Scheme = () => ({
    text1: { type: 'scheme', value: 'dk1' },
    text2: { type: 'scheme', value: 'dk2' },
    bg1: { type: 'scheme', value: 'lt1' },
    bg2: { type: 'scheme', value: 'lt2' },
    accent1: { type: 'scheme', value: 'accent1' },
    accent2: { type: 'scheme', value: 'accent2' },
  })
  // Use concrete hex for reliability across QA; theme still applied for Office.
  void Scheme

  // —— Layouts ——
  pres.defineSlideMaster({
    title: 'TITLE_DARK',
    background: { color: C.red },
    objects: [
      {
        text: {
          text: 'TRƯỜNG SĨ QUAN THÔNG TIN',
          options: {
            x: 0.5, y: 0.28, w: 9, h: 0.3,
            fontSize: 11, color: 'FFD6D6', bold: true, margin: 0, isTextBox: true,
          },
        },
      },
    ],
  })

  pres.defineSlideMaster({
    title: 'CONTENT',
    background: { color: C.white },
    objects: [
      {
        text: {
          text: 'TRƯỜNG SĨ QUAN THÔNG TIN',
          options: {
            x: 0.5, y: 5.28, w: 6.5, h: 0.22,
            fontSize: 10, color: C.muted, margin: 0, isTextBox: true,
          },
        },
      },
    ],
    slideNumber: { x: 9.15, y: 5.28, w: 0.4, h: 0.22, color: C.muted, fontSize: 10 },
  })

  pres.addSection({ title: 'Mở đầu' })

  // ========== 1. Bìa ==========
  {
    const s = pres.addSlide({ masterName: 'TITLE_DARK', sectionTitle: 'Mở đầu' })
    s.addText('BÁO CÁO SẢN PHẨM  ·  ~8 PHÚT', {
      x: 0.5, y: 1.35, w: 9, h: 0.32,
      fontSize: 13, color: 'FFD6D6', bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Morse Personal', {
      x: 0.5, y: 1.85, w: 9, h: 0.7,
      fontSize: 42, color: C.white, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Giữ quy trình luyện thu quen thuộc — mở rộng thành\nứng dụng web tự học, phản hồi dữ liệu và hỗ trợ AI có kiểm soát.', {
      x: 0.5, y: 2.7, w: 8.5, h: 0.7,
      fontSize: 16, color: 'FFE8E8', margin: 0, isTextBox: true,
    })
    s.addText('Đối chiếu chức năng giống hệ thống cũ  ·  Cải tiến so với bản HL_MORSE', {
      x: 0.5, y: 3.6, w: 9, h: 0.35,
      fontSize: 13, color: 'FFC9C9', margin: 0, isTextBox: true,
    })
    s.addText('Học viên: Bùi Tuấn Tú', {
      x: 0.5, y: 4.55, w: 9, h: 0.28,
      fontSize: 13, color: C.white, margin: 0, isTextBox: true,
    })
    s.addNotes(
      '0:00–0:25 · Mở đầu\n' +
      'Kính thưa thầy cô và các bạn. Em xin trình bày Morse Personal trong khoảng 8 phút, ' +
      'tập trung hai ý: chức năng nào giữ được từ phần mềm huấn luyện Morse cũ, và những cải tiến chính so với bản đó.',
    )
  }

  // ========== 2. Bài toán ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Mở đầu' })
    s.addText('01', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Bài toán cần giải', {
      x: 1.05, y: 0.22, w: 8, h: 0.4, fontSize: 28, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Phần mềm gốc giúp luyện thu; còn thiếu vòng phản hồi để biết nên ôn gì tiếp theo.', {
      x: 0.5, y: 0.7, w: 9, h: 0.35, fontSize: 14, color: C.muted, margin: 0, isTextBox: true,
    })

    const cards = [
      { t: 'Biết sai, chưa biết vì sao', d: 'Nhầm ký tự, nhịp tích/tà hay khoảng nghỉ? Chỉ đúng/sai khó chỉ ra nguyên nhân.' },
      { t: 'Ôn chưa đúng trọng tâm', d: 'Luyện ngẫu nhiên dễ lặp phần đã vững, bỏ qua ký tự và cặp hay nhầm.' },
      { t: 'Khó mang theo & mở rộng', d: 'Bản desktop gắn máy; thiếu lộ trình cá nhân, thống kê dài hạn và hỗ trợ hỏi đáp kịp lúc luyện.' },
    ]
    cards.forEach((c, i) => {
      const x = 0.5 + i * 3.1
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y: 1.3, w: 2.95, h: 2.9, fill: { color: C.soft }, rectRadius: 0.1, shadow: shadow(),
      })
      s.addShape(pres.shapes.OVAL, {
        x: x + 0.2, y: 1.55, w: 0.38, h: 0.38, fill: { color: C.red },
      })
      s.addText(String(i + 1), {
        x: x + 0.2, y: 1.58, w: 0.38, h: 0.32, fontSize: 13, color: C.white, bold: true, align: 'center', margin: 0, isTextBox: true,
      })
      s.addText(c.t, {
        x: x + 0.2, y: 2.15, w: 2.55, h: 0.7, fontSize: 15, color: C.ink, bold: true, margin: 0, isTextBox: true,
      })
      s.addText(c.d, {
        x: x + 0.2, y: 2.95, w: 2.55, h: 1.0, fontSize: 13, color: C.muted, margin: 0, isTextBox: true,
      })
    })
    s.addNotes(
      '0:25–1:05 · Bài toán\n' +
      'Morse cần nghe – nhận diện – phản hồi liên tục. Phần mềm cũ đã giải bài toán phát tín hiệu và kiểm tra thu. ' +
      'Nhưng người tự học còn cần biết sai ở đâu, ôn ký tự nào, và luyện được trên nhiều thiết bị. Đó là khoảng trống Morse Personal nhắm tới.',
    )
  }

  pres.addSection({ title: 'Giống hệ thống cũ' })

  // ========== 3. Hệ thống cũ ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Giống hệ thống cũ' })
    s.addText('02', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Hệ thống cũ đã làm tốt điều gì', {
      x: 1.05, y: 0.22, w: 8.5, h: 0.4, fontSize: 26, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Lấy cảm hứng từ quy trình luyện thu của phần mềm HL_MORSE_HV — không sao chép tên/logo đơn vị.', {
      x: 0.5, y: 0.7, w: 9, h: 0.32, fontSize: 13, color: C.muted, margin: 0, isTextBox: true,
    })

    const items = [
      ['Phát tín hiệu Morse chuẩn', 'Chấm / gạch, tốc độ chữ, khoảng nghỉ theo quy ước luyện thu.'],
      ['Luyện nghe – thu bản điện', 'Nghe rồi ghi nhận nội dung; có bài mẫu và bài chính thức.'],
      ['Tự kiểm tra có cấu trúc', 'Bản chữ + bản số, đầu điện “=” … “+”, thời gian nhập phiếu, chấm theo nhóm.'],
      ['Giọng đọc & môi trường nghe', 'Đọc tên ký tự, mô phỏng điều kiện nghe có nhiễu khi luyện.'],
    ]
    items.forEach((it, i) => {
      const y = 1.2 + i * 0.9
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: 0.5, y, w: 9, h: 0.8, fill: { color: i % 2 ? C.soft : C.card }, rectRadius: 0.08,
      })
      s.addText(it[0], {
        x: 0.75, y: y + 0.12, w: 8.5, h: 0.3, fontSize: 15, color: C.ink, bold: true, margin: 0, isTextBox: true,
      })
      s.addText(it[1], {
        x: 0.75, y: y + 0.42, w: 8.5, h: 0.28, fontSize: 13, color: C.muted, margin: 0, isTextBox: true,
      })
    })
    s.addNotes(
      '1:05–1:50 · Hệ thống cũ\n' +
      'Phần mềm huấn luyện thu Morse truyền thống đã có nền tảng vững: phát chuẩn, luyện nghe, tự kiểm tra theo quy trình ' +
      '(mẫu → chính thức, chữ rồi số, đầu điện, phiếu, chấm theo nhóm). Morse Personal kế thừa tinh thần đó.',
    )
  }

  // ========== 4. Giống bản cũ ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Giống hệ thống cũ' })
    s.addText('03', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Chức năng giữ / tương đương bản cũ', {
      x: 1.05, y: 0.22, w: 8.5, h: 0.4, fontSize: 26, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })

    const rows = [
      ['Bảng mã & nghe mẫu', 'Tra cứu chữ/số, nghe từng ký tự — cùng mục tiêu làm quen tín hiệu.'],
      ['Luyện thu bản điện', 'Phát nhóm ký tự, nhập đáp án, chấm đúng/sai theo bảng mã (không dùng AI để chấm).'],
      ['Thi chuẩn như bản gốc', '/exam/standard: 2 mẫu + 50 nhóm chữ/số, đầu điện, 30 phút nhập phiếu, điểm theo nhóm.'],
      ['Tốc độ luyện quen thuộc', 'Hỗ trợ dải tốc độ luyện/thi, gồm các mức gần quy trình cũ (ví dụ 40 / 75 chữ/phút).'],
      ['Chép tay khi nghe', 'Chế độ viết tay (Beta): nghe xong viết ký tự vào ô — gần với thói quen chép mực.'],
    ]
    rows.forEach((r, i) => {
      const y = 0.85 + i * 0.78
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: 0.5, y, w: 2.7, h: 0.68, fill: { color: C.red }, rectRadius: 0.08,
      })
      s.addText(r[0], {
        x: 0.65, y: y + 0.12, w: 2.4, h: 0.45, fontSize: 13, color: C.white, bold: true, margin: 0, valign: 'middle', isTextBox: true,
      })
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: 3.35, y, w: 6.15, h: 0.68, fill: { color: C.soft }, rectRadius: 0.08,
      })
      s.addText(r[1], {
        x: 3.55, y: y + 0.12, w: 5.8, h: 0.45, fontSize: 13, color: C.ink, margin: 0, valign: 'middle', isTextBox: true,
      })
    })
    s.addNotes(
      '1:50–2:55 · Giống bản cũ\n' +
      'Em nhấn mạnh sự liên tục: bảng mã, luyện thu, thi chuẩn theo quy trình gốc, tốc độ quen thuộc và hướng chép tay. ' +
      'Đặc biệt mục Thi chuẩn như bản gốc mô phỏng tự kiểm tra: mẫu, 50 nhóm, đầu điện, phiếu 30 phút, chấm theo nhóm.',
    )
  }

  pres.addSection({ title: 'Cải tiến' })

  // ========== 5. Tổng quan cải tiến ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Cải tiến' })
    s.addText('04', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Cải tiến so với bản cũ — nhìn tổng thể', {
      x: 1.05, y: 0.22, w: 8.5, h: 0.4, fontSize: 26, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })

    // Two columns
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 0.5, y: 0.9, w: 4.35, h: 3.85, fill: { color: 'F3EEEE' }, rectRadius: 0.12, shadow: shadow(),
    })
    s.addText('HỆ THỐNG CŨ', {
      x: 0.75, y: 1.1, w: 3.9, h: 0.35, fontSize: 14, color: C.old, bold: true, margin: 0, isTextBox: true,
    })
    s.addText(
      [
        'Ứng dụng desktop, gắn một máy',
        'Tập trung phát tín hiệu & kiểm tra thu',
        'Ít thống kê dài hạn theo ký tự yếu',
        'Ít lộ trình cá nhân hóa tự động',
        'Không có hỏi đáp / huấn luyện viên AI',
      ].map((t, i, arr) => ({
        text: t,
        options: { bullet: true, breakLine: i < arr.length - 1, paraSpaceAfter: 10 },
      })),
      { x: 0.75, y: 1.55, w: 3.9, h: 2.9, fontSize: 13, color: C.ink, margin: 0, isTextBox: true },
    )

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 5.15, y: 0.9, w: 4.35, h: 3.85, fill: { color: 'FFF0F0' }, rectRadius: 0.12, shadow: shadow(),
    })
    s.addText('MORSE PERSONAL', {
      x: 5.4, y: 1.1, w: 3.9, h: 0.35, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText(
      [
        'Web/PWA: điện thoại & máy tính, offline cốt lõi',
        'Thu + phát + thi + tiến bộ trong một vòng',
        'Thống kê phiên, ký tự yếu, cặp nhầm',
        'Koch / Farnsworth / thích ứng / phản xạ',
        'AI giải thích & gợi ý — không tự chấm Morse',
      ].map((t, i, arr) => ({
        text: t,
        options: { bullet: true, breakLine: i < arr.length - 1, paraSpaceAfter: 10 },
      })),
      { x: 5.4, y: 1.55, w: 3.9, h: 2.9, fontSize: 13, color: C.ink, margin: 0, isTextBox: true },
    )
    s.addNotes(
      '2:55–3:50 · Tổng quan cải tiến\n' +
      'Điểm khác then chốt: từ công cụ phát/kiểm tra trên desktop thành nền tảng tự học trên web, ' +
      'có dữ liệu tiến bộ và AI hỗ trợ. Phần chấm vẫn dựa bảng mã — AI không thay thầy chấm.',
    )
  }

  // ========== 6. Cải tiến luyện ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Cải tiến' })
    s.addText('05', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Cải tiến luyện tập & phản hồi', {
      x: 1.05, y: 0.22, w: 8.5, h: 0.4, fontSize: 26, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })

    const blocks = [
      { n: '01', t: 'Nhiều phương pháp', d: 'Tốc độ, Farnsworth, Koch, luyện thông minh theo ký tự yếu — chọn đúng giai đoạn học.' },
      { n: '02', t: 'Phản xạ có đo thời gian', d: 'Nghe một tín hiệu → trả lời ngay; lưu đúng/sai và thời gian phản hồi.' },
      { n: '03', t: 'Luyện phát (Space)', d: 'Nhấn ngắn/giữ lâu → dạng sóng tích/tà; phân tích nhịp và khoảng nghỉ.' },
      { n: '04', t: 'Chấm tệp âm thanh', d: 'Tải file Morse, xem nội dung/timeline ngay trên trình duyệt — không tải lên máy chủ.' },
      { n: '05', t: 'Tiến bộ & thi đa cấp', d: 'Lịch sử phiên, ký tự yếu; thi cơ bản/nâng cao + thi chuẩn như bản gốc.' },
      { n: '06', t: 'Lộ trình cá nhân', d: 'Bài luyện của tôi + Huấn luyện viên: từ số liệu thật → bước ôn tiếp theo.' },
    ]
    blocks.forEach((b, i) => {
      const col = i % 3
      const row = Math.floor(i / 3)
      const x = 0.5 + col * 3.1
      const y = 0.9 + row * 2.0
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y, w: 2.95, h: 1.8, fill: { color: C.soft }, rectRadius: 0.1, shadow: shadow(),
      })
      s.addText(b.n, {
        x: x + 0.2, y: y + 0.2, w: 1, h: 0.28, fontSize: 12, color: C.red, bold: true, margin: 0, isTextBox: true,
      })
      s.addText(b.t, {
        x: x + 0.2, y: y + 0.5, w: 2.55, h: 0.35, fontSize: 15, color: C.ink, bold: true, margin: 0, isTextBox: true,
      })
      s.addText(b.d, {
        x: x + 0.2, y: y + 0.95, w: 2.55, h: 0.65, fontSize: 12, color: C.muted, margin: 0, isTextBox: true,
      })
    })
    s.addNotes(
      '3:50–4:55 · Cải tiến luyện\n' +
      'Ngoài luyện thu quen thuộc, bản mới thêm phương pháp sư phạm (Koch, Farnsworth, thích ứng), phản xạ, ' +
      'luyện phát bằng Space, chấm file audio, thống kê và lộ trình. Đây là phần “vòng phản hồi” mà bản cũ chưa khép kín.',
    )
  }

  // ========== 7. Nền tảng + AI ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Cải tiến' })
    s.addText('06', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Nền tảng web & AI có kiểm soát', {
      x: 1.05, y: 0.22, w: 8.5, h: 0.4, fontSize: 26, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 0.5, y: 0.9, w: 4.35, h: 3.85, fill: { color: C.soft }, rectRadius: 0.12, shadow: shadow(),
    })
    s.addText('NỀN TẢNG', {
      x: 0.75, y: 1.1, w: 3.9, h: 0.3, fontSize: 13, color: C.navy, bold: true, margin: 0, isTextBox: true,
    })
    ;[
      ['PWA offline-first', 'Học/luyện/thi cốt lõi sau khi cache; không cần cài phần mềm desktop.'],
      ['Dữ liệu trên thiết bị', 'IndexedDB lưu phiên & cài đặt; đồng bộ máy khác là tùy chọn.'],
      ['Âm thanh Web Audio', 'Timeline Morse, nhiễu/profile; xuất MP3 luyện khi offline.'],
    ].forEach((it, i) => {
      const y = 1.55 + i * 0.95
      s.addText(it[0], {
        x: 0.75, y, w: 3.9, h: 0.28, fontSize: 14, color: C.ink, bold: true, margin: 0, isTextBox: true,
      })
      s.addText(it[1], {
        x: 0.75, y: y + 0.3, w: 3.9, h: 0.5, fontSize: 12, color: C.muted, margin: 0, isTextBox: true,
      })
    })

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 5.15, y: 0.9, w: 4.35, h: 3.85, fill: { color: 'FFF0F0' }, rectRadius: 0.12, shadow: shadow(),
    })
    s.addText('AI — RANH GIỚI RÕ', {
      x: 5.4, y: 1.1, w: 3.9, h: 0.3, fontSize: 13, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    ;[
      ['Hỏi đáp + RAG', 'Chat về Morse/ứng dụng theo kho tri thức.'],
      ['Huấn luyện viên', 'Giải thích tiến độ; đề xuất ≤3 bài, kiểm tra schema.'],
      ['Không tự chấm Morse', 'Bảng mã quyết định đúng/sai; AI chỉ giải thích & gợi ý.'],
      ['Có consent', 'Chỉ gửi tóm tắt khi người học bật chia sẻ.'],
    ].forEach((it, i) => {
      const y = 1.5 + i * 0.75
      s.addText(it[0], {
        x: 5.4, y, w: 3.9, h: 0.25, fontSize: 14, color: C.ink, bold: true, margin: 0, isTextBox: true,
      })
      s.addText(it[1], {
        x: 5.4, y: y + 0.26, w: 3.9, h: 0.4, fontSize: 12, color: C.muted, margin: 0, isTextBox: true,
      })
    })
    s.addNotes(
      '4:55–5:55 · Web & AI\n' +
      'Cải tiến hạ tầng: chạy trên trình duyệt, cài PWA, luyện offline. AI là lớp hỗ trợ: hỏi đáp, giải thích, gợi ý kế hoạch. ' +
      'Em nhấn mạnh: AI không thay bảng mã để chấm; người học quyết định có làm theo gợi ý hay không.',
    )
  }

  // ========== 8. Vòng khép kín ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Cải tiến' })
    s.addText('07', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Giá trị mới: vòng học khép kín', {
      x: 1.05, y: 0.22, w: 8.5, h: 0.4, fontSize: 26, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Bản cũ dừng ở phát & kiểm tra. Bản mới nối kết quả thành bước luyện tiếp theo.', {
      x: 0.5, y: 0.7, w: 9, h: 0.32, fontSize: 14, color: C.muted, margin: 0, isTextBox: true,
    })

    const steps = [
      { t: 'Làm quen', d: 'Bảng mã\nHọc ký hiệu' },
      { t: 'Luyện', d: 'Thu / phát\nPhản xạ · Thi' },
      { t: 'Phản hồi', d: 'Đúng–sai\nThời gian · Nhịp' },
      { t: 'Lưu trữ', d: 'Phiên luyện\nTrên thiết bị' },
      { t: 'Định hướng', d: 'Ký tự yếu\nCoach / AI' },
    ]
    steps.forEach((st, i) => {
      const x = 0.4 + i * 1.9
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x, y: 1.4, w: 1.7, h: 2.4, fill: { color: i === 4 ? 'FFF0F0' : C.soft }, rectRadius: 0.1, shadow: shadow(),
      })
      s.addShape(pres.shapes.OVAL, {
        x: x + 0.55, y: 1.65, w: 0.55, h: 0.55, fill: { color: C.red },
      })
      s.addText(String(i + 1), {
        x: x + 0.55, y: 1.72, w: 0.55, h: 0.4, fontSize: 16, color: C.white, bold: true, align: 'center', margin: 0, isTextBox: true,
      })
      s.addText(st.t, {
        x: x + 0.1, y: 2.4, w: 1.5, h: 0.35, fontSize: 14, color: C.ink, bold: true, align: 'center', margin: 0, isTextBox: true,
      })
      s.addText(st.d, {
        x: x + 0.1, y: 2.85, w: 1.5, h: 0.7, fontSize: 12, color: C.muted, align: 'center', margin: 0, isTextBox: true,
      })
      if (i < steps.length - 1) {
        s.addText('→', {
          x: x + 1.55, y: 2.35, w: 0.4, h: 0.35, fontSize: 18, color: C.red, bold: true, margin: 0, isTextBox: true,
        })
      }
    })
    s.addText('Demo nhanh gợi ý: /reflex → /send hoặc /exam/standard → /progress → /coach', {
      x: 0.5, y: 4.15, w: 9, h: 0.35, fontSize: 13, color: C.navy, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Mỗi mũi tên là dữ liệu thật từ lần luyện — không phải lời khuyên chung chung.', {
      x: 0.5, y: 4.55, w: 9, h: 0.3, fontSize: 12, color: C.muted, margin: 0, isTextBox: true,
    })
    s.addNotes(
      '5:55–6:50 · Vòng khép kín\n' +
      'Đây là thông điệp trung tâm: không chỉ “phát Morse hay hơn”, mà biến mỗi lần luyện thành dữ liệu để chọn bước tiếp. ' +
      'Nếu còn thời gian, mở nhanh phản xạ hoặc thi chuẩn rồi chỉ trang Tiến bộ / Coach.',
    )
  }

  pres.addSection({ title: 'Kết' })

  // ========== 9. Giới hạn ==========
  {
    const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Kết' })
    s.addText('08', {
      x: 0.5, y: 0.28, w: 0.6, h: 0.28, fontSize: 14, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Giới hạn trung thực & hướng tiếp', {
      x: 1.05, y: 0.22, w: 8.5, h: 0.4, fontSize: 26, color: C.ink, bold: true, margin: 0, isTextBox: true,
    })

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 0.5, y: 0.9, w: 4.35, h: 3.7, fill: { color: C.soft }, rectRadius: 0.12,
    })
    s.addText('CHƯA KHẲNG ĐỊNH', {
      x: 0.75, y: 1.15, w: 3.9, h: 0.3, fontSize: 13, color: C.old, bold: true, margin: 0, isTextBox: true,
    })
    s.addText(
      [
        'Chưa có số liệu thử nghiệm người học để tuyên bố % cải thiện.',
        'AI/RAG cần mạng & quota; không thay thế luyện cốt lõi offline.',
        'Chất lượng chấm file phụ thuộc nhiễu và tín hiệu đầu vào.',
        'Thi chuẩn mô phỏng quy trình gốc — một số chi tiết nhịp vẫn đang đối chiếu.',
      ].map((t, i, arr) => ({
        text: t,
        options: { bullet: true, breakLine: i < arr.length - 1, paraSpaceAfter: 12 },
      })),
      { x: 0.75, y: 1.55, w: 3.9, h: 2.8, fontSize: 13, color: C.ink, margin: 0, isTextBox: true },
    )

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 5.15, y: 0.9, w: 4.35, h: 3.7, fill: { color: 'FFF0F0' }, rectRadius: 0.12,
    })
    s.addText('HƯỚNG TIẾP THEO', {
      x: 5.4, y: 1.15, w: 3.9, h: 0.3, fontSize: 13, color: C.red, bold: true, margin: 0, isTextBox: true,
    })
    s.addText(
      [
        'Đo trước–sau với thi chuẩn (ví dụ 40 chữ/phút).',
        'Đánh giá RAG (Hit@K, độ bám nguồn) tách khỏi độ đúng câu trả lời.',
        'Tinh chỉnh trải nghiệm mobile & viết tay.',
        'Hoàn thiện phương án dự phòng khi AI lỗi / hết lượt.',
      ].map((t, i, arr) => ({
        text: t,
        options: { bullet: true, breakLine: i < arr.length - 1, paraSpaceAfter: 12 },
      })),
      { x: 5.4, y: 1.55, w: 3.9, h: 2.8, fontSize: 13, color: C.ink, margin: 0, isTextBox: true },
    )
    s.addNotes(
      '6:50–7:35 · Giới hạn\n' +
      'Em không đưa tỷ lệ cải thiện khi chưa có thử nghiệm. AI phụ thuộc mạng. ' +
      'Hướng tiếp: đo hiệu quả bằng thi chuẩn trước–sau, đánh giá RAG, và hoàn thiện trải nghiệm thực tế.',
    )
  }

  // ========== 10. Kết luận ==========
  {
    const s = pres.addSlide({ masterName: 'TITLE_DARK', sectionTitle: 'Kết' })
    s.addText('KẾT LUẬN', {
      x: 0.5, y: 1.0, w: 9, h: 0.35, fontSize: 14, color: 'FFD6D6', bold: true, margin: 0, isTextBox: true,
    })
    s.addText('Giữ nền tảng luyện thu quen thuộc.\nMở rộng thành vòng tự học có dữ liệu.', {
      x: 0.5, y: 1.5, w: 9, h: 1.1, fontSize: 28, color: C.white, bold: true, margin: 0, isTextBox: true,
    })

    const points = [
      'Giống cũ: nghe mẫu, luyện thu, thi chuẩn theo quy trình gốc, chấm bằng bảng mã.',
      'Cải tiến: web/PWA, đa phương pháp, phản xạ–phát–thống kê, AI giải thích/gợi ý có kiểm soát.',
      'Người học quyết định; AI không thay thế thao tác nghe/gõ và không tự chấm Morse.',
    ]
    points.forEach((p, i) => {
      s.addText(`${i + 1}.  ${p}`, {
        x: 0.5, y: 2.85 + i * 0.45, w: 9, h: 0.4, fontSize: 14, color: 'FFE8E8', margin: 0, isTextBox: true,
      })
    })
    s.addText('Xin cảm ơn thầy cô và các bạn.', {
      x: 0.5, y: 4.5, w: 9, h: 0.35, fontSize: 16, color: C.white, bold: true, margin: 0, isTextBox: true,
    })
    s.addNotes(
      '7:35–8:00 · Kết\n' +
      'Tóm lại: Morse Personal kế thừa quy trình luyện thu của hệ thống cũ và bổ sung vòng phản hồi, đa nền tảng và AI hỗ trợ có ranh giới. ' +
      'Em xin cảm ơn và sẵn sàng trao đổi.',
    )
  }

  await pres.writeFile({ fileName: OUT })

  try {
    if (!process.env.NODE_PATH) {
      process.env.NODE_PATH = path.join(ROOT, 'node_modules')
    }
    const { applyTheme } = require(APPLY_THEME)
    await applyTheme(OUT, THEME)
  } catch (err) {
    console.warn('applyTheme skipped:', err.message)
  }

  console.log('Wrote', OUT)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
