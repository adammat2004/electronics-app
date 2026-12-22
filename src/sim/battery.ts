export interface Battery {
  id: string
  name: string
  cells: number
  nominal: number
  /** Voltage when fresh or fully charged. */
  full: number
  mah: number
  grams: number
  lithium?: boolean
  /** Total internal resistance in ohms when fresh. */
  ohms: number
}

export const BATTERIES: Battery[] = [
  { id: 'coin', name: 'CR2032 coin cell', cells: 1, nominal: 3, full: 3.2, mah: 220, grams: 3, ohms: 15 },
  { id: 'aa2', name: '2 × AA alkaline', cells: 2, nominal: 3, full: 3.2, mah: 2000, grams: 46, ohms: .4 },
  { id: 'aa3', name: '3 × AA alkaline', cells: 3, nominal: 4.5, full: 4.8, mah: 2000, grams: 69, ohms: .6 },
  { id: 'pp3', name: '9 V block (PP3)', cells: 6, nominal: 9, full: 9.6, mah: 500, grams: 46, ohms: 2 },
  { id: 'li', name: '18650 lithium-ion', cells: 1, nominal: 3.7, full: 4.2, mah: 2600, grams: 47, lithium: true, ohms: .06 },
]
export const batteryById = (id: string) => BATTERIES.find(b => b.id === id)!

/** Voltage per cell against the fraction of charge already used. */
const ALKALINE = [[1.6, 0], [1.5, .05], [1.3, .3], [1.2, .5], [1.1, .7], [1, .85], [.9, 1]]
const LITHIUM = [[4.2, 0], [3.9, .2], [3.7, .5], [3.6, .7], [3.5, .85], [3.3, .95], [3, 1]]

/** How much of the battery can be used before it drops below a voltage, from 0 to 1. */
export function usable(battery: Battery, cutoff: number) {
  const cell = cutoff / battery.cells
  const curve = battery.lithium ? LITHIUM : ALKALINE
  if (cell >= curve[0][0]) return 0
  for (let i = 1; i < curve.length; i++) {
    const [v1, used1] = curve[i]
    const [v0, used0] = curve[i - 1]
    if (cell >= v1) return used0 + (v0 - cell) / (v0 - v1) * (used1 - used0)
  }
  return 1
}

export interface PowerPart {
  id: string
  name: string
  /** Volts the input must stay above the 3.3 V output. */
  headroom: number
  maxInput: number
  /** Milliamps the regulator uses even while the sensor sleeps. */
  idle: number
  /** Set for switching converters. */
  efficiency?: number
}

export const REGULATORS: PowerPart[] = [
  { id: 'ams1117', name: 'AMS1117 linear', headroom: 1.1, maxInput: 15, idle: 5 },
  { id: 'mcp1700', name: 'MCP1700 low-dropout linear', headroom: .2, maxInput: 6, idle: .0016 },
  { id: 'buck', name: 'Buck converter module', headroom: .5, maxInput: 20, idle: 1, efficiency: .9 },
]

export const INTERVALS = [
  { id: 'always', name: 'Always awake', duty: 1 },
  { id: 'minute', name: 'Every minute', duty: 10 / 60 },
  { id: 'ten', name: 'Every 10 minutes', duty: 10 / 600 },
  { id: 'hour', name: 'Every hour', duty: 10 / 3600 },
]

export interface PortableSettings { battery: string; regulator: string; interval: string; protected: boolean; charger: string }

export const AWAKE_MA = 80
export const SLEEP_MA = .02

/** A 3.3 V wireless sensor that wakes for 10 seconds at a time. */
export function portable({ battery, regulator, interval }: Pick<PortableSettings, 'battery' | 'regulator' | 'interval'>) {
  const b = batteryById(battery)
  const r = REGULATORS.find(x => x.id === regulator)!
  const { duty } = INTERVALS.find(x => x.id === interval)!
  const fried = b.full > r.maxInput
  const share = fried ? 0 : usable(b, 3.3 + r.headroom)
  const sensor = AWAKE_MA * duty + SLEEP_MA * (1 - duty)
  const drawn = (r.efficiency ? sensor * 3.3 / (r.efficiency * b.nominal) : sensor) + r.idle
  const days = b.mah * share / drawn / 24
  return { battery: b, regulator: r, fried, share, sensor, drawn, days, efficiency: 3.3 * sensor / (b.nominal * drawn) }
}

export const daysText = (days: number) => days <= 0 ? 'Won’t run' : days < 2 ? `${Math.round(days * 24)} hours` : days < 730 ? `${Math.round(days)} days` : `${(days / 365).toFixed(1)} years`
