// Đọc / ghi Excel cho trang quản lý. exceljs được tải động (chỉ khi cán bộ dùng tới), không nằm trong gói chính.

type ExcelJS = typeof import('exceljs')
const load = async (): Promise<ExcelJS> => {
  const mod = await import('exceljs') as unknown as ExcelJS & { default?: ExcelJS }
  return (mod.default ?? mod) as ExcelJS
}

/** Một dòng đọc từ file Excel. Chỉ họ tên là bắt buộc; tên đăng nhập + mật khẩu do hệ thống tự tạo. */
export interface AccountRow { full_name: string; username: string; platoon: string }

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const toBlob = (buf: ArrayBuffer) => new Blob([buf], { type: XLSX_TYPE })

function styleHeader(ws: import('exceljs').Worksheet) {
  const h = ws.getRow(1)
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7A1F2B' } }
  h.alignment = { vertical: 'middle' }
  h.height = 22
  ws.views = [{ state: 'frozen', ySplit: 1 }]
}

const MAX_ROWS = 300
const RED = 'FFB11A2E'

/**
 * File mẫu tạo tài khoản hàng loạt — chỉ cần điền HỌ TÊN (và chọn ĐƠN VỊ nếu có nhiều đơn vị).
 * Có sẵn hàm hỗ trợ: STT tự đánh, cột "Kiểm tra" báo thiếu/trùng, danh sách đơn vị thả xuống,
 * trang "Don vi" tự đếm số người mỗi đơn vị. Tên đăng nhập + mật khẩu do hệ thống tự tạo khi nhập.
 * @param units nhãn đơn vị cho danh sách thả xuống ("Trung đội 1 · Đại đội 1"); rỗng = cán bộ trung đội (không cần cột đơn vị).
 */
export async function accountTemplate(units: string[] = []): Promise<Blob> {
  const ExcelJS = await load()
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Danh sách')
  const withUnit = units.length > 0
  const cols = [
    { header: 'STT', key: 'stt', width: 6 },
    { header: 'Họ và tên', key: 'full_name', width: 30 },
    ...(withUnit ? [{ header: 'Đơn vị', key: 'platoon', width: 30 }] : []),
    { header: 'Tên đăng nhập (tùy chọn)', key: 'username', width: 24 },
    { header: 'Kiểm tra', key: 'check', width: 30 },
  ]
  ws.columns = cols
  styleHeader(ws)
  const col = (key: string) => String.fromCharCode(65 + cols.findIndex(c => c.key === key))
  const [cN, cU, cL, cK] = [col('full_name'), withUnit ? col('platoon') : '', col('username'), col('check')]
  ws.getCell(`${cN}1`).note = 'Bắt buộc. Gõ đầy đủ có dấu, VD: Nguyễn Văn An'
  if (withUnit) ws.getCell(`${cU}1`).note = 'Chọn từ danh sách thả xuống (bấm vào ô để hiện mũi tên)'
  ws.getCell(`${cL}1`).note = 'Để TRỐNG để hệ thống tự tạo từ họ tên (VD: Nguyễn Văn An → annv). Chỉ điền nếu muốn đặt riêng.'
  ws.getCell(`${cK}1`).note = 'Tự kiểm tra, không cần điền'

  const last = MAX_ROWS + 1
  for (let r = 2; r <= last; r++) {
    ws.getCell(`A${r}`).value = { formula: `IF(TRIM(${cN}${r})="","",COUNTA($${cN}$2:${cN}${r}))` } as never
    const unitCheck = withUnit ? `IF(${cU}${r}="","⚠ Chưa chọn đơn vị",` : ''
    const close = withUnit ? ')' : ''
    ws.getCell(`${cK}${r}`).value = {
      formula: `IF(TRIM(${cN}${r})="","",IF(LEN(TRIM(${cN}${r}))<4,"⚠ Họ tên quá ngắn",${unitCheck}IF(COUNTIF($${cN}$2:$${cN}$${last},${cN}${r})>1,"⚠ Trùng họ tên — kiểm tra lại","✓ Hợp lệ"))${close})`,
    } as never
    if (withUnit) ws.getCell(`${cU}${r}`).dataValidation = {
      type: 'list', allowBlank: true, formulae: [`'Don vi'!$A$2:$A$${units.length + 1}`],
      showErrorMessage: true, errorTitle: 'Đơn vị không hợp lệ', error: 'Hãy chọn đơn vị trong danh sách thả xuống.',
    }
  }
  ws.getColumn('A').alignment = { horizontal: 'center' }
  ws.getColumn('A').font = { color: { argb: 'FF7A6E63' } }
  ws.getColumn('username').numFmt = '@'
  ws.addConditionalFormatting({
    ref: `${cK}2:${cK}${last}`,
    rules: [
      { type: 'containsText', operator: 'containsText', text: '⚠', priority: 1, style: { font: { color: { argb: RED }, bold: true } } },
      { type: 'containsText', operator: 'containsText', text: '✓', priority: 2, style: { font: { color: { argb: 'FF15803D' } } } },
    ],
  } as never)
  // Dòng ví dụ (xóa hoặc ghi đè)
  ws.getCell(`${cN}2`).value = 'Nguyễn Văn An'
  if (withUnit) ws.getCell(`${cU}2`).value = units[0]!

  if (withUnit) {
    const du = wb.addWorksheet('Don vi')
    du.columns = [{ header: 'Đơn vị', key: 'u', width: 34 }, { header: 'Số người trong file', key: 'n', width: 20 }]
    styleHeader(du)
    units.forEach((u, i) => { du.getCell(`A${i + 2}`).value = u; du.getCell(`B${i + 2}`).value = { formula: `COUNTIF('Danh sách'!$${cU}$2:$${cU}$${last},A${i + 2})` } as never })
    const tot = units.length + 2
    du.getCell(`A${tot}`).value = 'Tổng cộng'
    du.getCell(`A${tot}`).font = { bold: true }
    du.getCell(`B${tot}`).value = { formula: `SUM(B2:B${tot - 1})` } as never
    du.getCell(`B${tot}`).font = { bold: true }
  }

  const guide = wb.addWorksheet('Hướng dẫn')
  guide.columns = [{ width: 4 }, { width: 100 }]
  guide.addRows([
    ['', 'CÁCH ĐIỀN (chỉ mất vài phút)'],
    ['1', 'Ở trang "Danh sách", gõ HỌ VÀ TÊN mỗi học viên một dòng (dòng 2 là ví dụ, ghi đè lên).'],
    ...(withUnit ? [['2', 'Ở cột "Đơn vị", bấm vào ô rồi chọn trung đội trong danh sách thả xuống. Có thể sao chép (Ctrl+C / Ctrl+V) cho nhiều dòng.']] : []),
    [withUnit ? '3' : '2', 'Cột "Tên đăng nhập" để TRỐNG: hệ thống tự tạo từ họ tên (Nguyễn Văn An → annv; trùng thì annv2, annv3…).'],
    [withUnit ? '4' : '3', 'Xem cột "Kiểm tra": dòng nào báo ⚠ thì sửa lại. STT tự đánh số.'],
    [withUnit ? '5' : '4', 'Lưu file, vào Quản lý → Tài khoản → Nhập từ Excel → chọn file → xem trước → Tạo.'],
    [withUnit ? '6' : '5', 'TẢI NGAY file kết quả: có tên đăng nhập + mật khẩu tự tạo của từng người (mật khẩu chỉ hiện một lần).'],
    [],
    ['', 'Tổng số học viên trong file:'],
    ['', { formula: `COUNTA('Danh sách'!${cN}2:${cN}${last})` } as never],
    [],
    ['', `Tối đa ${MAX_ROWS} người mỗi lần nhập. Học viên bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên.`],
  ])
  guide.getRow(1).font = { bold: true, size: 13, color: { argb: RED } }
  guide.getRow(withUnit ? 9 : 8).font = { bold: true }
  guide.getRow(withUnit ? 10 : 9).font = { bold: true, size: 14 }
  wb.views = [{ x: 0, y: 0, width: 10000, height: 20000, firstSheet: 0, activeTab: 0, visibility: 'visible' }] as never
  return toBlob(await wb.xlsx.writeBuffer() as ArrayBuffer)
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '')
const HEADER_KEYS: Record<string, keyof AccountRow> = {
  hovaten: 'full_name', hoten: 'full_name', ten: 'full_name',
  tendangnhap: 'username', tendangnhaptuychon: 'username', taikhoan: 'username', username: 'username',
  trungdoi: 'platoon', donvi: 'platoon',
}
function cellText(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'object') {
    const o = v as { text?: string; result?: unknown; richText?: { text: string }[] }
    if (o.richText) return o.richText.map(r => r.text).join('')
    if (o.text != null) return String(o.text)
    if (o.result != null) return String(o.result)
  }
  return String(v)
}

/** Đọc danh sách tài khoản từ file Excel (sheet đầu tiên, dòng 1 là tiêu đề). */
export async function readAccounts(file: File): Promise<AccountRow[]> {
  const ExcelJS = await load()
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(await file.arrayBuffer())
  const ws = wb.worksheets[0]
  if (!ws) throw new Error('File không có trang tính nào.')
  const map: Record<number, keyof AccountRow> = {}
  ws.getRow(1).eachCell((cell, col) => { const k = HEADER_KEYS[norm(cellText(cell.value))]; if (k) map[col] = k })
  if (!Object.values(map).includes('full_name')) throw new Error('Không thấy cột "Họ và tên" ở dòng 1. Hãy dùng file mẫu.')
  const rows: AccountRow[] = []
  ws.eachRow((row, i) => {
    if (i === 1) return
    const r: AccountRow = { full_name: '', username: '', platoon: '' }
    row.eachCell((cell, col) => { const k = map[col]; if (k) r[k] = cellText(cell.value).trim() })
    if (r.full_name) rows.push(r)
  })
  return rows
}

/** Ghi bảng đơn giản ra Excel (kết quả tạo tài khoản, bảng điểm…). */
export async function writeTable(sheet: string, columns: { header: string; key: string; width?: number }[], rows: Record<string, unknown>[], title?: string): Promise<Blob> {
  const ExcelJS = await load()
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(sheet.slice(0, 31))
  ws.columns = columns.map(c => ({ header: c.header, key: c.key, width: c.width ?? 16 }))
  styleHeader(ws)
  rows.forEach(r => ws.addRow(r))
  if (title) { ws.spliceRows(1, 0, [title]); ws.getRow(1).font = { bold: true, size: 13 }; ws.views = [{ state: 'frozen', ySplit: 2 }] }
  return toBlob(await wb.xlsx.writeBuffer() as ArrayBuffer)
}
