import { netsOf, type LedColor, type Placed } from './build'
import { ldrOhms } from './analog'

export type Drive = 'Open' | 'HIGH' | 'LOW'
export type MeterSettings = { pins?: Record<string, Drive>; pressed?: boolean; pot?: number; light?: number }
interface Branch {
  id: string
  a: string
  b: string
  resistance: number
  drop: number
}
export interface MeterReading {
  warning: string | null
  voltage: (point: string) => number | null
  currents: Map<string, number>
  total: number
}

// Nominal forward voltages for the example LEDs. A tiny slope resistance keeps
// the system well-conditioned when several diodes conduct at the same voltage.
const forward: Record<LedColor, number> = { red: 2, yellow: 2, green: 2.2, blue: 3.2 }
const supported = new Set(['wire', 'resistor', 'button', 'led', 'diode', 'pot', 'ldr'])

function solve(rows: Float64Array[]) {
  // Free nodes only. The conductance matrix is positive definite with a small
  // leakage term for floating nodes, so elimination needs no row exchanges.
  const n = rows.length
  for (let k = 0; k < n; k++) {
    for (let i = k + 1; i < n; i++) {
      if (!rows[i][k]) continue
      const factor = rows[i][k] / rows[k][k]
      for (let j = k; j <= n; j++) rows[i][j] -= factor * rows[k][j]
    }
  }
  const v = new Float64Array(n)
  for (let i = n - 1; i >= 0; i--) {
    let b = rows[i][n]
    for (let j = i + 1; j < n; j++) b -= rows[i][j] * v[j]
    v[i] = b / rows[i][i]
  }
  return v
}

/** Solve the static, low-voltage teaching circuit. Currents are in mA. */
export function measure(parts: Placed[], { pins = {}, pressed = false, pot = .5, light = .5 }: MeterSettings = {}): MeterReading {
  const block = (warning: string): MeterReading => ({ warning, voltage: () => null, currents: new Map(), total: 0 })
  const net = netsOf(parts, pressed)
  const supplies: [string, number][] = [['GND', 0], ['5V', 5], ['3.3V', 3.3]]
  const points = new Set(parts.flatMap(p => p.legs))
  for (const [pin, value] of Object.entries(pins)) {
    if (value !== 'Open' && points.has('uno:' + pin)) supplies.push([pin, value === 'HIGH' ? 5 : 0])
  }
  const fixed = new Map<string, number>()
  const names = new Map<string, string>()
  for (const [name, voltage] of supplies) {
    const node = net('uno:' + name)
    if (fixed.has(node)) return block(`Direct connection between ${names.get(node)} and ${name}. Separate the outputs or open the pin before testing.`)
    fixed.set(node, voltage)
    names.set(node, name)
  }
  if (parts.some(p => !supported.has(p.kind))) return block('The DC meter supports wires, resistors, LEDs, diodes, buttons, potentiometers and light sensors. Choose a project to test motors or digital devices.')
  const branches: Branch[] = []
  for (const part of parts) {
    const [a, b, c] = part.legs.map(net)
    const id = part.id
    switch (part.kind) {
      case 'resistor':
      case 'ldr':
        branches.push({ id, a, b, resistance: part.kind === 'ldr' ? ldrOhms(light) : part.ohms ?? 220, drop: 0 })
        break
      case 'pot':
        branches.push({ id, a, b, resistance: Math.max(.1, pot * 10000), drop: 0 })
        branches.push({ id: id + '-other', a: b, b: c, resistance: Math.max(.1, (1 - pot) * 10000), drop: 0 })
        break
      case 'diode':
      case 'led':
        branches.push({ id, a, b, resistance: .1, drop: part.kind === 'led' ? forward[part.color ?? 'red'] : .7 })
        break
    }
  }

  const unknown = Array.from(new Set(branches.flatMap(b => [b.a, b.b]))).filter(n => !fixed.has(n))
  const index = new Map(unknown.map((node, i) => [node, i]))
  const n = unknown.length
  const volts = new Map(fixed)
  const delta = ({ a, b }: Branch) => volts.get(a)! - volts.get(b)!
  let active = branches.filter(b => b.drop === 0)
  for (let iteration = 0; ; iteration++) {
    if (iteration === 32) return block('This diode arrangement did not settle. Simplify the branches and try again.')
    const matrix = unknown.map((_, i) => {
      const row = new Float64Array(n + 1)
      row[i] = 1e-12
      return row
    })
    // Kirchhoff’s current law at each junction, with fixed source voltages on the right.
    const add = (a: string, b: string, conductance: number, drop: number) => {
      const i = index.get(a)
      if (i === undefined) return
      matrix[i][i] += conductance
      const j = index.get(b)
      if (j === undefined) matrix[i][n] += conductance * fixed.get(b)!
      else matrix[i][j] -= conductance
      matrix[i][n] += conductance * drop
    }
    for (const b of active) {
      add(b.a, b.b, 1 / b.resistance, b.drop)
      add(b.b, b.a, 1 / b.resistance, -b.drop)
    }
    const result = solve(matrix)
    unknown.forEach((v, i) => volts.set(v, result[i]))
    const next = branches.filter(b => !b.drop || delta(b) > b.drop + 1e-8 ||
      (active.includes(b) && delta(b) >= b.drop - 1e-8))
    if (next.length === active.length && next.every((b, i) => b === active[i])) break
    active = next
  }

  const currents = new Map<string, number>()
  const supplied = new Map<string, number>()
  const connected = new Set(fixed.keys())
  const conductive: Branch[] = []
  for (const b of branches) {
    const mA = 1000 * (delta(b) - b.drop) / b.resistance
    if (b.drop && mA <= .00001) {
      currents.set(b.id, 0)
      continue
    }
    if (b.drop && mA > 20) return block('Excess diode current. Add a series resistor or increase its resistance, then check again.')
    conductive.push(b)
    currents.set(b.id, Math.abs(mA) < .00001 ? 0 : mA)
    for (const [node, amount] of [[b.a, mA], [b.b, -mA]] as const) {
      if (fixed.has(node)) supplied.set(node, (supplied.get(node) ?? 0) + amount)
    }
  }
  // An unpowered group of connected parts has no defined voltage to display.
  for (let i = 0; i < n; i++) {
    const before = connected.size
    for (const { a, b } of conductive) {
      if (connected.has(a) || connected.has(b)) { connected.add(a); connected.add(b) }
    }
    if (connected.size === before) break
  }
  let total = 0
  for (const [node, mA] of supplied) {
    const name = names.get(node)!
    if (name.startsWith('D') && Math.abs(mA) > 20) return block(`${name} exceeds 20 mA. Reduce the load on this pin.`)
    if (name === '3.3V' && mA > 50) return block('The 3.3 V rail exceeds 50 mA. Reduce the load.')
    if (name === '3.3V' && mA < -.001) return block('Current flows into the 3.3 V rail. Check for connections from a higher voltage.')
    if (mA > .00001) total += mA
  }
  const voltage = (point: string) => connected.has(net(point)) ? volts.get(net(point))! : null
  return { warning: null, voltage, currents, total }
}
