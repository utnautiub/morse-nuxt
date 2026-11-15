// Bài thi chuẩn theo quy trình của phần mềm huấn luyện thu tín hiệu báo Morse (bản gốc, mục "Tự kiểm tra thu bản điện").
//
// Quy trình (theo tài liệu hướng dẫn nhúng trong bản gốc):
//   1. 02 bản điện chữ mẫu  → 2. bản điện chữ chính thức (50 nhóm)
//   3. 02 bản điện số mẫu   → 4. bản điện số chính thức (50 nhóm, số tắt)
//   Phát có đầu điện ("=" … "+") ở 75 hoặc 40 chữ/phút; nhập lại bản điện theo khuôn mẫu trong tối đa 30 phút;
//   chấm theo nhóm, điểm = số nhóm đúng hoàn toàn / tổng nhóm × 10; điểm trung bình của hai phần.
// Số nhóm của bản điện mẫu tài liệu không nêu: dùng SAMPLE_GROUPS (chỉnh tại đây nếu đối chiếu được với bản gốc).
import type { AlignResult, GroupGrade, TimingOpts } from '../../types'
import { alignGroups, DIGITS, LETTERS, mergeAlign, randomGroups, gradeGroups } from '../morse'
import { frame, newNr } from '../messages'
import { TIMING_CALIBRATION } from '../../config/training'

export const STANDARD_EXAM = { speeds: [75, 40] as const, officialGroups: 50, sampleGroups: 5, sampleCount: 2, entryMinutes: 30, groupSize: 5 } as const
export type StandardSpeed = (typeof STANDARD_EXAM.speeds)[number]
export type StandardPhaseId = 'sample-letters' | 'letters' | 'sample-digits' | 'digits'

export interface StandardPhase {
  id: StandardPhaseId
  title: string
  digits: boolean
  official: boolean
  /** Một hoặc nhiều bản điện (bản mẫu có 2 bản, bản chính thức có 1). */
  messages: string[][]
}
export interface StandardExam { nr: string; speed: StandardSpeed; phases: StandardPhase[] }

type Rnd = () => number
const msgs = (n: number, groups: number, pool: string[], rnd: Rnd) => Array.from({ length: n }, () => randomGroups(groups, pool, STANDARD_EXAM.groupSize, rnd))

export function makeStandardExam(speed: StandardSpeed = 75, rnd: Rnd = Math.random): StandardExam {
  const { sampleGroups, sampleCount, officialGroups } = STANDARD_EXAM
  return {
    nr: newNr(), speed,
    phases: [
      { id: 'sample-letters', title: 'Bản điện chữ mẫu', digits: false, official: false, messages: msgs(sampleCount, sampleGroups, LETTERS, rnd) },
      { id: 'letters', title: 'Bản điện chữ chính thức', digits: false, official: true, messages: msgs(1, officialGroups, LETTERS, rnd) },
      { id: 'sample-digits', title: 'Bản điện số mẫu', digits: true, official: false, messages: msgs(sampleCount, sampleGroups, DIGITS, rnd) },
      { id: 'digits', title: 'Bản điện số chính thức', digits: true, official: true, messages: msgs(1, officialGroups, DIGITS, rnd) },
    ],
  }
}

/** Nội dung phát đi của một bản điện: có đầu điện "= … +". */
export const standardPlayText = (groups: string[]): string => frame(groups.join(' '), { header: true })

/**
 * Tham số thời gian của bài thi chuẩn: độc lập với cài đặt cá nhân (giãn cách Farnsworth, số tắt…) để mọi người thi cùng một chuẩn.
 * Phần số dùng số tắt như bản gốc.
 */
export function standardTiming(speed: number, digits: boolean): TimingOpts {
  return {
    cpm: speed, charSpace: 1, wordSpace: 1, abbrev: digits, groupSize: STANDARD_EXAM.groupSize,
    groupSpaceUnits: TIMING_CALIBRATION.groupSpaceUnits, frameGapUnits: TIMING_CALIBRATION.frameGapUnits,
  }
}

export interface StandardGrade {
  letters: GroupGrade
  digits: GroupGrade
  /** Điểm trung bình của hai phần (thang 10). */
  average: number
  align: AlignResult
}
/** Chuẩn hóa ô nhập: chữ hoa, bỏ ký tự ngoài bảng của phần đó, tối đa 5 ký tự. */
export function cleanCell(value: string, digits: boolean): string {
  const ok = digits ? /[0-9]/ : /[A-Z]/
  return [...value.toUpperCase()].filter(ch => ok.test(ch)).slice(0, STANDARD_EXAM.groupSize).join('')
}

export function gradeStandardExam(answer: { letters: string[]; digits: string[] }, typed: { letters: string[]; digits: string[] }): StandardGrade {
  const letters = gradeGroups(answer.letters, typed.letters)
  const digits = gradeGroups(answer.digits, typed.digits)
  const average = Math.round(((letters.score + digits.score) / 2) * 10) / 10
  const align = mergeAlign([alignGroups(answer.letters, typed.letters), alignGroups(answer.digits, typed.digits)])
  return { letters, digits, average, align }
}
