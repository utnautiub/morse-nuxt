import type { AlignResult, GroupGrade } from '../../types'

const clean = (x: string) => x.toUpperCase().replace(/\s+/g, '')

/** Căn chỉnh bài thu tự do với bản phát (khoảng cách chỉnh sửa): đúng / sai / bỏ sót / thừa theo từng ký tự. */
export function alignStats(sent: string, typed: string): AlignResult {
  const a = clean(sent), b = clean(typed), n = a.length, m = b.length
  const D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = 0; i <= n; i++) D[i]![0] = i
  for (let j = 0; j <= m; j++) D[0]![j] = j
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    D[i]![j] = Math.min(D[i - 1]![j]! + 1, D[i]![j - 1]! + 1, D[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
  const r: AlignResult = { per: {}, conf: {}, correct: 0, wrong: 0, missed: 0, extra: 0, n, acc: 0 }
  const hit = (c: string, ok: boolean) => { const e = (r.per[c] ||= [0, 0]); e[0]++; if (ok) e[1]++ }
  let i = n, j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i]![j] === D[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      if (a[i - 1] === b[j - 1]) { r.correct++; hit(a[i - 1]!, true) }
      else { r.wrong++; hit(a[i - 1]!, false); const c = (r.conf[a[i - 1]!] ||= {}); c[b[j - 1]!] = (c[b[j - 1]!] || 0) + 1 }
      i--; j--
    } else if (i > 0 && D[i]![j] === D[i - 1]![j]! + 1) { r.missed++; hit(a[i - 1]!, false); i-- }
    else { r.extra++; j-- }
  }
  r.acc = n ? r.correct / n : 0
  return r
}

/** Căn theo từng nhóm, theo vị trí ký tự (bài thi nhập theo ô). */
export function alignGroups(answers: string[], typed: string[]): AlignResult {
  const r: AlignResult = { per: {}, conf: {}, correct: 0, wrong: 0, missed: 0, extra: 0, n: 0, acc: 0 }
  answers.forEach((g, i) => {
    const t = (typed[i] || '').toUpperCase()
    for (let k = 0; k < g.length; k++) {
      const c = g[k]!, got = t[k]
      r.n++
      const e = (r.per[c] ||= [0, 0]); e[0]++
      if (!got) r.missed++
      else if (got === c) { r.correct++; e[1]++ }
      else { r.wrong++; const q = (r.conf[c] ||= {}); q[got] = (q[got] || 0) + 1 }
    }
    if (t.length > g.length) r.extra += t.length - g.length
  })
  r.acc = r.n ? r.correct / r.n : 0
  return r
}

/** Chấm điểm theo nhóm: điểm = số nhóm đúng hoàn toàn / tổng nhóm × 10. */
export function gradeGroups(answer: string[], typed: string[]): GroupGrade {
  const rows = answer.map((g, i) => {
    const t = (typed[i] || '').toUpperCase().trim()
    let ok = 0
    for (let k = 0; k < g.length; k++) if (t[k] === g[k]) ok++
    return { ans: g, got: t, exact: t === g, ok }
  })
  const groups = rows.length, exact = rows.filter(r => r.exact).length
  const chars = rows.reduce((s, r) => s + r.ans.length, 0), okChars = rows.reduce((s, r) => s + r.ok, 0)
  return { rows, groups, exact, chars, okChars, score: groups ? Math.round((exact / groups) * 100) / 10 : 0 }
}

/** Gộp thống kê của nhiều phần (ví dụ phần chữ + phần số của một bài thi). */
export function mergeAlign(parts: AlignResult[]): AlignResult {
  const out: AlignResult = { per: {}, conf: {}, correct: 0, wrong: 0, missed: 0, extra: 0, n: 0, acc: 0 }
  for (const p of parts) {
    out.correct += p.correct; out.wrong += p.wrong; out.missed += p.missed; out.extra += p.extra; out.n += p.n
    for (const [c, [n, ok]] of Object.entries(p.per)) { const e = (out.per[c] ||= [0, 0]); e[0] += n; e[1] += ok }
    for (const [c, o] of Object.entries(p.conf)) { const q = (out.conf[c] ||= {}); for (const [g, k] of Object.entries(o)) q[g] = (q[g] || 0) + k }
  }
  out.acc = out.n ? out.correct / out.n : 0
  return out
}
