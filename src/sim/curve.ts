/** Evenly spaced points of a function. */
export const curve = (from: number, to: number, f: (x: number) => number, n = 240): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => { const v = from + (to - from) * i / n; return [v, f(v)] })
