/** Logic gates for the Logic gate lab. */
export const GATES = ['AND', 'OR', 'NOT', 'NAND', 'XOR', 'ADDER'] as const
export type Gate = typeof GATES[number]

export function gateOut(gate: Gate, a: boolean, b: boolean): boolean {
  switch (gate) {
    case 'AND': return a && b
    case 'OR': return a || b
    case 'NOT': return !a
    case 'NAND': return !(a && b)
    case 'XOR': case 'ADDER': return a !== b
  }
}

/** A half adder: sum = A XOR B, carry = A AND B. */
export const halfAdder = (a: boolean, b: boolean) => ({ sum: a !== b, carry: a && b })

/** Truth-table rows for a gate: [a, b] pairs (NOT only uses a). */
export const rows = (gate: Gate): [boolean, boolean][] =>
  gate === 'NOT' ? [[false, false], [true, false]] : [[false, false], [false, true], [true, false], [true, true]]

export const rowKey = (a: boolean, b: boolean) => `${+a}${+b}`

/** Bits of a 4-bit number, most significant first, and their place values. */
export const nibble = (n: number) => [8, 4, 2, 1].map((v) => ({ v, on: (n & v) !== 0 }))
