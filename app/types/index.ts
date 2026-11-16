// Kiểu dữ liệu dùng chung toàn ứng dụng.

export type ProfileId =
  | 'clean' | 'light' | 'medium' | 'heavy' | 'fading' | 'weak' | 'drift' | 'qrm' | 'qrn' | 'nearfar' | 'mixed' | 'custom'
export type NoiseKind = 'white' | 'real'

/** Cài đặt chung (áp dụng cho mọi mục luyện tập). */
export interface Settings {
  gpm: number            // nhóm/phút (1 nhóm = 5 ký tự)
  tone: number           // Hz
  vol: number            // 0–100
  rise: number           // ms, thời gian lên/xuống xung
  pitchJitter: number    // ± Hz ngẫu nhiên mỗi lần phát
  distortion: number     // 0–100
  charSpace: number      // hệ số giãn cách giữa ký tự (Farnsworth)
  wordSpace: number      // hệ số giãn cách giữa nhóm/từ
  profile: ProfileId
  noise: NoiseKind       // dùng khi profile = 'custom'
  noiseVol: number       // 0–100
  randomize: boolean
  abbrev: boolean        // phát số tắt
  header: boolean        // phát dấu mở đầu/kết thúc bản điện
  hideAnswerByDefault: boolean // ẩn mã và nội dung bản điện khi bắt đầu phát
}
export interface Preset { id: string; name: string; s: Partial<Settings>; builtin?: boolean }
export interface Goals { cpm: number; acc: number; minutes: number }

export interface TimelineEvent { s: number; d: number }
export interface TimelineChar { idx: number; ch: string; s: number; e: number }
export interface Timeline { src: string; events: TimelineEvent[]; chars: TimelineChar[]; total: number }
export interface TimingOpts {
  cpm?: number; farn?: number; charSpace?: number; wordSpace?: number; abbrev?: boolean
  /** Với bản điện chia nhóm ký tự cố định, số đơn vị nghỉ giữa hai nhóm. */
  groupSize?: number; groupSpaceUnits?: number
  /** Số đơn vị nghỉ ngay trước/sau dấu mở "=" và dấu kết "+" của bản điện. Mặc định 7 (khớp mốc 11:11 của phần mềm cũ); hiệu chuẩn bằng scripts/calibrate-morse.ts. */
  frameGapUnits?: number
  ramp?: { from: number; to: number } | null
}

/** Tham số cụ thể cho một lần phát (đã ngẫu nhiên hóa). */
export interface Env {
  id: string; type?: NoiseKind; noise: number; sig?: number
  fade?: number; fadeRate?: number; drift?: number
  qrm?: number; qrmOffset?: number; qrmCpm?: number; qrn?: number
  swell?: number; swellPeriod?: number; swellPhase?: number
}
export interface PlayOpts {
  tone: number; vol: number; rise: number; distortion: number; pitchJitter: number
  profile: ProfileId; noise: NoiseKind; noiseVol: number; randomize: boolean
  env?: Env
}

export type PerChar = Record<string, [number, number]>        // ký tự → [số lần, số lần đúng]
export type Confusions = Record<string, Record<string, number>> // ký tự gửi → ký tự nhận nhầm → số lần
export interface AlignResult {
  per: PerChar; conf: Confusions
  correct: number; wrong: number; missed: number; extra: number; n: number; acc: number
}
export interface GroupGrade {
  rows: { ans: string; got: string; exact: boolean; ok: number }[]
  groups: number; exact: number; chars: number; okChars: number; score: number
}

/** Một lượt phản xạ theo ký tự; được lưu cùng session để tự đồng bộ giữa thiết bị. */
export interface ReflexReview {
  character: string
  correct: boolean
  latencyMs: number
  cpm: number
  at: number
}

/** Một lần luyện / thi (đơn vị lưu trữ và đồng bộ). */
export interface Session extends Partial<AlignResult> {
  id?: string
  ts: number; mode: string; cpm?: number; groups?: number; sec?: number
  n: number; acc: number; per: PerChar; conf: Confusions
  correct: number; wrong: number; missed: number
  kind?: string; profile?: string; name?: string; legacy?: boolean
  sL?: number; sD?: number; avg?: number; avgMs?: number
  reflexReviews?: ReflexReview[]
}

/** Bản ghi trong kho offline. */
export interface DbRecord<T = unknown> {
  id: string; type: string; data: T; updatedAt: number; deleted: boolean; dirty?: 0 | 1
}

export interface CharEntry { n: number; ok: number; raw: number; rawOk: number; acc: number }
export type CharTable = Record<string, CharEntry>
export interface DayStat {
  key: string; d: Date; n: number; count: number
  acc: number | null; cpm: number | null; cpmMax: number | null; min: number
}
export interface StreakInfo { current: number; best: number; today: boolean; totalMin: number; week: boolean[] }
export interface AdaptiveWeight { c: string; w: number; state: 'new' | 'ok' | 'weak' }

export interface MessageKind {
  id: string; label: string; unit: string; max: number; def: number; header?: boolean
}
export interface CharGroup {
  id: string; title: string; desc: string; abbrev?: boolean; pair?: boolean
  rows: { label: string; chars: string[] }[]
}

export type SyncState = 'off' | 'idle' | 'offline' | 'syncing' | 'ok' | 'error'
export interface SyncStatus { state: SyncState; last: number; error: string; pending: number }
