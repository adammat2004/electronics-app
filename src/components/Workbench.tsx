import { resistorBands } from './hardware/bands'
import type React from 'react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import ArduinoUno from './hardware/ArduinoUno'
import Meter from './Meter'
import { measure, type MeterSettings } from '../sim/meter'
import Breadboard, { type HoleId } from './hardware/Breadboard'
import { Bme280, DcMotor, Diode, Lcd1602, Led, Photoresistor, Piezo, Potentiometer, PushButton, Resistor, Servo, Tmp36, Transistor, Wire } from './hardware/Parts'
import { Oled, Pir, RelayModule, Ultrasonic } from './hardware/Modules'
import { OLED_SIZE } from './hardware/moduleLayout'
import { BB, DESK_H, DESK_Y, LCD_DESK_H, LCD_Y, UNO } from './hardware/unoLayout'
import type { LcdView } from '../sim/sketch'
import type { OledView } from '../sim/oled'
import { matches, WIRING, type Placement } from '../content/wiring'
import {
  BB_COLS, BB_H, BB_ROWS, BB_W, PITCH, RAIL_HOLES, UNO_BOTTOM_ANALOG, UNO_BOTTOM_ANALOG_X, UNO_BOTTOM_POWER, UNO_BOTTOM_POWER_X, UNO_BOTTOM_Y, UNO_H,
  UNO_TOP_LEFT, UNO_TOP_LEFT_X, UNO_TOP_RIGHT, UNO_TOP_RIGHT_X, UNO_TOP_Y, add, type Point, type RailId,
} from './hardware/geometry'
import {
  IN_A_ROW, LED_HEX, LEGS_TO_CLICK, boardPos, checkBuild, expandLegs, netsOf, ohmsLabel, pinLabel, placementProblem, shapeProblem,
  type Challenge, type CheckResult, type LedColor, type PartKind, type Placed,
} from '../sim/build'

const W = BB.x + BB_W + 16
const H = Math.max(UNO.y + UNO_H, BB.y + BB_H) + 16 + DESK_H
const H_LCD = H - DESK_H + LCD_DESK_H

// ---------- Arduino header pins you can plug a wire into ----------

interface UnoPin { id: string; label: string; p: Point }
function headerPins(): UnoPin[] {
  const out: UnoPin[] = []
  const top = (labels: readonly string[], x0: number) =>
    labels.forEach((l, i) => {
      const clean = l.replace('~', '').replace(/^TX→|^RX←/, '')
      const id = l === 'GND' ? 'GND_TOP' : /^\d+$/.test(clean) ? `D${clean}` : clean
      out.push({ id, label: id === 'GND_TOP' ? 'GND (top header)' : pinLabel(id), p: add(UNO, { x: x0 + PITCH / 2 + i * PITCH, y: UNO_TOP_Y }) })
    })
  let gnd = 0
  const bottom = (labels: readonly string[], x0: number) =>
    labels.forEach((l, i) => {
      if (!l) return
      const id = l === 'GND' ? (gnd++ === 0 ? 'GND' : 'GND2') : l
      out.push({ id, label: id === 'GND2' ? 'GND (second)' : l, p: add(UNO, { x: x0 + PITCH / 2 + i * PITCH, y: UNO_BOTTOM_Y }) })
    })
  top(UNO_TOP_LEFT, UNO_TOP_LEFT_X)
  top(UNO_TOP_RIGHT, UNO_TOP_RIGHT_X)
  bottom(UNO_BOTTOM_POWER, UNO_BOTTOM_POWER_X)
  bottom(UNO_BOTTOM_ANALOG, UNO_BOTTOM_ANALOG_X)
  return out
}
const UNO_PINS = headerPins()

/** Scene position of any point id. */
function pos(id: string): Point {
  if (id.startsWith('uno:')) return UNO_PINS.find((x) => x.id === id.slice(4))?.p ?? UNO
  return add(BB, boardPos(id) ?? { x: 0, y: 0 })
}

const ALL_HOLES: string[] = [
  ...BB_ROWS.flatMap((r) => Array.from({ length: BB_COLS }, (_, i) => `${r}${i + 1}`)),
  ...(['top-', 'top+', 'bottom+', 'bottom-'] as RailId[]).flatMap((r) => Array.from({ length: RAIL_HOLES }, (_, i) => `${r}:${i + 1}`)),
]

function holeLabel(id: string) {
  const m = /^((top|bottom)([+-])):(\d+)$/.exec(id)
  if (m) return `${m[2]} ${m[3] === '+' ? 'plus' : 'minus'} rail, hole ${m[4]}`
  return `Hole ${id}`
}

const ALL_POINTS = [...ALL_HOLES, ...UNO_PINS.map((x) => `uno:${x.id}`)]

/** The hole (or, for wires, Arduino pin) nearest a point, if one is close enough. */
function nearestPoint(p: Point, withUno: boolean, max = PITCH * 0.75): string | null {
  let best: string | null = null
  let bd = max
  for (const id of withUno ? ALL_POINTS : ALL_HOLES) {
    const q = pos(id)
    const d = Math.hypot(q.x - p.x, q.y - p.y)
    if (d < bd) {
      bd = d
      best = id
    }
  }
  return best
}

/** Where a part's body sits on the desk below the breadboard, kept inside the picture. */
function deskSpot(x: number, halfWidth: number): Point {
  return { x: Math.max(halfWidth + 10, Math.min(W - halfWidth - 10, x)), y: DESK_Y }
}


/** Legs for a part dropped from the palette with its first leg in `at`. */
function dropLegs(kind: PartKind, at: string): string[] | null {
  if (LEGS_TO_CLICK[kind] === 1) return expandLegs(kind, at)
  const span = kind === 'resistor' || kind === 'diode' ? 4 : kind === 'motor' || kind === 'buzzer' ? 3 : 1
  const p = pos(at)
  const other = nearestPoint({ x: p.x + span * PITCH, y: p.y }, false, PITCH * 0.45) ?? nearestPoint({ x: p.x - span * PITCH, y: p.y }, false, PITCH * 0.45)
  return other ? [at, other] : null
}

/** Where a part's legs land if leg `grab` is dragged to `to`. Wires move just that end. */
function movedLegs(part: Placed, grab: number, to: Point): (string | null)[] {
  if (part.kind === 'wire') return part.legs.map((l, i) => (i === grab ? nearestPoint(to, true) : l))
  const target = nearestPoint(to, false)
  if (!target) return part.legs.map(() => null)
  const from = pos(part.legs[grab])
  const t = pos(target)
  return part.legs.map((l) => {
    const q = pos(l)
    return nearestPoint({ x: q.x + t.x - from.x, y: q.y + t.y - from.y }, false, PITCH * 0.6)
  })
}

/**
 * Ways to turn a part, best first: a quarter turn about the first leg (then the
 * other way, then half a turn). Three-legged parts turn round to face the other way.
 */
function turnOptions(part: Placed): (string | null)[][] | null {
  if (IN_A_ROW[part.kind]) return [[...part.legs].reverse()]
  if (part.kind === 'resistor' || part.kind === 'led' || part.kind === 'ldr' || part.kind === 'diode' || part.kind === 'buzzer') {
    const a = pos(part.legs[0])
    const b = pos(part.legs[1])
    const dx = b.x - a.x
    const dy = b.y - a.y
    return [
      [part.legs[0], nearestPoint({ x: a.x - dy, y: a.y + dx }, false, PITCH * 0.8)],
      [part.legs[0], nearestPoint({ x: a.x + dy, y: a.y - dx }, false, PITCH * 0.8)],
      [part.legs[0], nearestPoint({ x: a.x - dx, y: a.y - dy }, false, PITCH * 0.8)],
    ]
  }
  return null
}

type Drag =
  | { kind: 'palette'; tool: Tool; startX: number; startY: number; moved: boolean; at: Point | null }
  | { kind: 'move'; id: string; grab: number; startX: number; startY: number; moved: boolean; at: Point | null }

function pointLabel(id: string) {
  return id.startsWith('uno:') ? `Arduino ${pinLabel(id.slice(4))}` : holeLabel(id).replace(/^Hole /, 'hole ')
}

// ---------- palette ----------

type Tool =
  | { kind: 'wire'; wireColor: string; name: string }
  | { kind: 'resistor'; ohms: number; name: string }
  | { kind: 'led'; color: LedColor; name: string }
  | { kind: 'button'; name: string }
  | { kind: 'npn'; name: string }
  | { kind: 'pot'; name: string }
  | { kind: 'ldr'; name: string }
  | { kind: 'tmp36'; name: string }
  | { kind: 'diode'; name: string }
  | { kind: 'motor'; name: string }
  | { kind: 'servo'; name: string }
  | { kind: 'bme280'; name: string }
  | { kind: 'lcd'; name: string }
  | { kind: 'buzzer' | 'ultrasonic' | 'pir' | 'relay' | 'oled'; name: string }

const WIRES: Tool[] = [
  { kind: 'wire', wireColor: '#E5484D', name: 'Red wire' },
  { kind: 'wire', wireColor: '#2B2D31', name: 'Black wire' },
  { kind: 'wire', wireColor: '#2F6FD0', name: 'Blue wire' },
  { kind: 'wire', wireColor: '#F0B90B', name: 'Yellow wire' },
  { kind: 'wire', wireColor: '#3A9A47', name: 'Green wire' },
]
const RESISTORS: Tool[] = [220, 330, 1000, 10000].map((ohms) => ({ kind: 'resistor', ohms, name: `${ohmsLabel(ohms)} resistor` }))
const LEDS: Tool[] = (['red', 'yellow', 'green', 'blue'] as LedColor[]).map((color) => ({ kind: 'led', color, name: `${color[0].toUpperCase()}${color.slice(1)} LED` }))
const INPUTS: Tool[] = [
  { kind: 'button', name: 'Push button' },
  { kind: 'pot', name: 'Potentiometer' },
  { kind: 'ldr', name: 'Light sensor' },
  { kind: 'tmp36', name: 'TMP36 temp sensor' },
  { kind: 'bme280', name: 'BME280 weather sensor' },
  { kind: 'ultrasonic', name: 'Distance sensor' },
  { kind: 'pir', name: 'Motion sensor (PIR)' },
]
const OTHER: Tool[] = [
  { kind: 'npn', name: 'NPN transistor' },
  { kind: 'diode', name: 'Diode' },
  { kind: 'motor', name: 'DC motor' },
  { kind: 'servo', name: 'Servo' },
  { kind: 'lcd', name: 'LCD screen (I2C)' },
  { kind: 'oled', name: 'OLED screen (I2C)' },
  { kind: 'relay', name: 'Relay module' },
  { kind: 'buzzer', name: 'Piezo buzzer' },
]

function suggestedTool(target: Placement) {
  if (target.kind === 'wire') {
    if (target.legs.some(l => l.includes('GND') || l.includes('-:'))) return WIRES[1]
    if (target.legs.some(l => l === 'uno:5V' || l.includes('+:') || l === 'uno:D13')) return WIRES[0]
    return WIRES[2]
  }
  return [...RESISTORS, ...LEDS, ...INPUTS, ...OTHER].find(t =>
    t.kind === target.kind && (t.kind !== 'resistor' || t.ohms === target.ohms) && (t.kind !== 'led' || t.color === target.color))!
}

const PROMPTS: Record<PartKind, string[]> = {
  wire: ['Click where the wire starts: a breadboard hole or an Arduino pin.', 'Now click where the wire ends.'],
  resistor: ['Click a hole for one leg of the resistor.', 'Click a hole for its other leg. Resistors work either way round.'],
  led: ['Click a hole for the LED’s long leg (+).', 'Click a hole for its short leg (−), next to the first one.'],
  button: ['Click a column for the button’s left legs. It straddles the middle gap and its right legs go two columns along.'],
  npn: ['Click a hole for the emitter (left leg). The base and collector fill the next two holes to the right.'],
  pot: ['Click a hole for the potentiometer’s left leg. The middle leg (wiper) and right leg fill the next two holes.'],
  ldr: ['Click a hole for one leg of the light sensor.', 'Click a hole for its other leg, next to the first. It works either way round.'],
  tmp36: ['Click a hole for the TMP36’s +V leg (left, flat side facing you). Vout and GND fill the next two holes.'],
  diode: ['Click a hole for the diode’s plain end (anode).', 'Click a hole for its striped end (cathode).'],
  motor: ['Click a hole for one of the motor’s leads. The motor itself sits on the desk below.', 'Click a hole for its other lead.'],
  servo: ['Click a hole for the servo’s brown wire (GND). Red (+5V) and orange (signal) fill the next two holes.'],
  bme280: ['Click a hole for the BME280’s VIN pin. GND, SCL and SDA fill the next three holes.'],
  buzzer: ['Click a hole for the buzzer’s first leg.', 'Click the hole three along for its other leg. It works either way round.'],
  ultrasonic: ['Click a hole for the sensor’s VCC lead. TRIG, ECHO and GND fill the next three holes. The sensor sits on the desk below.'],
  pir: ['Click a hole for the motion sensor’s VCC lead. OUT and GND fill the next two holes. The sensor sits on the desk below.'],
  relay: ['Click a hole for the relay module’s VCC lead. GND and IN fill the next two holes. The module sits on the desk below.'],
  oled: ['Click a hole for the screen’s GND lead. VCC, SCL and SDA fill the next three holes. The screen sits on the desk below.'],
  lcd: ['Click a hole for the LCD’s GND lead. VCC, SDA and SCL fill the next three holes. The screen sits on the desk below.'],
}

function ToolIcon({ tool }: { tool: Tool }) {
  const box = (children: ReactNode) => <svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true">{children}</svg>
  switch (tool.kind) {
    case 'wire':
      return box(<path d="M3 17 C10 2, 24 2, 31 17" fill="none" stroke={tool.wireColor} strokeWidth="4" strokeLinecap="round" />)
    case 'resistor': {
      const bands = resistorBands(tool.ohms)
      return box(
        <>
          <line x1="1" y1="11" x2="33" y2="11" stroke="#A9AEB5" strokeWidth="2" />
          <rect x="8" y="5" width="18" height="12" rx="5" fill="#D9BB8C" />
          {bands.slice(0, 3).map((c, i) => <rect key={i} x={11 + i * 4} y="5" width="2.2" height="12" fill={c} />)}
        </>,
      )
    }
    case 'led':
      return box(
        <>
          <line x1="14" y1="14" x2="14" y2="22" stroke="#A9AEB5" strokeWidth="2" />
          <line x1="20" y1="14" x2="20" y2="20" stroke="#A9AEB5" strokeWidth="2" />
          <circle cx="17" cy="9" r="8" fill={LED_HEX[tool.color]} />
          <ellipse cx="14.5" cy="6.5" rx="2.4" ry="1.6" fill="#fff" opacity="0.6" />
        </>,
      )
    case 'button':
      return box(
        <>
          <rect x="7" y="1" width="20" height="20" rx="2" fill="#C9CDD3" stroke="#8A9099" />
          <circle cx="17" cy="11" r="6" fill="#3A3D43" />
        </>,
      )
    case 'npn':
    case 'tmp36':
      return box(
        <>
          {[11, 17, 23].map((x) => <line key={x} x1={x} y1="13" x2={x} y2="22" stroke="#A9AEB5" strokeWidth="2" />)}
          <path d="M7 14 H27 A10 10 0 0 0 7 14 Z" fill={tool.kind === 'npn' ? '#23252A' : '#3A3D45'} />
          {tool.kind === 'tmp36' && <text x="17" y="12" fontSize="4.5" fill="#fff" textAnchor="middle" fontWeight="700">TMP</text>}
        </>,
      )
    case 'pot':
      return box(
        <>
          {[11, 17, 23].map((x) => <line key={x} x1={x} y1="16" x2={x} y2="22" stroke="#A9AEB5" strokeWidth="2" />)}
          <rect x="7" y="1" width="20" height="16" rx="2" fill="#2E66C7" />
          <circle cx="17" cy="9" r="6" fill="#E8EAED" />
          <rect x="16" y="3.5" width="2" height="5" fill="#2A2C31" />
        </>,
      )
    case 'diode':
      return box(
        <>
          <line x1="1" y1="11" x2="33" y2="11" stroke="#A9AEB5" strokeWidth="2" />
          <rect x="9" y="6" width="16" height="10" rx="2.5" fill="#1E1F22" />
          <rect x="20" y="6" width="2.6" height="10" fill="#C9CDD3" />
        </>,
      )
    case 'motor':
      return box(
        <>
          <rect x="9" y="4" width="22" height="14" rx="4" fill="#C3C8CE" stroke="#8E949B" />
          <ellipse cx="5" cy="7" rx="3" ry="6" fill="#E5484D" />
          <ellipse cx="5" cy="15" rx="3" ry="6" fill="#E5484D" opacity="0.7" />
        </>,
      )
    case 'servo':
      return box(
        <>
          <rect x="4" y="6" width="26" height="12" rx="2" fill="#3A7BE6" />
          <circle cx="11" cy="12" r="3.5" fill="#F4F4F2" />
          <path d="M10 12 L11 2 L12 12 Z" fill="#F4F4F2" />
        </>,
      )
    case 'bme280':
      return box(
        <>
          {[10, 15, 20, 25].map((x) => <line key={x} x1={x} y1="16" x2={x} y2="22" stroke="#C9A64A" strokeWidth="2" />)}
          <rect x="6" y="2" width="23" height="15" rx="2" fill="#6E3FA8" />
          <rect x="14" y="5" width="6" height="6" fill="#C9CCD1" />
        </>,
      )
    case 'lcd':
      return box(
        <>
          <rect x="1" y="2" width="32" height="18" rx="2" fill="#1F7A4A" />
          <rect x="4" y="6" width="26" height="10" fill="#3B6BF0" />
          <rect x="6" y="8" width="12" height="2" fill="#F2F6FF" />
          <rect x="6" y="12" width="8" height="2" fill="#F2F6FF" />
        </>,
      )
    case 'buzzer':
      return box(<><circle cx="17" cy="11" r="10" fill="#232427" /><circle cx="17" cy="11" r="3" fill="#6b6e75" /></>)
    case 'ultrasonic':
      return box(<><rect x="2" y="3" width="30" height="15" rx="2" fill="#1d6fb8" />{[10, 24].map(x => <g key={x}><circle cx={x} cy="10.5" r="6" fill="#d4d8de" /><circle cx={x} cy="10.5" r="3.6" fill="#4b5058" /></g>)}</>)
    case 'pir':
      return box(<><rect x="4" y="3" width="26" height="17" rx="2" fill="#2c7a4b" /><circle cx="17" cy="11" r="8" fill="#f3f4f1" /><path d="M9 11H25M17 3V19" stroke="#cfd2cc" /></>)
    case 'relay':
      return box(<><rect x="2" y="3" width="30" height="16" rx="2" fill="#23408f" /><rect x="11" y="5" width="14" height="12" fill="#3f8ef0" /><rect x="27" y="5" width="4" height="12" fill="#2fa35b" /></>)
    case 'oled':
      return box(<><rect x="4" y="1" width="26" height="20" rx="2" fill="#24459c" /><rect x="6" y="5" width="22" height="12" fill="#0b0d12" /><path d="M9 13H20M9 9H14" stroke="#eaf4ff" strokeWidth="2" /></>)
    case 'ldr':
      return box(
        <>
          <line x1="14" y1="14" x2="14" y2="22" stroke="#A9AEB5" strokeWidth="2" />
          <line x1="20" y1="14" x2="20" y2="22" stroke="#A9AEB5" strokeWidth="2" />
          <circle cx="17" cy="9" r="7.5" fill="#E9E2CF" stroke="#B9AE8E" />
          <path d="M12 6 L22 7.5 L12 9 L22 10.5 L12 12" fill="none" stroke="#C0612B" strokeWidth="1.3" />
        </>,
      )
  }
}

// ---------- saving ----------

function load(key: string, initial: Placed[] = []): Placed[] {
  try {
    const raw = localStorage.getItem(key)
    const value = raw && JSON.parse(raw)
    return Array.isArray(value) && value.every(x => x && typeof x.id === 'string' && Array.isArray(x.legs)) ? value : initial
  } catch {
    return initial
  }
}

let counter = 0
const newId = () => `p${Date.now().toString(36)}${(counter++).toString(36)}`

// ---------- the workbench ----------

interface Props {
  /** Where this build is saved in the browser. */
  storageKey: string
  /** Circuit to check against. Without one, it's a free build. */
  challenge?: Challenge
  /** How bright each Arduino pin would make an LED (from the simulator). */
  brightness?: (pin: number) => number
  pressed?: boolean
  onPress?: (down: boolean) => void
  /** Shown after "That’s the right circuit." */
  doneNote?: string
  /** Angle of a servo on each Arduino pin, from the simulator. */
  servoAngles?: (pin: number) => number | undefined
  /** What the simulator puts on an LCD screen. Shown once the circuit is right. */
  lcd?: LcdView | null
  oled?: OledView | null
  /** How placed inputs look: potentiometer knob (0–1) and light on the light sensor (0–1). */
  look?: { pot?: number; light?: number; motion?: boolean }
  /** Called with the latest check whenever the build changes. */
  onCheck?: (r: CheckResult | null) => void
  onValidate?: () => void
  readOnly?: boolean
  example?: Placed[]
}

/** A bare Arduino and breadboard. Pick parts on the left and click holes to place them. */
export default function Workbench({ storageKey, challenge, brightness, pressed: buttonDown = false, onPress, onCheck, onValidate, readOnly = false, example, doneNote = 'Every part is in the right place.', look, servoAngles, lcd, oled }: Props) {
  const [{ parts, past, future }, setBoard] = useState(() => ({
    parts: load(storageKey, example), past: [] as Placed[][], future: [] as Placed[][],
  }))
  const setParts = (next: Placed[]) => setBoard(prev => ({
    parts: next, past: [...prev.past.slice(-49), prev.parts], future: [],
  }))
  const [meterOn, setMeterOn] = useState(!!example)
  const [settings, setSettings] = useState<MeterSettings>({})
  const reading = useMemo(() => meterOn ? measure(parts, settings) : null, [meterOn, parts, settings])
  const pressed = buttonDown || (meterOn && !!settings.pressed)
  const [tool, setTool] = useState<Tool | null>(null)
  const [pending, setPending] = useState<string[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [probe, setProbe] = useState<string | null>(null)
  const [cursor, setCursor] = useState<Point | null>(null)
  const [showCheck, setShowCheck] = useState(false)
  const [guided, setGuided] = useState(challenge?.id === 'build-blink-led')
  const [allTools, setAllTools] = useState(!challenge)
  const [confirmClear, setConfirmClear] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const partsRef = useRef(parts)
  useEffect(() => {
    partsRef.current = parts
  }, [parts])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(parts))
    } catch {
      // Storage unavailable: the build lasts until the page closes.
    }
  }, [storageKey, parts])

  const result = useMemo(() => (challenge ? checkBuild(parts, challenge) : null), [parts, challenge])
  useEffect(() => {
    onCheck?.(result)
  }, [result, onCheck])

  const pickTool = (t: Tool) => {
    const same = tool?.name === t.name
    setTool(same ? null : t)
    setPending([])
    setProblem(null)
    setSelected(null)
    setProbe(null)
  }
  const cancel = () => {
    setTool(null)
    setPending([])
    setProblem(null)
  }

  const onPoint = (id: string) => {
    if (!tool) {
      setSelected(null)
      setProbe(probe === id ? null : id)
      return
    }
    const why = placementProblem(tool.kind, pending, id, parts)
    if (why) {
      setProblem(why)
      return
    }
    setProblem(null)
    const next = [...pending, id]
    if (next.length < LEGS_TO_CLICK[tool.kind]) {
      setPending(next)
      return
    }
    const legs = next.length === 1 ? expandLegs(tool.kind, id)! : next
    const part: Placed = { id: newId(), kind: tool.kind, legs }
    if (tool.kind === 'wire') part.wireColor = tool.wireColor
    if (tool.kind === 'resistor') part.ohms = tool.ohms
    if (tool.kind === 'led') part.color = tool.color
    setParts([...parts, part])
    setPending([])
    // Keep the wire tool in hand: circuits need lots of wires.
    if (tool.kind !== 'wire') setTool(null)
  }

  const remove = (id: string) => {
    setParts(parts.filter((x) => x.id !== id))
    setSelected(null)
  }

  const turn = (id: string) => {
    const part = parts.find((x) => x.id === id)
    if (!part) return
    const options = turnOptions(part)
    if (!options) {
      setProblem(part.kind === 'button' ? 'A push button only fits one way: across the middle gap.' : part.kind === 'motor' ? 'A motor’s leads are flexible: drag a lead’s end to move it.' : 'Wires don’t turn. Drag an end to move it.')
      return
    }
    const legs = options.find((o) => !shapeProblem(part, o, parts))
    if (!legs) {
      setProblem(`Can’t turn it there. ${shapeProblem(part, options[0], parts)}`)
      return
    }
    setProblem(null)
    setParts(parts.map((x) => (x.id === id ? { ...x, legs: legs as string[] } : x)))
  }

  const svgPoint = (clientX: number, clientY: number): Point | null => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return null
    const r = svg.getBoundingClientRect()
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    return { x: pt.x, y: pt.y }
  }

  const finishDrag = (d: Drag) => {
    const all = partsRef.current
    if (d.kind === 'palette') {
      if (!d.moved) return pickTool(d.tool)
      if (!d.at) return
      if (d.tool.kind === 'wire') {
        const start = nearestPoint(d.at, true)
        if (!start) return
        const why = placementProblem('wire', [], start, all)
        setTool(d.tool)
        setSelected(null)
        setProbe(null)
        if (why) {
          setPending([])
          setProblem(why)
        } else {
          setPending([start])
          setProblem(null)
        }
        return
      }
      const at = nearestPoint(d.at, false)
      const legs = at ? dropLegs(d.tool.kind, at) : null
      const part: Placed = { id: newId(), kind: d.tool.kind, legs: legs ?? [] }
      if (d.tool.kind === 'resistor') part.ohms = d.tool.ohms
      if (d.tool.kind === 'led') part.color = d.tool.color
      const why = legs ? shapeProblem(part, legs, all) : 'Drop it onto the breadboard, with room for all its legs.'
      if (why) return setProblem(why)
      setProblem(null)
      setTool(null)
      setPending([])
      setParts([...all, part])
      setSelected(part.id)
      return
    }
    const part = all.find((x) => x.id === d.id)
    if (!part) return
    if (!d.moved) {
      setProbe(null)
      setSelected((cur) => (cur === part.id ? null : part.id))
      return
    }
    if (!d.at) return
    const legs = movedLegs(part, d.grab, d.at)
    const why = shapeProblem(part, legs, all)
    if (why) return setProblem(`Can’t put it there. ${why}`)
    setProblem(null)
    setSelected(part.id)
    setParts(all.map((x) => (x.id === part.id ? { ...x, legs: legs as string[] } : x)))
  }

  const beginDrag = (d: Drag) => {
    dragRef.current = d
    setDrag(d)
    const move = (e: PointerEvent) => {
      const cur = dragRef.current
      if (!cur) return
      const moved = cur.moved || Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY) > 5
      const next = { ...cur, moved, at: svgPoint(e.clientX, e.clientY) }
      dragRef.current = next
      setDrag(next)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      const fin = dragRef.current
      dragRef.current = null
      setDrag(null)
      if (fin) finishDrag(fin)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const restore = (redo = false) => {
    const next = (redo ? future : past).at(-1)
    if (!next) return
    setBoard({
      parts: next,
      past: redo ? [...past, parts] : past.slice(0, -1),
      future: redo ? future.slice(0, -1) : [...future, parts],
    })
    setSelected(null)
    setProbe(null)
    cancel()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
    if (e.metaKey || e.ctrlKey) {
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        restore(e.shiftKey)
      }
      return
    }
    if ((e.key === 'r' || e.key === 'R') && selected) turn(selected)
    if (e.key === 'Escape') {
      cancel()
      setSelected(null)
      setProbe(null)
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
      e.preventDefault()
      remove(selected)
    }
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pending.length || !svgRef.current) return
    const ctm = svgRef.current.getScreenCTM()
    if (!ctm) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    setCursor({ x: pt.x, y: pt.y })
  }

  // Which holes the probed point is joined to (through strips, rails and wires).
  const probed = useMemo(() => {
    if (!probe) return null
    const net = netsOf(parts, pressed)
    const target = net(probe)
    return {
      holes: new Set(ALL_HOLES.filter((h) => net(h) === target)),
      pins: new Set(UNO_PINS.filter((x) => net(`uno:${x.id}`) === target).map((x) => x.id)),
    }
  }, [probe, parts, pressed])

  const highlight = probed?.holes ?? new Set(pending.filter((p) => !p.startsWith('uno:')))
  const highlightPins = probed?.pins ?? new Set(pending.filter((p) => p.startsWith('uno:')).map((p) => p.slice(4)))

  // An LED lights only once the whole circuit is right.
  const ledBrightness = (part: Placed) => {
    if (reading) return Math.min(1, (reading.currents.get(part.id) ?? 0) / 14)
    if (!result?.ok || !challenge || !brightness) return 0
    const name = Object.keys(result.mapping).find((n) => result.mapping[n] === part.id)
    const pin = name ? challenge.parts[name].pin : undefined
    return pin === undefined ? 0 : brightness(pin)
  }
  const mappedPin = (part: Placed, pinOf: (n: string) => number | undefined) => {
    if (!result?.ok || !challenge) return undefined
    const name = Object.keys(result.mapping).find((n) => result.mapping[n] === part.id)
    return name ? pinOf(name) : undefined
  }
  // A motor spins at the speed of the pin driving its transistor; a servo turns to its pin's angle.
  const motorSpeed = (part: Placed) => {
    const pin = mappedPin(part, () => challenge?.motorPin)
    return pin === undefined || !brightness ? 0 : brightness(pin)
  }
  const servoAngle = (part: Placed) => {
    const pin = mappedPin(part, () => challenge?.servoPin)
    return pin === undefined ? 90 : (servoAngles?.(pin) ?? 90)
  }
  const buttonLive = !!(result?.ok && challenge?.buttonPin !== undefined && onPress)

  const placing = !!tool
  const partProps = (x: Placed) => ({
    role: 'button',
    tabIndex: placing ? -1 : 0,
    'aria-label': `${describePart(x)}. Drag to move${x.kind === 'wire' ? ' an end' : ''}.`,
    'aria-pressed': selected === x.id,
    onPointerDown: (e: React.PointerEvent) => {
      if (placing || e.button !== 0) return
      if (x.kind === 'button' && buttonLive) return // pressing it, not moving it
      e.stopPropagation()
      e.preventDefault()
      const at = svgPoint(e.clientX, e.clientY)
      const legs = x.legs.map(pos)
      const grab = at ? legs.reduce((bi, q, i) => (Math.hypot(q.x - at.x, q.y - at.y) < Math.hypot(legs[bi].x - at.x, legs[bi].y - at.y) ? i : bi), 0) : 0
      beginDrag({ kind: 'move', id: x.id, grab, startX: e.clientX, startY: e.clientY, moved: false, at })
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        setProbe(null)
        setSelected(selected === x.id ? null : x.id)
      }
    },
    style: {
      cursor: placing ? undefined : drag?.kind === 'move' && drag.moved ? 'grabbing' : 'grab',
      pointerEvents: placing ? ('none' as const) : undefined,
      outline: 'none',
      touchAction: 'none' as const,
      opacity: drag?.kind === 'move' && drag.moved && drag.id === x.id ? 0.25 : 1,
      filter: selected === x.id ? 'drop-shadow(0 0 3px #0FA3A3) drop-shadow(0 0 2px #0FA3A3)' : undefined,
    },
  })

  // What a drag would do if dropped now.
  let ghost: { part: Placed; ok: boolean } | null = null
  let dropRing: { p: Point; ok: boolean } | null = null
  if (drag?.moved && drag.at) {
    if (drag.kind === 'palette') {
      if (drag.tool.kind === 'wire') {
        const at = nearestPoint(drag.at, true)
        if (at) dropRing = { p: pos(at), ok: !placementProblem('wire', [], at, parts) }
      } else {
        const at = nearestPoint(drag.at, false)
        const legs = at ? dropLegs(drag.tool.kind, at) : null
        const t = drag.tool
        const part: Placed = { id: 'ghost', kind: t.kind, legs: legs ?? [], ohms: t.kind === 'resistor' ? t.ohms : undefined, color: t.kind === 'led' ? t.color : undefined }
        if (legs) ghost = { part, ok: !shapeProblem(part, legs, parts) }
      }
    } else {
      const part = parts.find((x) => x.id === drag.id)
      if (part) {
        const legs = movedLegs(part, drag.grab, drag.at)
        const ok = !shapeProblem(part, legs, parts)
        if (legs.every((l) => l !== null)) ghost = { part: { ...part, id: 'ghost', legs: legs as string[] }, ok }
        else dropRing = { p: drag.at, ok: false }
      }
    }
  }

  const renderPart = (x: Placed) => {
    const p = x.legs.map(pos)
    switch (x.kind) {
      case 'wire': {
        const d = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y)
        return <Wire from={p[0]} to={p[1]} color={x.wireColor ?? '#E5484D'} sag={Math.min(p[0].y, p[1].y) > BB.y + BB_H / 2 ? Math.abs(p[0].y - p[1].y) + 10 : -12 - Math.min(70, d * 0.18)} title={describePart(x)} />
      }
      case 'resistor':
        return <Resistor from={p[0]} to={p[1]} ohms={x.ohms ?? 220} />
      case 'led':
        return <Led anode={p[0]} cathode={p[1]} color={LED_HEX[x.color ?? 'red']} brightness={x.id === 'ghost' ? 0 : ledBrightness(x)} />
      case 'button':
        return <PushButton topLeft={p[0]} bottomLeft={p[1]} topRight={p[2]} bottomRight={p[3]} pressed={pressed} onPress={buttonLive && !placing && x.id !== 'ghost' ? onPress : undefined} />
      case 'npn':
        return <Transistor e={p[0]} b={p[1]} c={p[2]} />
      case 'tmp36':
        return <Tmp36 vs={p[0]} out={p[1]} gnd={p[2]} />
      case 'pot':
        return <Potentiometer a={p[0]} w={p[1]} b={p[2]} value={look?.pot ?? settings.pot ?? 0.5} />
      case 'ldr':
        return <Photoresistor a={p[0]} b={p[1]} light={look?.light ?? settings.light ?? 0.5} />
      case 'diode':
        return <Diode anode={p[0]} cathode={p[1]} />
      case 'motor':
        return <DcMotor a={p[0]} b={p[1]} body={deskSpot((p[0].x + p[1].x) / 2, 70)} speed={x.id === 'ghost' ? 0 : motorSpeed(x)} />
      case 'bme280':
        return <Bme280 vin={p[0]} gnd={p[1]} scl={p[2]} sda={p[3]} />
      case 'lcd': {
        const live = x.id !== 'ghost' && result?.ok && lcd?.connected
        return <Lcd1602 gnd={p[0]} vcc={p[1]} sda={p[2]} scl={p[3]} body={{ x: Math.max(230, Math.min(W - 215, (p[0].x + p[3].x) / 2)), y: LCD_Y }} lines={live ? lcd.lines : undefined} backlight={!!(live && lcd.backlight)} />
      }
      case 'buzzer':
        return <Piezo plus={p[0]} minus={p[1]} sounding={x.id !== 'ghost' && ledBrightness(x) > 0} />
      case 'ultrasonic':
        return <Ultrasonic legs={p} body={deskSpot((p[0].x + p[3].x) / 2, 113)} />
      case 'pir':
        return <Pir legs={p} body={deskSpot(p[1].x, 58)} motion={x.id !== 'ghost' && !!look?.motion} />
      case 'relay':
        return <RelayModule legs={p} body={deskSpot(p[1].x, 88)} on={x.id !== 'ghost' && ledBrightness(x) > 0} />
      case 'oled':
        return <Oled legs={p} body={{ x: Math.max(OLED_SIZE.w / 2 + 30, Math.min(W - OLED_SIZE.w / 2 - 10, p[1].x - 80)), y: LCD_Y }} view={x.id !== 'ghost' && result?.ok ? oled : null} />
      case 'servo':
        return <Servo gnd={p[0]} vcc={p[1]} sig={p[2]} body={deskSpot(p[1].x, 95)} angle={x.id === 'ghost' ? 90 : servoAngle(x)} />
    }
  }

  const bigScreen = (kind: PartKind) => kind === 'lcd' || kind === 'oled'
  const hasLcd = parts.some((x) => bigScreen(x.kind)) || (drag?.kind === 'palette' && bigScreen(drag.tool.kind))
  const ordered = [...parts.filter((x) => x.kind !== 'wire'), ...parts.filter((x) => x.kind === 'wire')]
  const prompt = tool ? PROMPTS[tool.kind][pending.length] : null
  const selectedPart = parts.find((x) => x.id === selected)
  const guide = challenge && WIRING[challenge.id]
  const guideStep = guide?.findIndex(t => !parts.some(p => matches(p, t))) ?? -1
  const next = guided && !result?.ok && guide?.[guideStep]
  const suggested = next ? suggestedTool(next) : null
  const toolMatches = suggested && (tool === suggested || (suggested.kind === 'wire' && tool?.kind === 'wire'))
  const offGuide = next && parts.some(part => !guide?.some(t => matches(part, t)))
  const target = next && !offGuide && toolMatches && pending.every((p, i) => p === next.legs[i]) ? next.legs[pending.length] : null
  const targetPos = target && pos(target)
  const needed = (tools: Tool[]) => allTools || !challenge ? tools : tools.filter(t =>
    Object.values(challenge.parts).some(p => p.kind === t.kind && (t.kind !== 'resistor' || t.ohms === p.ohms) && (t.kind !== 'led' || t.color === (p.color ?? 'red'))))

  const describePart = (x: Placed) => {
    const where = x.legs.map(pointLabel)
    switch (x.kind) {
      case 'wire': return `Wire from ${where[0]} to ${where[1]}`
      case 'resistor': return `${ohmsLabel(x.ohms ?? 0)} resistor from ${where[0]} to ${where[1]}`
      case 'led': return `${x.color} LED, long leg in ${where[0]}, short leg in ${where[1]}`
      case 'button': return `Push button across columns ${x.legs[0].slice(1)} and ${x.legs[2].slice(1)}`
      case 'npn': return `Transistor: E in ${where[0]}, B in ${where[1]}, C in ${where[2]}`
      case 'pot': return `Potentiometer: ends in ${where[0]} and ${where[2]}, wiper in ${where[1]}`
      case 'ldr': return `Light sensor in ${where[0]} and ${where[1]}`
      case 'tmp36': return `TMP36: +V in ${where[0]}, Vout in ${where[1]}, GND in ${where[2]}`
      case 'diode': return `Diode: plain end in ${where[0]}, striped end in ${where[1]}`
      case 'motor': return `DC motor with leads in ${where[0]} and ${where[1]}`
      case 'bme280': return `BME280 sensor: VIN in ${where[0]}, GND in ${where[1]}, SCL in ${where[2]}, SDA in ${where[3]}`
      case 'lcd': return `LCD screen leads: GND in ${where[0]}, VCC in ${where[1]}, SDA in ${where[2]}, SCL in ${where[3]}`
      case 'buzzer': return `Buzzer in ${where[0]} and ${where[1]}`
      case 'ultrasonic': return `Distance sensor leads: VCC in ${where[0]}, TRIG in ${where[1]}, ECHO in ${where[2]}, GND in ${where[3]}`
      case 'pir': return `Motion sensor leads: VCC in ${where[0]}, OUT in ${where[1]}, GND in ${where[2]}`
      case 'relay': return `Relay module leads: VCC in ${where[0]}, GND in ${where[1]}, IN in ${where[2]}`
      case 'oled': return `OLED screen leads: GND in ${where[0]}, VCC in ${where[1]}, SCL in ${where[2]}, SDA in ${where[3]}`
      case 'servo': return `Servo: brown (GND) in ${where[0]}, red (+5V) in ${where[1]}, orange (signal) in ${where[2]}`
    }
  }

  const paletteGroup = (title: string, tools: Tool[], compact = false) => tools.length > 0 && (
    <div className="stack" style={{ gap: 6 }}>
      <h3 className="palette-title">{title}</h3>
      <div className={compact ? 'palette-swatches' : 'stack'} style={compact ? undefined : { gap: 6 }}>
        {tools.map((t) => (
          <button key={t.name} type="button" className={`palette-item${compact ? ' swatch' : ''}${suggested === t && !toolMatches && !offGuide ? ' suggested' : ''}`} aria-pressed={tool?.name === t.name} aria-label={compact ? t.name : undefined} title={`${t.name}: click, or drag onto the breadboard`}
            style={{ touchAction: 'pan-y' }}
            onPointerUp={e => { if (e.pointerType === 'touch') pickTool(t) }}
            onPointerDown={(e) => {
              if (e.button !== 0 || e.pointerType === 'touch') return
              e.preventDefault()
              beginDrag({ kind: 'palette', tool: t, startX: e.clientX, startY: e.clientY, moved: false, at: null })
            }}
            onClick={(e) => {
              // Pointer clicks are handled by the drag code; this is for the keyboard.
              if (e.detail === 0) pickTool(t)
            }}>
            <ToolIcon tool={t} />
            {!compact && t.name}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="workbench" onKeyDown={readOnly ? undefined : onKeyDown}>
      {!readOnly && <aside className="palette" aria-label="Parts">
        {paletteGroup('Wires', WIRES, true)}
        {paletteGroup('Resistors', needed(RESISTORS))}
        {paletteGroup('LEDs', needed(LEDS), allTools)}
        {paletteGroup('Inputs and sensors', needed(INPUTS))}
        {paletteGroup('Other parts', needed(OTHER))}
        {challenge && <button className="hint-button" onClick={() => setAllTools(!allTools)}>{allTools ? 'Project parts only' : 'Show all parts'}</button>}
      </aside>}

      <div className="stack bench-board">
        {!readOnly && <>
        <div className="board-tools">
          {!challenge && <label><input type="checkbox" checked={meterOn} onChange={e => setMeterOn(e.target.checked)} />DC meter</label>}
          {guide && <label><input type="checkbox" checked={guided} onChange={e => setGuided(e.target.checked)} />Placement guide</label>}
        </div>
        {reading && <Meter parts={parts} probe={probe} selected={selectedPart} reading={reading} settings={settings} change={setSettings} />}
        {next && suggested && guide && <div className="wire-guide" aria-live="polite">
          {offGuide ? <p>You’re using a different layout. You can finish your own circuit and check it, or undo the different placements to follow this example.</p> :
            <>
              <p><strong>{guideStep + 1} of {guide.length} · {suggested.name}</strong> {next.purpose}</p>
              {target ? <button className="btn btn-ghost" onClick={() => onPoint(target)}>Use {pointLabel(target)}</button> :
                <button className="btn btn-ghost" onClick={() => { if (tool === suggested) setPending([]); else pickTool(suggested) }}>Select {suggested.name}</button>}
            </>}
        </div>}
        <div className={`bench-prompt${problem ? ' bad' : tool ? ' active' : ''}`} aria-live="polite">
          {problem ?? (target ? `${prompt} Choose the marked point or use the button above.` : prompt) ?? (parts.length ? 'Drag a part to move it. Select a part to edit it or a hole to trace its connections.' : 'Choose a part, then click holes to plug it in. You can also drag parts into place.')}
          {tool && (
            <button type="button" className="btn btn-ghost" style={{ minHeight: 32, padding: '4px 12px', fontSize: 13, marginLeft: 'auto' }} onClick={cancel}>
              {tool.kind === 'wire' && !pending.length ? 'Done with wires' : 'Cancel'}
            </button>
          )}
        </div>

        </>}
        <div className="board-viewport">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${hasLcd ? H_LCD : parts.some(x => ['motor', 'servo', 'ultrasonic', 'pir', 'relay'].includes(x.kind)) ? H : H - DESK_H}`}
          role="group"
          aria-label={readOnly ? 'Your circuit on the breadboard' : 'Workbench with an Arduino Uno and a breadboard you can plug parts into'}
          onPointerMove={readOnly ? undefined : onPointerMove}
          onPointerLeave={() => setCursor(null)}
          style={{ width: '100%', background: 'transparent', borderRadius: 10, display: 'block', touchAction: 'manipulation' }}
        >
          <rect width={W} height={hasLcd ? H_LCD : H} fill="transparent" onClick={() => { setSelected(null); setProbe(null) }} />
          <ArduinoUno x={UNO.x} y={UNO.y} ledL={reading ? (reading.voltage('uno:D13') ?? 0) > 2.5 : (brightness?.(13) ?? 0) > 0.02} />
          <Breadboard x={BB.x} y={BB.y} highlight={highlight} highlightColor={probed ? '#0FA3A3' : '#F5A524'} onHole={readOnly ? undefined : (h: HoleId) => onPoint(h)} holeLabel={holeLabel} />
          {!readOnly && UNO_PINS.map((pin) => {
            const lit = highlightPins.has(pin.id)
            return (
              <g key={pin.id} role="button" tabIndex={0} aria-label={`Arduino ${pin.label}`} className="bb-hole" style={{ cursor: 'pointer', outline: 'none' }}
                onClick={() => onPoint(`uno:${pin.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onPoint(`uno:${pin.id}`)
                  }
                }}>
                <rect x={pin.p.x - PITCH / 2} y={pin.p.y - PITCH / 2} width={PITCH} height={PITCH} fill="transparent" />
                <rect x={pin.p.x - 5.5} y={pin.p.y - 5.5} width="11" height="11" rx="2" fill={lit ? (probed ? '#0FA3A3' : '#F5A524') : 'transparent'} opacity="0.55" />
              </g>
            )
          })}

          {ordered.map((x) => <g key={x.id} {...(readOnly ? {} : partProps(x))}>{renderPart(x)}</g>)}
          {!readOnly && targetPos && <g pointerEvents="none">
            <circle cx={targetPos.x} cy={targetPos.y} r="11" stroke="white" fill="#7957f644" strokeWidth="6" />
            <circle cx={targetPos.x} cy={targetPos.y} r="11" stroke="var(--purple)" fill="none" strokeWidth="3" />
            <path d={`M${targetPos.x} ${targetPos.y-14} l-7 -12h14z`} fill="var(--purple)" stroke="white" />
          </g>}

          {!readOnly && ghost && (
            <g style={{ pointerEvents: 'none', opacity: 0.7, filter: ghost.ok ? 'drop-shadow(0 0 3px #F5A524)' : 'drop-shadow(0 0 3px #D93A30) grayscale(0.6)' }}>
              {renderPart(ghost.part)}
            </g>
          )}
          {!readOnly && dropRing && <circle cx={dropRing.p.x} cy={dropRing.p.y} r="8" fill="none" stroke={dropRing.ok ? '#F5A524' : '#D93A30'} strokeWidth="3" style={{ pointerEvents: 'none' }} />}

          {!readOnly && pending.length > 0 && cursor && (
            <line x1={pos(pending[0]).x} y1={pos(pending[0]).y} x2={cursor.x} y2={cursor.y} stroke={tool?.kind === 'wire' ? tool.wireColor : '#8A9099'} strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" opacity="0.8" style={{ pointerEvents: 'none' }} />
          )}
        </svg>
        </div>

        {!readOnly && <>
        <div className="board-actions">
          {selectedPart && (
            <>
              {selectedPart.kind === 'resistor' ? <label>Resistance <select value={selectedPart.ohms} onChange={e =>
                setParts(parts.map(p => p === selectedPart ? { ...p, ohms: Number(e.target.value) } : p))}>
                {RESISTORS.map(r => r.kind === 'resistor' && <option key={r.ohms} value={r.ohms}>{ohmsLabel(r.ohms)}</option>)}
              </select></label> : <span style={{ fontSize: 14 }}>{describePart(selectedPart)}</span>}
              <button type="button" className="btn btn-ghost" style={{ minHeight: 36, padding: '6px 12px', fontSize: 14 }} onClick={() => remove(selectedPart.id)}>Remove</button>
              {selectedPart.kind !== 'wire' && selectedPart.kind !== 'button' && (
                <button type="button" className="btn btn-ghost" style={{ minHeight: 36, padding: '6px 12px', fontSize: 14 }} onClick={() => turn(selectedPart.id)} title="Shortcut: R">
                  {IN_A_ROW[selectedPart.kind] ? 'Turn round' : 'Turn'}
                </button>
              )}
            </>
          )}
          <span className="board-checks">
            <button type="button" className="btn btn-ghost" style={{ minHeight: 36, padding: '6px 12px', fontSize: 14 }} disabled={!past.length} onClick={() => restore()}>Undo</button>
            <button type="button" className="btn btn-ghost" disabled={!future.length} onClick={() => restore(true)}>Redo</button>
            <button type="button" className="btn btn-ghost" style={{ minHeight: 36, padding: '6px 12px', fontSize: 14 }} disabled={!parts.length && !example}
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true)
                  setTimeout(() => setConfirmClear(false), 3000)
                  return
                }
                setParts(example ?? [])
                setSettings({})
                cancel()
                setConfirmClear(false)
                setSelected(null)
                setProbe(null)
              }}>
              {confirmClear ? 'Click again to confirm' : example ? 'Restore example' : 'Clear board'}
            </button>
            {challenge && <button type="button" className="btn btn-primary" style={{ minHeight: 36, padding: '6px 14px', fontSize: 14 }} onClick={() => { setShowCheck(true); onValidate?.() }}>Check my circuit</button>}
          </span>
        </div>

        {challenge && result && (result.ok || showCheck) && (
          <div className={`bench-result ${result.ok ? 'good' : 'bad'}`} role="status">
            {result.ok ? (
              <p><strong>That’s the right circuit.</strong> {doneNote}</p>
            ) : (
              <>
                <p><strong>Not quite yet.</strong></p>
                <ul>{result.messages.map((m) => <li key={m}>{m}</li>)}</ul>
              </>
            )}
          </div>
        )}
        </>}
      </div>
    </div>
  )
}
