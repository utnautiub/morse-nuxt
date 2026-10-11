export function randomGroups(n: number, alphabet: string[], len = 5, rnd: () => number = Math.random): string[] {
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    let g = ''
    for (let k = 0; k < len; k++) g += alphabet[Math.floor(rnd() * alphabet.length)]
    out.push(g)
  }
  return out
}
export const parseGroups = (s: string): string[] => s.toUpperCase().split(/\s+/).filter(Boolean)
