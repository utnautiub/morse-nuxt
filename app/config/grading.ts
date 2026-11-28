// Thang điểm và xếp loại dùng chung cho trình duyệt và server (không import Vue/Nuxt).

export type GradeId = 'gioi' | 'kha' | 'dat' | 'khong-dat'

/** Ngưỡng xếp loại trên thang điểm 10 (điểm = tỉ lệ ký tự đúng × 10). */
export const GRADE_THRESHOLDS: { id: GradeId; label: string; min: number }[] = [
  { id: 'gioi', label: 'Giỏi', min: 8 },
  { id: 'kha', label: 'Khá', min: 6.5 },
  { id: 'dat', label: 'Đạt', min: 5 },
  { id: 'khong-dat', label: 'Không đạt', min: 0 },
]

/** Điểm thang 10, làm tròn 0,1. */
export const scoreFromAcc = (acc: number): number => Math.round(Math.max(0, Math.min(1, acc)) * 100) / 10

export function gradeOf(score: number): { id: GradeId; label: string } {
  const g = GRADE_THRESHOLDS.find(t => score >= t.min) ?? GRADE_THRESHOLDS[GRADE_THRESHOLDS.length - 1]!
  return { id: g.id, label: g.label }
}

export const gradeLabel = (id: string | null | undefined): string => GRADE_THRESHOLDS.find(g => g.id === id)?.label ?? '—'
