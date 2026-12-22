import { solveDc, type Element } from './dc'

/** Battery, switch, solder joint, resistor and LED in one loop. E is the battery’s negative side. */
export const POINTS = ['A', 'B', 'C', 'D', 'E'] as const
export type Point = typeof POINTS[number]
export type Fault = 'none' | 'joint' | 'reversed' | 'battery' | 'resistor'
export type MeterMode = 'volts' | 'ohms' | 'amps'

export interface BenchState {
  mode: MeterMode
  red: Point
  black: Point
  /** Battery connected. */
  power: boolean
  closed: boolean
}

export const BENCH: BenchState = { mode: 'volts', red: 'B', black: 'E', power: true, closed: true }

function parts(fault: Fault, { power, closed }: BenchState): Element[] {
  const list: Element[] = [
    { id: 'resistor', kind: 'resistor', a: 'C', b: 'D', ohms: fault === 'resistor' ? 47000 : 470 },
    fault === 'reversed' ? { id: 'led', kind: 'diode', a: 'E', b: 'D', drop: 2 } : { id: 'led', kind: 'diode', a: 'D', b: 'E', drop: 2 },
  ]
  if (power) list.push({ id: 'battery', kind: 'source', a: 'A', b: 'E', ...(fault === 'battery' ? { volts: 7.6, ohms: 700 } : { volts: 9, ohms: 1.5 }) })
  if (closed) list.push({ id: 'switch', kind: 'resistor', a: 'A', b: 'B', ohms: 0.05 })
  if (fault !== 'joint') list.push({ id: 'joint', kind: 'resistor', a: 'B', b: 'C', ohms: 0.05 })
  return list
}

export interface Reading {
  text: string
  /** Volts, ohms or milliamps. Null when there is no valid number to show. */
  value: number | null
  note?: string
  bad?: boolean
}

export function readMeter(fault: Fault, s: BenchState): Reading {
  const { mode, red, black, power } = s
  const list = parts(fault, s)
  if (mode === 'volts') {
    // A real meter has about 10 MΩ between its probes.
    const { v } = solveDc(red === black ? list : [...list, { id: 'meter', kind: 'resistor', a: red, b: black, ohms: 1e7 }], 'E')
    const value = v(red) - v(black)
    const shown = Math.abs(value) < .005 ? 0 : value
    return { value: shown, text: `${shown.toFixed(2)} V`, note: shown < 0 ? 'A minus sign means the probes are the other way round.' : undefined }
  }
  if (mode === 'amps') {
    if (red === black) return { value: 0, text: '0.00 mA' }
    const { current } = solveDc([...list, { id: 'meter', kind: 'resistor', a: red, b: black, ohms: 1 }], 'E')
    const value = current('meter') * 1000
    if (Math.abs(value) > 400) return { value: null, bad: true, text: 'FUSE', note: 'You just blew the meter’s fuse. In mA mode the meter is almost a plain wire, so touching it across the battery is a short circuit.' }
    const shown = Math.abs(value) < .005 ? 0 : value
    return { value: shown, text: `${shown.toFixed(2)} mA`, note: s.closed && shown === 0 && power ? 'Open the switch so the current has to go through the meter.' : undefined }
  }
  if (power) return { value: null, bad: true, text: 'Err', note: 'Disconnect the battery before measuring resistance. Outside voltage gives false readings and can harm the meter.' }
  if (red === black) return { value: 0, text: '0.0 Ω' }
  // The meter’s own small test voltage is too low to switch an LED on.
  const { current } = solveDc([...list, { id: 'meter', kind: 'source', a: red, b: black, volts: .3, ohms: 1000 }], black)
  const amps = -current('meter')
  const value = amps > 1e-8 ? .3 / amps - 1000 : Infinity
  if (value > 2e7) return { value: Infinity, text: 'OL', note: 'OL means open: no path between the probes that the meter can see.' }
  return { value, text: value >= 1000 ? `${(value / 1000).toFixed(1)} kΩ` : `${Math.max(0, value).toFixed(1)} Ω`, note: value < 30 ? 'Beep! Under about 30 Ω counts as continuity.' : undefined }
}

/** LED brightness from 0 to 1. */
export function benchLight(fault: Fault, s: BenchState) {
  const list = parts(fault, s)
  // In mA mode the meter completes the circuit.
  if (s.mode === 'amps' && s.red !== s.black) list.push({ id: 'meter', kind: 'resistor', a: s.red, b: s.black, ohms: 1 })
  return Math.min(1, Math.max(0, solveDc(list, 'E').current('led') * 1000 / 14))
}

export const across = (s: BenchState, a: Point, b: Point) => (s.red === a && s.black === b) || (s.red === b && s.black === a)
