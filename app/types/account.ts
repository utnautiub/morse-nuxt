// Kiểu dữ liệu tài khoản / đơn vị / kiểm tra, dùng chung cho trình duyệt và server.

export type AppRole = 'admin' | 'company' | 'platoon' | 'student' | 'independent'
export type UnitKind = 'battalion' | 'company' | 'platoon'

/** Chỉ tiêu luyện tập của đơn vị: phút mỗi ngày, độ chính xác tối thiểu (0–1), ghi chú của cán bộ. */
export interface UnitTarget { min: number; acc?: number | null; note?: string }
export interface Unit { id: string; name: string; kind: UnitKind; parent_id: string | null; target?: UnitTarget | null }

export interface Profile {
  id: string
  username: string
  full_name: string
  rank: string
  role: AppRole
  unit_id: string | null
  must_change_password: boolean
  disabled: boolean
  /** Người dùng tự do: đồng ý hiện tên trên bảng xếp hạng "Người tự học". */
  leaderboard_opt_in?: boolean
  created_at?: string
}

export interface PresenceRow {
  user_id: string
  page: string
  label: string
  activity: PresenceActivity
  idle: boolean
  updated_at: string
}
export interface PresenceActivity {
  /** Đang trong bài luyện/thi (chế độ tập trung). */
  focus?: 'training' | 'reflex' | 'exam' | ''
  todayMin?: number
  todaySessions?: number
  lastAcc?: number | null
  lastCpm?: number | null
  lastMode?: string
  weak?: string[]
}

export type ExamMode = 'basic' | 'advanced'
export interface Exam {
  id: string; created_by: string; unit_id: string; title: string; mode: ExamMode
  speed: number; per_stage: number; status: 'open' | 'closed'; created_at: string
}
export type AssignmentStatus = 'sent' | 'started' | 'submitted' | 'cancelled'
export interface ExamAssignment {
  id: string; exam_id: string; user_id: string; status: AssignmentStatus
  score: number | null; acc: number | null; correct: number | null; wrong: number | null; n: number | null
  grade: string | null; per: Record<string, [number, number]> | null; conf: Record<string, Record<string, number>> | null
  blur_count: number; duration_s: number | null
  created_at: string; started_at: string | null; submitted_at: string | null
  /** Bài làm dở đã tự lưu (đang làm). */
  draft?: { letters: string[]; digits: string[] } | null
  draft_at?: string | null
  /** Hệ thống thu bài khi cán bộ đóng bài. */
  auto_submitted?: boolean
}

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: 'Tiểu đoàn (quản trị)',
  company: 'Cán bộ đại đội',
  platoon: 'Cán bộ trung đội',
  student: 'Học viên',
  independent: 'Người dùng tự do',
}
export const isManager = (r: AppRole | null | undefined): boolean => r === 'admin' || r === 'company' || r === 'platoon'

/** Tên đăng nhập: chữ thường không dấu, số, dấu chấm/gạch; 3–32 ký tự. */
export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/
export function normalizeUsername(raw: string): string {
  return String(raw || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd')
    .toLowerCase().trim().replace(/\s+/g, '.')
}
export const PASSWORD_MIN = 8

/**
 * Tên đăng nhập gợi ý từ họ tên: tên + chữ cái đầu họ, đệm (không dấu).
 * "Nguyễn Văn An" → "annv", "Lê Thị Thu Hà" → "haltt". Máy chủ thêm số nếu trùng (annv2, annv3…).
 */
export function usernameFromName(fullName: string): string {
  const words = fullName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
  if (!words.length) return 'hocvien'
  const given = words[words.length - 1]!
  const base = (given + words.slice(0, -1).map(w => w[0]).join('')).slice(0, 24)
  return base.length >= 3 ? base : (base + 'hv').slice(0, 24)
}

/** Tên hiển thị đơn vị duy nhất trong file Excel: "Trung đội 1 · Đại đội 1". */
export const UNIT_SEP = ' · '
