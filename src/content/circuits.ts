export interface TwoResistorResult {
  totalOhms: number
  totalMilliamps: number
  /** Per resistor: current through it and voltage across it. */
  r1: { mA: number; volts: number }
  r2: { mA: number; volts: number }
}

/** Either circuit after R2 has been pulled out. */
export function withoutR2(mode: 'series' | 'parallel', volts: number, r1: number): TwoResistorResult {
  // The whole battery voltage appears across the gap in a broken loop.
  if (mode === 'series') return { totalOhms: Infinity, totalMilliamps: 0, r1: { mA: 0, volts: 0 }, r2: { mA: 0, volts } }
  const mA = (volts / r1) * 1000
  return { totalOhms: r1, totalMilliamps: mA, r1: { mA, volts }, r2: { mA: 0, volts } }
}

export function series(volts: number, r1: number, r2: number): TwoResistorResult {
  const total = r1 + r2
  const amps = volts / total
  return {
    totalOhms: total,
    totalMilliamps: amps * 1000,
    r1: { mA: amps * 1000, volts: amps * r1 },
    r2: { mA: amps * 1000, volts: amps * r2 },
  }
}

export function parallel(volts: number, r1: number, r2: number): TwoResistorResult {
  const total = (r1 * r2) / (r1 + r2)
  return {
    totalOhms: total,
    totalMilliamps: (volts / total) * 1000,
    r1: { mA: (volts / r1) * 1000, volts },
    r2: { mA: (volts / r2) * 1000, volts },
  }
}
