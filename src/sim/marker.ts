import type { Look } from '../components/AnalogCircuits'
import { fastClock } from './clock'
import { START_LOOK, circuitInputs, type Wiring } from './inputs'
import type { OledView } from './oled'
import { parsePython, runPython } from './python'
import { ROVER_START, driveRover, rangeAhead, wheels, type RoverState } from './rover'
import { parseSketch, runProgram, type PinState } from './sketch'

/** What happens around the board while the learner's program runs. Times are in milliseconds. */
export interface Scene {
  /** How long to run for. */
  ms: number
  /** When the button is held down. */
  press?: [from: number, to: number][]
  /** Press the button this long after a pin switches on: once for each number in the list. */
  react?: { pin: number; after: number[] }
  /** Where the sliders start. */
  look?: Partial<Look>
  /** Sliders that move later. */
  change?: ({ at: number } & Partial<Look>)[]
  /** Pages opened in a browser. */
  visit?: { at: number; path: string }[]
}

/**
 * One thing a program must do on the project's circuit. The program is run in the scene and `pass` looks
 * at what the pins, screens and messages did, so any code that does the job is accepted.
 */
export interface HardwareTest extends Scene {
  /** What was tried, such as "Button held down". */
  name: string
  pass: (r: Recording) => boolean
  /** Advice when it fails. */
  say: string
  /** Show the learner what their program printed or put on its screen. */
  show?: 'serial' | 'lcd' | 'oled' | 'pages'
}

export interface Span { from: number; ms: number; to: number }
export interface Page { path: string; status: number; body: string; /** How long the answer took. */ took: number }

/** Everything a program did while it ran. */
export class Recording {
  ms: number
  error: { line: number; message: string } | null = null
  /** Python reached the end of the script. */
  ended = false
  serial = ''
  prints: { t: number; text: string }[] = []
  lcd: { t: number; text: string }[] = []
  oled: { t: number; text: string; view: OledView }[] = []
  pages: Page[] = []
  robot: ({ t: number; range: number; left: number; right: number } & RoverState)[] = []
  private log: { t: number; pins: Record<number, PinState> }[] = []

  constructor(ms: number) {
    this.ms = ms
  }
  addPins(t: number, pins: Record<number, PinState>) {
    // Changes at the same instant are too quick to see, so only the last one counts.
    if (this.log.at(-1)?.t === t) this.log.pop()
    this.log.push({ t, pins })
  }
  pin(pin: number, t: number): PinState | undefined {
    let found: PinState | undefined
    for (const e of this.log) {
      if (e.t > t) break
      found = e.pins[pin]
    }
    return found
  }
  /** Changes in something about a pin, in order. */
  private changes<T>(get: (pins: Record<number, PinState>) => T | undefined): { t: number; v: T }[] {
    const out: { t: number; v: T }[] = []
    for (const { t, pins } of this.log) {
      const v = get(pins)
      if (v !== undefined && v !== out.at(-1)?.v) out.push({ t, v })
    }
    return out
  }
  /** Brightness or power on a pin: 0 to 255. */
  level = (pin: number, t: number) => levelOf(this.pin(pin, t)) ?? 0
  isOn = (pin: number, t: number) => this.level(pin, t) > 0
  levels = (pin: number) => this.changes(p => levelOf(p[pin]))
  angles = (pin: number) => this.changes(p => p[pin]?.servo)
  shifts = (pin: number) => this.changes(p => p[pin]?.shift).map(x => x.v)
  steps = (pin: number) => this.changes(p => p[pin]?.steps)
  /** Each time a pin was on. The last one is cut off when the run ends. */
  spans(pin: number): Span[] {
    return this.runs(p => (levelOf(p[pin]) ?? 0) > 0).filter(s => s.v)
  }
  /** Each stretch of time that something stayed the same. */
  runs<T>(get: (pins: Record<number, PinState>) => T): (Span & { v: T })[] {
    const list = this.changes(get)
    return list.map((c, i) => {
      const to = list[i + 1]?.t ?? this.ms
      return { v: c.v, from: c.t, to, ms: to - c.t }
    }).filter(s => s.ms > 0)
  }
  /** On, off, on, off… times, starting with the first time the pin comes on. Unfinished ones are left out. */
  pattern(pin: number): number[] {
    const all = this.runs(p => (levelOf(p[pin]) ?? 0) > 0)
    return all.slice(all.findIndex(s => s.v)).filter((s, i) => (i > 0 || s.v) && s.to < this.ms).map(s => s.ms)
  }
  /** Which of several pins are on together, such as '110', and for how long. Leaves out times when all are off. */
  combos(pins: number[]) {
    return this.runs(p => pins.map(n => levelOf(p[n]) ? 1 : 0).join('')).filter(s => s.v.includes('1'))
  }
  tones(pin: number) {
    return this.runs(p => p[pin]?.tone ?? 0).filter(s => s.v).map(s => ({ ...s, hz: s.v }))
  }
  /** Text printed between two times. */
  said = (from: number, to = this.ms) => this.prints.filter(p => p.t >= from && p.t < to).map(p => p.text).join('')
  screen = (t = this.ms) => this.lcd.filter(x => x.t <= t).at(-1)?.text ?? ''
  oledAt = (t = this.ms) => this.oled.filter(x => x.t <= t).at(-1)
}

const levelOf = (p: PinState | undefined) => p && (p.pwm ?? (p.high ? 255 : 0))

/** Longest a check may keep the page busy, in real milliseconds. */
const PATIENCE = 2500

/** Run a program on a project's circuit without waiting for its delays. */
export async function record(wiring: Wiring, code: string, scene: Scene): Promise<Recording> {
  const r = new Recording(scene.ms)
  const python = wiring.lang === 'python'
  const parsed = python ? parsePython(code) : parseSketch(code)
  if (!parsed.ok) {
    r.error = parsed.error
    return r
  }
  r.addPins(0, {})
  const clock = fastClock()
  const look: Look = { ...START_LOOK, ...scene.look }
  const presses = [...scene.press ?? []]
  const reactions = [...scene.react?.after ?? []]
  let robot = ROVER_START
  let robotAt = 0
  let pins: Record<number, PinState> = {}
  const move = () => {
    robot = driveRover(robot, pins, (clock.now() - robotAt) / 1000)
    robotAt = clock.now()
  }
  const inputs = circuitInputs(wiring, {
    look: () => look,
    pressed: () => presses.some(([a, b]) => clock.now() >= a && clock.now() < b),
    now: clock.now,
    range: wiring.rover ? () => (move(), rangeAhead(robot)) : undefined,
  })
  const print = (text: string) => {
    if (r.serial.length > 60_000) return
    r.serial += text
    r.prints.push({ t: clock.now(), text })
  }
  const common = {
    ...inputs, clock, slice: 400,
    onPins: (next: Record<number, PinState>) => {
      const pin = scene.react?.pin
      if (pin !== undefined && next[pin]?.high && !pins[pin]?.high && reactions.length) {
        const at = clock.now() + reactions.shift()!
        presses.push([at, at + 150])
      }
      if (wiring.rover) move()
      pins = next
      r.addPins(clock.now(), next)
    },
    onError: (e: { line: number; message: string }) => { r.error = e },
  }
  for (const { at, ...to } of scene.change ?? []) clock.later(() => Object.assign(look, to), at)
  const runner = parsed.program instanceof Array
    ? runPython(parsed.program, { ...common, onOutput: print, onDone: () => { r.ended = true } })
    : runProgram(parsed.program, {
        ...common, board: wiring.board, onSerial: print,
        onLcd: (_name, v) => {
          // Keep the last picture of each instant, not every letter as it is written.
          if (r.lcd.at(-1)?.t === clock.now()) r.lcd.pop()
          r.lcd.push({ t: clock.now(), text: v.connected ? v.lines.join('\n') : '' })
        },
        onOled: view => { r.oled.push({ t: clock.now(), text: view.text, view }) },
      })
  for (const { at, path } of scene.visit ?? []) clock.later(() => {
    const page: Page = { path, status: 0, body: '', took: Infinity }
    r.pages.push(page)
    const asked = clock.now()
    void runner.request(path)?.then(({ status, body }) => Object.assign(page, { status, body }))
    // Promises only settle after the run, so watch for the server getting round to it.
    const poll = () => {
      if (page.took !== Infinity) return
      if (answered(page)) page.took = clock.now() - asked
      else clock.later(poll, 20)
    }
    clock.later(poll, 20)
  }, at)
  if (wiring.rover) {
    const track = () => {
      move()
      const w = wheels(pins)
      r.robot.push({ t: clock.now(), range: rangeAhead(robot), ...w, ...robot })
      clock.later(track, 20)
    }
    track()
  }
  const answered = (page: Page) => page.status > 0
  const began = Date.now()
  // Hand control back now and then, which also lets page requests settle.
  for (let t = 0; t < scene.ms && !r.error; t += 100) {
    clock.run(Math.min(100, scene.ms - t))
    await Promise.resolve()
    await Promise.resolve()
    if (Date.now() - began > PATIENCE) {
      r.error = { line: 0, message: 'This program does so much work without a pause that the check gave up. Add a short delay to its main loop.' }
    }
  }
  runner.stop()
  return r
}

export interface Marking {
  ok: boolean
  message: string
  /** Each check in order. The ones after a failure aren't tried. */
  checks: { name: string; state: 'pass' | 'fail' | 'skipped' }[]
  /** What the program produced in the failed check, when that helps. */
  got?: string
  show?: HardwareTest['show']
}

/** Run every test, stopping at the first that fails. */
export async function mark(wiring: Wiring, code: string, tests: HardwareTest[]): Promise<Marking> {
  const parsed = wiring.lang === 'python' ? parsePython(code) : parseSketch(code)
  if (!parsed.ok) return { ok: false, message: `Fix line ${parsed.error.line} first. ${parsed.error.message}`, checks: [] }
  for (const [i, t] of tests.entries()) {
    const r = await record(wiring, code, t)
    if (!r.error && t.pass(r)) continue
    const checks = tests.map((x, n) => ({ name: x.name, state: n < i ? 'pass' as const : n === i ? 'fail' as const : 'skipped' as const }))
    if (r.error) return { ok: false, checks, message: `${r.error.line ? `Line ${r.error.line} stopped the program. ` : ''}${r.error.message}` }
    const got = t.show === 'serial' ? r.serial.trim().split('\n').slice(-8).join('\n')
      : t.show === 'lcd' ? r.screen()
        : t.show === 'oled' ? r.oledAt()?.text.trim() ?? ''
          : t.show === 'pages' ? r.pages.map(p => `${p.path}: ${p.status ? p.body.slice(0, 200) : '(no answer)'}`).join('\n') : undefined
    return { ok: false, message: t.say, checks, got, show: t.show }
  }
  return { ok: true, message: '', checks: tests.map(t => ({ name: t.name, state: 'pass' })) }
}

/** The numbers in some text, in order. */
export const numbersIn = (text: string) => (text.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
export const near = (a: number | undefined, b: number, within: number) => a !== undefined && Math.abs(a - b) <= within
/** Does a list of times start like this? Allows a little slack for the lines in between. */
export const follows = (seen: number[], want: number[], within = 40) => seen.length >= want.length && want.every((w, i) => near(seen[i], w, within))
