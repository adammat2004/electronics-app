// Parts a learner places on the breadboard, how they join up, and whether
// the result matches a project's circuit. Pure logic: no drawing here.
import { BB_COLS, BB_ROWS, PITCH, RAIL_HOLES, bbHole, bbRail, type BbRow, type Point, type RailId } from '../components/hardware/geometry'

export type PartKind = 'wire' | 'resistor' | 'led' | 'button' | 'npn' | 'pot' | 'ldr' | 'tmp36' | 'diode' | 'motor' | 'servo' | 'bme280' | 'lcd' | 'buzzer' | 'ultrasonic' | 'pir' | 'relay' | 'oled'
export type LedColor = 'red' | 'yellow' | 'green' | 'blue'

export const LED_HEX: Record<LedColor, string> = { red: '#FF3B30', yellow: '#FFC21A', green: '#2BD46A', blue: '#2F7BFF' }

/**
 * A placed part. `legs` are point ids: breadboard holes ("a5", "top-:3")
 * or Arduino header pins ("uno:D13", "uno:GND").
 *  - wire: [end, end]
 *  - resistor: [end, end]
 *  - led: [anode (long leg), cathode (short leg)]
 *  - button: [left top, left bottom, right top, right bottom]
 *  - npn: [emitter, base, collector]
 *  - pot: [end, wiper, end]
 *  - ldr: [leg, leg]
 *  - tmp36: [+V, Vout, GND]
 *  - diode: [anode, cathode (striped end)]
 *  - motor: [lead, lead]
 *  - servo: [GND (brown), +5V (red), signal (orange)]
 *  - bme280: [VIN, GND, SCL, SDA]
 *  - lcd: [GND, VCC, SDA, SCL] (its leads; the screen sits on the desk)
 *  - buzzer: [leg, leg] (a passive piezo works either way round)
 *  - ultrasonic: [VCC, TRIG, ECHO, GND], pir: [VCC, OUT, GND], relay: [VCC, GND, IN],
 *    oled: [GND, VCC, SCL, SDA] (leads again)
 */
export interface Placed {
  id: string
  kind: PartKind
  legs: string[]
  ohms?: number
  color?: LedColor
  wireColor?: string
}

// ---------- points ----------

export type ParsedPoint =
  | { type: 'hole'; row: BbRow; col: number }
  | { type: 'rail'; rail: RailId; n: number }
  | { type: 'uno'; pin: string }

export function parsePoint(id: string): ParsedPoint | null {
  let m = /^uno:(.+)$/.exec(id)
  if (m) return { type: 'uno', pin: m[1] }
  m = /^((?:top|bottom)[+-]):(\d+)$/.exec(id)
  if (m) {
    const n = Number(m[2])
    return n >= 1 && n <= RAIL_HOLES ? { type: 'rail', rail: m[1] as RailId, n } : null
  }
  m = /^([a-j])(\d+)$/.exec(id)
  if (m) {
    const col = Number(m[2])
    return col >= 1 && col <= BB_COLS ? { type: 'hole', row: m[1] as BbRow, col } : null
  }
  return null
}

/** Position of a breadboard point in the breadboard's own coordinates. */
export function boardPos(id: string): Point | null {
  const p = parsePoint(id)
  if (!p || p.type === 'uno') return null
  return p.type === 'hole' ? bbHole(p.row, p.col) : bbRail(p.rail, p.n)
}

/** Every Uno GND pin is the same connection, and SDA/SCL are wired to A4/A5 on the board. */
function unoNet(pin: string) {
  if (pin === 'GND_TOP' || pin === 'GND2') return 'GND'
  if (pin === 'SDA') return 'A4'
  if (pin === 'SCL') return 'A5'
  return pin
}

/** The metal strip a point belongs to: five holes of a column, a whole rail, or an Arduino pin. */
export function stripOf(id: string): string {
  const p = parsePoint(id)
  if (!p) return `?${id}`
  if (p.type === 'uno') return `U:${unoNet(p.pin)}`
  if (p.type === 'rail') return `R:${p.rail}`
  return `${BB_ROWS.indexOf(p.row) < 5 ? 'T' : 'B'}:${p.col}`
}

// ---------- placing ----------

export const LEGS_TO_CLICK: Record<PartKind, number> = { wire: 2, resistor: 2, led: 2, button: 1, npn: 1, pot: 1, ldr: 2, tmp36: 1, diode: 2, motor: 2, servo: 1, bme280: 1, lcd: 1, buzzer: 2, ultrasonic: 1, pir: 1, relay: 1, oled: 1 }

/** Parts that sit in a few holes side by side in one row, and how many. */
export const IN_A_ROW: Partial<Record<PartKind, number>> = { npn: 3, pot: 3, tmp36: 3, servo: 3, bme280: 4, lcd: 4, ultrasonic: 4, pir: 3, relay: 3, oled: 4 }

/** Holes a one-click part fills when its first leg goes in `id`; null if it doesn't fit. */
export function expandLegs(kind: PartKind, id: string): string[] | null {
  const p = parsePoint(id)
  if (kind === 'button') {
    // A tactile button straddles the centre channel and spans two columns.
    if (!p || p.type !== 'hole' || p.col + 2 > BB_COLS) return null
    return [`e${p.col}`, `f${p.col}`, `e${p.col + 2}`, `f${p.col + 2}`]
  }
  const n = IN_A_ROW[kind]
  if (n) {
    if (!p || p.type !== 'hole' || p.col + n - 1 > BB_COLS) return null
    return Array.from({ length: n }, (_, i) => `${p.row}${p.col + i}`)
  }
  return [id]
}

function pitchDistance(a: string, b: string) {
  const pa = boardPos(a)
  const pb = boardPos(b)
  if (!pa || !pb) return Infinity
  return Math.hypot(pa.x - pb.x, pa.y - pb.y) / PITCH
}

/** Why a leg can't go here, or null if it can. `sofar` holds legs already placed for this part. */
export function placementProblem(kind: PartKind, sofar: string[], id: string, parts: Placed[]): string | null {
  const taken = new Set(parts.flatMap((x) => x.legs))
  const legs = sofar.length === 0 ? expandLegs(kind, id) : [id]
  if (!legs) {
    return kind === 'button' ? 'A button has to straddle the middle gap, two columns wide. Pick a column further left.' : `This part needs ${IN_A_ROW[kind] === 4 ? 'four' : 'three'} holes side by side in one row of the breadboard. Pick a hole further left.`
  }
  const p = parsePoint(id)
  if (!p) return 'That isn’t a hole.'
  if (p.type === 'uno' && kind !== 'wire') return 'Only wires plug into the Arduino’s headers. Put parts on the breadboard.'
  if (legs.some((l) => taken.has(l)) || sofar.includes(id)) return 'Something is already plugged in there. Pick an empty hole.'
  if (sofar.length === 1) {
    if (kind === 'ldr' && pitchDistance(sofar[0], id) > 3.01) return 'The light sensor’s legs only reach a few holes apart. Pick a hole closer to the first leg.'
    if (kind === 'led' && pitchDistance(sofar[0], id) > 3.01) return 'An LED’s legs only reach a few holes apart. Pick a hole closer to the first leg.'
    if (kind === 'buzzer' && Math.abs(pitchDistance(sofar[0], id) - 3) > .1) return 'The buzzer’s legs are stiff and three holes apart. Pick a hole three away from the first leg.'
    if (kind === 'diode' && pitchDistance(sofar[0], id) > 8.01) return 'A diode’s legs reach about 8 holes at most. Pick a hole closer to the first leg.'
    if (kind === 'resistor' && pitchDistance(sofar[0], id) > 8.01) return 'A resistor’s legs reach about 8 holes at most. Pick a hole closer to the first leg.'
  }
  return null
}

// ---------- nets ----------

class Union {
  private parent = new Map<string, string>()
  find(a: string): string {
    let p = this.parent.get(a) ?? a
    if (p !== a) {
      p = this.find(p)
      this.parent.set(a, p)
    }
    return p
  }
  join(a: string, b: string) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(ra, rb)
  }
}

/**
 * Which strips end up joined once wires (and a pressed button) are in.
 * Returns a function from a point id to its net name.
 */
export function netsOf(parts: Placed[], pressed = false) {
  const u = new Union()
  for (const x of parts) {
    if (x.kind === 'wire') u.join(stripOf(x.legs[0]), stripOf(x.legs[1]))
    if (x.kind === 'button') {
      // Legs on the same side are always joined inside the button.
      u.join(stripOf(x.legs[0]), stripOf(x.legs[1]))
      u.join(stripOf(x.legs[2]), stripOf(x.legs[3]))
      if (pressed) u.join(stripOf(x.legs[0]), stripOf(x.legs[2]))
    }
  }
  return (point: string) => u.find(stripOf(point))
}

// ---------- terminals ----------

const TERMINALS: Record<Exclude<PartKind, 'wire'>, string[]> = {
  resistor: ['a', 'b'],
  led: ['anode', 'cathode'],
  button: ['l', 'r'],
  npn: ['e', 'b', 'c'],
  pot: ['a', 'w', 'b'],
  ldr: ['a', 'b'],
  tmp36: ['vs', 'out', 'gnd'],
  diode: ['anode', 'cathode'],
  motor: ['a', 'b'],
  servo: ['gnd', 'vcc', 'sig'],
  bme280: ['vin', 'gnd', 'scl', 'sda'],
  lcd: ['gnd', 'vcc', 'sda', 'scl'],
  buzzer: ['a', 'b'],
  ultrasonic: ['vcc', 'trig', 'echo', 'gnd'],
  pir: ['vcc', 'out', 'gnd'],
  relay: ['vcc', 'gnd', 'in'],
  oled: ['gnd', 'vcc', 'scl', 'sda'],
}

/** The leg (point id) behind a terminal of a placed part. */
function legOf(part: Placed, terminal: string): string {
  if (part.kind === 'button') return terminal === 'l' ? part.legs[0] : part.legs[2]
  return part.legs[TERMINALS[part.kind as Exclude<PartKind, 'wire'>].indexOf(terminal)]
}

// ---------- expected circuits ----------

export interface ExpectedPart {
  kind: Exclude<PartKind, 'wire'>
  /** How hints name it, e.g. "the resistor", "the red LED". */
  label: string
  ohms?: number
  color?: LedColor
  /** For LEDs: the Arduino pin that switches it, so the simulator can light it. */
  pin?: number
}

export interface Challenge {
  id: string
  title: string
  brief: string
  parts: Record<string, ExpectedPart>
  /** Each alternative is a list of nets; a net lists terminals like "R1.a" or "uno:D13". Any one alternative counts as correct. */
  alternatives: string[][][]
  /** Arduino pin wired to the push button, if there is one. */
  buttonPin?: number
  /** Pin that drives the motor (through a transistor), for showing it spin. */
  motorPin?: number
  /** Pin the servo's signal wire is on. */
  servoPin?: number
  /** I2C devices answer the simulator once the circuit is right. */
  i2c?: boolean
}

type Element = [string, string] // a two-terminal part: [in, out]

/**
 * All the ways to chain two-terminal parts in series from `start` to `end`.
 * Order doesn't matter in a series loop, so every order is listed.
 */
export function chain(start: string, elements: Element[], end: string): string[][][] {
  const out: string[][][] = []
  for (const order of permutations(elements)) {
    const nets: string[][] = []
    let prev = start
    for (const [a, b] of order) {
      nets.push([prev, a])
      prev = b
    }
    nets.push([prev, end])
    out.push(nets)
  }
  return out
}

/** Combine independent groups of alternatives (e.g. three LED chains) into one list. */
export function combine(...groups: string[][][][]): string[][][] {
  return groups.reduce<string[][][]>((acc, g) => acc.flatMap((a) => g.map((b) => [...a, ...b])), [[]])
}

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs]
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]))
}

// ---------- checking ----------

export interface CheckResult {
  ok: boolean
  /** Hints, most useful first. Empty when ok. */
  messages: string[]
  /** Expected part name → placed part id, from the closest match. */
  mapping: Record<string, string>
}

const PIN_NAMES: Record<string, string> = { GND: 'GND', '5V': '5V', '3.3V': '3.3V', VIN: 'VIN', AREF: 'AREF', RESET: 'RESET', IOREF: 'IOREF', A4: 'A4 (SDA)', A5: 'A5 (SCL)' }

export function pinLabel(pin: string) {
  if (pin === 'SDA' || pin === 'SCL') return `${pin} (same as ${unoNet(pin)})`
  const p = unoNet(pin)
  if (PIN_NAMES[p]) return PIN_NAMES[p]
  if (/^D\d+$/.test(p)) return `pin ${p.slice(1)}`
  return p
}

const BANDS: Record<number, string> = { 220: 'red, red, brown', 1000: 'brown, black, red', 10000: 'brown, black, orange' }
export function ohmsLabel(ohms: number) {
  return ohms >= 1000 ? `${ohms / 1000} kΩ` : `${ohms} Ω`
}

function label(t: string, parts: Record<string, ExpectedPart>) {
  if (t.startsWith('uno:')) return pinLabel(t.slice(4))
  const [name, term] = t.split('.')
  const part = parts[name]
  const l = part?.label ?? name
  if (part?.kind === 'tmp36') return `${l}’s ${term === 'vs' ? '+V leg (left)' : term === 'out' ? 'Vout leg (middle)' : 'GND leg (right)'}`
  if (part?.kind === 'pot' && term === 'w') return `${l}’s middle leg (wiper)`
  if (part?.kind === 'ldr') return `one leg of ${l}`
  if (part?.kind === 'motor') return `one lead of ${l}`
  if (part?.kind === 'diode') return `${l}’s ${term === 'anode' ? 'plain end (anode)' : 'striped end (cathode)'}`
  if (part?.kind === 'servo') return `${l}’s ${term === 'gnd' ? 'brown wire (GND)' : term === 'vcc' ? 'red wire (+5V)' : 'orange wire (signal)'}`
  if (part?.kind === 'buzzer') return `one leg of ${l}`
  if (part && ['bme280', 'lcd', 'ultrasonic', 'pir', 'relay', 'oled'].includes(part.kind)) return `${l}’s ${term.toUpperCase()} pin`
  if (part?.kind === 'npn') return `${l}’s ${term === 'e' ? 'emitter (E, left leg)' : term === 'b' ? 'base (B, middle leg)' : 'collector (C, right leg)'}`
  switch (term) {
    case 'a': return `one end of ${l}`
    case 'b': return `one end of ${l}`
    case 'anode': return `${l}’s long leg (+)`
    case 'cathode': return `${l}’s short leg (−)`
    case 'l': return `one side of ${l}`
    case 'r': return `the other side of ${l}`
    default: return `${l} (${term})`
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const KIND_NAMES: Record<Exclude<PartKind, 'wire'>, [string, string]> = {
  resistor: ['resistor', 'resistors'],
  led: ['LED', 'LEDs'],
  button: ['push button', 'push buttons'],
  npn: ['transistor', 'transistors'],
  pot: ['potentiometer', 'potentiometers'],
  ldr: ['light sensor', 'light sensors'],
  tmp36: ['temperature sensor', 'temperature sensors'],
  diode: ['diode', 'diodes'],
  motor: ['motor', 'motors'],
  servo: ['servo', 'servos'],
  bme280: ['BME280 sensor', 'BME280 sensors'],
  lcd: ['LCD screen', 'LCD screens'],
  buzzer: ['buzzer', 'buzzers'],
  ultrasonic: ['ultrasonic distance sensor', 'ultrasonic distance sensors'],
  pir: ['PIR motion sensor', 'PIR motion sensors'],
  relay: ['relay module', 'relay modules'],
  oled: ['OLED screen', 'OLED screens'],
}

interface Candidate {
  mismatches: number
  valueProblems: string[]
  mapping: Record<string, string>
  alt: string[][]
  userNet: (t: string) => string
}

/** Compare a learner's build with a challenge's circuit and explain what's off. */
export function checkBuild(placed: Placed[], ch: Challenge, tryFlips = true): CheckResult {
  const fail = (messages: string[], mapping: Record<string, string> = {}): CheckResult => ({ ok: false, messages, mapping })
  const parts = placed.filter((x) => x.kind !== 'wire')
  const names = Object.keys(ch.parts)

  // 1. Right number of each kind of part?
  const counts: string[] = []
  for (const kind of Object.keys(KIND_NAMES) as Exclude<PartKind, 'wire'>[]) {
    const want = names.filter((n) => ch.parts[n].kind === kind).length
    const have = parts.filter((x) => x.kind === kind).length
    const [one, many] = KIND_NAMES[kind]
    if (have < want) counts.push(want - have === 1 && want === 1 ? `Add a ${one} from the parts on the left.` : `This circuit needs ${want} ${want === 1 ? one : many}; you have ${have}.`)
    if (have > want) counts.push(want === 0 ? `This circuit doesn’t use a ${one}. Remove it.` : `This circuit needs ${want} ${want === 1 ? one : many}; you have ${have}. Remove ${have - want === 1 ? 'one' : have - want}.`)
  }
  if (counts.length) return fail(counts)

  // 2. Parts whose legs are shorted together by the strip they sit in.
  const net = netsOf(placed)
  for (const x of parts) {
    if (['resistor', 'led', 'ldr', 'diode', 'motor', 'buzzer'].includes(x.kind) && net(x.legs[0]) === net(x.legs[1])) {
      const what = { led: 'the LED', ldr: 'the light sensor', diode: 'the diode', motor: 'the motor', buzzer: 'the buzzer' }[x.kind as string] ?? 'a resistor'
      return fail([`Both legs of ${what} are connected to each other${stripOf(x.legs[0]) === stripOf(x.legs[1]) ? ' through the same breadboard column' : ''}, so current goes around it instead of through it. Move one leg to another column.`])
    }
  }

  // 3. Try every way of matching placed parts to the expected ones.
  const byKind = (k: string) => parts.filter((x) => x.kind === k)
  const expectedByKind = (k: string) => names.filter((n) => ch.parts[n].kind === k)
  let mappings: Record<string, { part: Placed; flip: boolean }>[] = [{}]
  for (const kind of Object.keys(KIND_NAMES)) {
    const exp = expectedByKind(kind)
    if (!exp.length) continue
    const symmetric = kind === 'resistor' || kind === 'button' || kind === 'ldr' || kind === 'pot' || kind === 'motor' || kind === 'buzzer'
    const next: typeof mappings = []
    for (const m of mappings) {
      for (const perm of permutations(byKind(kind))) {
        // each symmetric part can sit either way round
        const flips = symmetric ? 2 ** exp.length : 1
        for (let f = 0; f < flips; f++) {
          const mm = { ...m }
          exp.forEach((n, i) => (mm[n] = { part: perm[i], flip: symmetric && ((f >> i) & 1) === 1 }))
          next.push(mm)
        }
      }
    }
    mappings = next
  }

  const usedPins = [...new Set(placed.flatMap((x) => x.legs).filter((l) => l.startsWith('uno:')).map((l) => `uno:${unoNet(l.slice(4))}`))]

  let best: Candidate | null = null
  for (const m of mappings) {
    const userNet = (t: string) => {
      if (t.startsWith('uno:')) return net(t)
      const [name, term] = t.split('.')
      const { part, flip } = m[name]
      const swap: Record<string, string> = { a: 'b', b: 'a', l: 'r', r: 'l' }
      return net(legOf(part, flip ? (swap[term] ?? term) : term))
    }
    const valueProblems: string[] = []
    for (const n of names) {
      const e = ch.parts[n]
      const x = m[n].part
      if (e.ohms !== undefined && x.ohms !== e.ohms) valueProblems.push(`${cap(e.label)} should be ${ohmsLabel(e.ohms)}${BANDS[e.ohms] ? ` (${BANDS[e.ohms]} bands)` : ''}, not ${ohmsLabel(x.ohms ?? 0)}.`)
      if (e.color && x.color !== e.color) valueProblems.push(`${e.pin !== undefined ? `The LED on pin ${e.pin}` : cap(e.label)} should be ${e.color}, not ${x.color}.`)
    }
    for (const alt of ch.alternatives) {
      const mismatches = countMismatches(alt, names, ch, usedPins, userNet)
      const mapping = Object.fromEntries(names.map((n) => [n, m[n].part.id]))
      const c: Candidate = { mismatches, valueProblems, mapping, alt, userNet }
      if (!best || mismatches < best.mismatches || (mismatches === best.mismatches && valueProblems.length < best.valueProblems.length)) best = c
    }
  }
  if (!best) return fail(['Nothing to check yet.'])
  if (best.mismatches === 0) {
    return best.valueProblems.length ? fail(best.valueProblems, best.mapping) : { ok: true, messages: [], mapping: best.mapping }
  }

  // 4. A backwards LED is the classic mistake: say so plainly.
  for (const x of tryFlips ? parts.filter((p) => p.kind === 'diode') : []) {
    const flipped = placed.map((p) => (p === x ? { ...p, legs: [p.legs[1], p.legs[0]] } : p))
    if (wiredRight(flipped, ch)) return fail(['The diode is the wrong way round. Its striped end (cathode) goes to the 5V side, so it only conducts the spike when the motor switches off.'], best.mapping)
  }
  for (const x of tryFlips ? parts.filter((p) => p.kind === 'led') : []) {
    const flipped = placed.map((p) => (p === x ? { ...p, legs: [p.legs[1], p.legs[0]] } : p))
    if (wiredRight(flipped, ch)) return fail(['The LED is the wrong way round. Swap its legs: the long leg (+) goes on the side that comes from the Arduino pin, the short leg (−) on the side that goes to GND.'], best.mapping)
  }

  return fail(describe(best, names, ch, usedPins), best.mapping)
}

function terminalsOf(names: string[], ch: Challenge, alt: string[][], usedPins: string[]) {
  const ts = names.flatMap((n) => TERMINALS[ch.parts[n].kind].map((t) => `${n}.${t}`))
  const pins = new Set([...alt.flat().filter((t) => t.startsWith('uno:')).map((t) => `uno:${unoNet(t.slice(4))}`), ...usedPins])
  return [...pins, ...ts]
}

function expectedNets(alt: string[][]) {
  const u = new Union()
  const norm = (t: string) => (t.startsWith('uno:') ? `uno:${unoNet(t.slice(4))}` : t)
  for (const n of alt) for (let i = 1; i < n.length; i++) u.join(norm(n[0]), norm(n[i]))
  return (t: string) => u.find(t)
}

function countMismatches(alt: string[][], names: string[], ch: Challenge, usedPins: string[], userNet: (t: string) => string) {
  const ts = terminalsOf(names, ch, alt, usedPins)
  const exp = expectedNets(alt)
  const e = ts.map(exp)
  const u = ts.map(userNet)
  let bad = 0
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) if ((e[i] === e[j]) !== (u[i] === u[j])) bad++
  return bad
}

/** Would this build be right if part values were ignored? */
function wiredRight(placed: Placed[], ch: Challenge) {
  const loose = Object.fromEntries(Object.entries(ch.parts).map(([k, v]) => [k, { ...v, ohms: undefined, color: undefined }]))
  return checkBuild(placed, { ...ch, parts: loose }, false).ok
}

function describe(best: Candidate, names: string[], ch: Challenge, usedPins: string[]): string[] {
  const ts = terminalsOf(names, ch, best.alt, usedPins)
  const exp = expectedNets(best.alt)
  const out: string[] = []
  // Missing connections: terminals that should share a net but don't.
  const groups = new Map<string, string[]>()
  for (const t of ts) groups.set(exp(t), [...(groups.get(exp(t)) ?? []), t])
  for (const g of groups.values()) {
    for (let i = 1; i < g.length; i++) {
      if (best.userNet(g[0]) !== best.userNet(g[i]) && !g.slice(0, i).some((t) => best.userNet(t) === best.userNet(g[i]))) {
        out.push(`${cap(label(g[0], ch.parts))} should connect to ${label(g[i], ch.parts)}.`)
      }
    }
  }
  // Extra connections: terminals joined that should be apart.
  const seen = new Set<string>()
  for (let i = 0; i < ts.length; i++) {
    for (let j = i + 1; j < ts.length; j++) {
      if (best.userNet(ts[i]) === best.userNet(ts[j]) && exp(ts[i]) !== exp(ts[j])) {
        const key = [exp(ts[i]), exp(ts[j])].sort().join('|')
        if (seen.has(key)) continue
        seen.add(key)
        out.push(`${cap(label(ts[i], ch.parts))} is connected to ${label(ts[j], ch.parts)}, but they should be kept apart.`)
      }
    }
  }
  return out.slice(0, 3)
}

// ---------- moving and turning ----------

const sameLegs = (a: string[] | null, b: string[]) => !!a && a.length === b.length && a.every((x, i) => x === b[i])

/** Why a whole set of legs can't hold this part (after a move or a turn), or null if they can. */
export function shapeProblem(part: Placed, legs: (string | null)[], others: Placed[]): string | null {
  if (legs.some((l) => l === null)) return 'That would put a leg off the breadboard.'
  const ls = legs as string[]
  if (new Set(ls).size !== ls.length) return 'Two legs can’t share one hole.'
  const taken = new Set(others.filter((x) => x.id !== part.id).flatMap((x) => x.legs))
  if (ls.some((l) => taken.has(l))) return 'Something is already plugged in there.'
  if (part.kind !== 'wire' && ls.some((l) => l.startsWith('uno:'))) return 'Only wires plug into the Arduino’s headers.'
  if (part.kind === 'button' && !sameLegs(expandLegs('button', ls[0]), ls)) return 'A button has to straddle the middle gap.'
  if (IN_A_ROW[part.kind] && !sameLegs(expandLegs(part.kind, ls[0]), ls) && !sameLegs(expandLegs(part.kind, ls[ls.length - 1]), [...ls].reverse())) return 'This part needs its holes side by side in one row.'
  if (part.kind === 'buzzer' && Math.abs(pitchDistance(ls[0], ls[1]) - 3) > .1) return 'The buzzer’s legs are three holes apart.'
  if ((part.kind === 'led' || part.kind === 'ldr') && pitchDistance(ls[0], ls[1]) > 3.01) return 'Those legs would be too far apart.'
  if ((part.kind === 'resistor' || part.kind === 'diode') && pitchDistance(ls[0], ls[1]) > 8.01) return 'Those legs would be too far apart.'
  return null
}
