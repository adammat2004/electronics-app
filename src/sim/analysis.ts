import { solveDc } from './dc'

export const parallelOhms = (a: number, b: number) => a * b / (a + b)

/** R1 feeds a junction, then R2 and R3 return to ground side by side. Currents in mA. */
export function junction(volts: number, r1: number, r2: number, r3: number) {
  const { v, current } = solveDc([
    { id: 'source', kind: 'source', a: 'top', b: 'gnd', volts, ohms: 1e-6 },
    { id: 'r1', kind: 'resistor', a: 'top', b: 'node', ohms: r1 },
    { id: 'r2', kind: 'resistor', a: 'node', b: 'gnd', ohms: r2 },
    { id: 'r3', kind: 'resistor', a: 'node', b: 'gnd', ohms: r3 },
  ], 'gnd')
  return { node: v('node'), v1: volts - v('node'), i1: current('r1') * 1000, i2: current('r2') * 1000, i3: current('r3') * 1000 }
}

/** The Thévenin equivalent of a divider, seen from its middle point. */
export const thevenin = (volts: number, r1: number, r2: number) => ({ volts: volts * r2 / (r1 + r2), ohms: parallelOhms(r1, r2) })

/** Voltage and current (mA) once a load is connected. */
export function loaded(eq: { volts: number; ohms: number }, load: number) {
  const amps = Number.isFinite(load) ? eq.volts / (eq.ohms + load) : 0
  return { volts: eq.volts - amps * eq.ohms, milliamps: amps * 1000 }
}

/** Accept a typed answer within a tolerance, 2% unless told otherwise. */
export function near(answer: string, actual: number, tolerance = .02) {
  const n = Number(answer.trim().replace(',', '.'))
  return answer.trim() !== '' && Math.abs(n - actual) <= Math.abs(actual) * tolerance
}
