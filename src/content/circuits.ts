export interface TwoResistorResult {
  totalOhms: number
  totalMilliamps: number
  /** Per resistor: current through it and voltage across it. */
  r1: { mA: number; volts: number }
  r2: { mA: number; volts: number }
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
