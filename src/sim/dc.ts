/** A small DC solver for the analysis and fault-finding benches. */
export type Element =
  | { id: string; kind: 'resistor'; a: string; b: string; ohms: number }
  /** A source from b (−) to a (+) with its internal resistance. */
  | { id: string; kind: 'source'; a: string; b: string; volts: number; ohms: number }
  /** Conducts from a to b above its fixed forward drop. */
  | { id: string; kind: 'diode'; a: string; b: string; drop: number }

const DIODE_OHMS = 0.1
const LEAK = 1e-12

export function solveDc(elements: Element[], ground: string) {
  const nodes = [...new Set(elements.flatMap(e => [e.a, e.b]))].filter(n => n !== ground)
  const at = (n: string) => nodes.indexOf(n)
  let on = new Set<string>()
  let volts: number[] = []
  const v = (n: string) => n === ground ? 0 : volts[at(n)] ?? 0
  // The part as a conductance and an offset: i = (Va − Vb − offset) × g, flowing a to b.
  const model = (e: Element) => e.kind === 'resistor' ? { g: 1 / e.ohms, offset: 0 }
    : e.kind === 'source' ? { g: 1 / e.ohms, offset: e.volts }
      : on.has(e.id) ? { g: 1 / DIODE_OHMS, offset: e.drop } : { g: 0, offset: 0 }

  for (let pass = 0; pass < 30; pass++) {
    const m = nodes.map((_, i) => nodes.map((__, j) => i === j ? LEAK : 0 as number).concat(0))
    for (const e of elements) {
      const { g, offset } = model(e)
      for (const [x, y, sign] of [[e.a, e.b, 1], [e.b, e.a, -1]] as const) {
        const i = at(x)
        if (i < 0) continue
        m[i][i] += g
        if (at(y) >= 0) m[i][at(y)] -= g
        m[i][nodes.length] += sign * g * offset
      }
    }
    for (let k = 0; k < m.length; k++) {
      for (let i = k + 1; i < m.length; i++) {
        const f = m[i][k] / m[k][k]
        if (f) for (let j = k; j <= m.length; j++) m[i][j] -= f * m[k][j]
      }
    }
    volts = nodes.map(() => 0)
    for (let i = m.length - 1; i >= 0; i--) {
      volts[i] = (m[i][m.length] - m[i].slice(i + 1, m.length).reduce((sum, c, j) => sum + c * volts[i + 1 + j], 0)) / m[i][i]
    }
    const next = new Set(elements.filter(e => e.kind === 'diode' && v(e.a) - v(e.b) > e.drop + (on.has(e.id) ? 0 : 1e-6)).map(e => e.id))
    if (next.size === on.size && [...next].every(id => on.has(id))) break
    on = next
  }
  /** Current in amps through a part, from a to b. */
  const current = (id: string) => {
    const e = elements.find(x => x.id === id)
    if (!e) return 0
    const { g, offset } = model(e)
    return (v(e.a) - v(e.b) - offset) * g
  }
  return { v, current }
}
