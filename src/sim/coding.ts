import { fastClock } from './clock'
import { parsePython, runPython } from './python'
import { parseSketch, runProgram, type PinState } from './sketch'

export type Lang = 'cpp' | 'python'

/** One thing a learner's program must do. Checks run the code, so any working answer passes. */
export interface CodeTest {
  /** Start with different values, like { temp: '30' }, by rewriting the line that creates each variable. */
  vars?: Record<string, string>
  /** Text typed for each input(). */
  inputs?: string[]
  /** Skip the main program and run these lines with the learner's functions. */
  call?: string
  /** Everything the program should print. Spaces at the ends of lines don't matter. */
  out?: string
  /** Text that must appear somewhere in the output, ignoring capitals. */
  has?: string
  /** The pin to watch: 13 unless set. For Python, a GPIO number. */
  pin?: number
  /** How long the LED on `pin` stays on each time, in milliseconds. */
  flashes?: number[]
  /** Brightnesses (0–255) `pin` goes through, in order, starting from its first change. */
  levels?: number[]
  /** Brightness of `pin` at certain moments, as [milliseconds, 0–255]. */
  at?: [ms: number, level: number][]
  /** Readings on the analog pins, as { 14: 512 } for A0. */
  analog?: Record<number, number>
  /** When the button between its pin and ground is held down, as [from, to] in milliseconds. */
  held?: [from: number, to: number][]
  /** A pattern the code itself must (or with `not`, must not) contain. Comments are removed first. */
  code?: RegExp
  not?: boolean
  /** Advice shown when this check fails. */
  say: string
}

export interface RunResult {
  out: string
  error: { line: number; message: string } | null
  done: boolean
  /** Lengths of each time the watched pin was on. */
  flashes: number[]
  /** Every change of the watched pin's brightness, 0–255. */
  changes: { at: number; level: number }[]
}

export const pinLevel = (pin?: PinState) => pin?.pwm ?? (pin?.high ? 255 : 0)

export interface World {
  inputs?: string[]
  ms?: number
  pin?: number
  analog?: Record<number, number>
  held?: [from: number, to: number][]
}

/** Run a program without waiting for its delays. `ms` is how much of its own time may pass. */
export function runInstantly(lang: Lang, code: string, { inputs = [], ms = 30_000, pin = 13, analog = {}, held = [] }: World = {}): RunResult {
  const result: RunResult = { out: '', error: null, done: false, flashes: [], changes: [] }
  const parsed = lang === 'python' ? parsePython(code) : parseSketch(code)
  if (!parsed.ok) return { ...result, error: parsed.error }
  const clock = fastClock()
  const typed = [...inputs]
  let since: number | null = null
  let ranDry = false
  let steps = 0
  const onPins = (pins: Record<number, PinState>) => {
    const level = pinLevel(pins[pin])
    if (level !== (result.changes.at(-1)?.level ?? 0)) result.changes.push({ at: clock.now(), level })
    const on = level > 0
    if (on && since === null) since = clock.now()
    if (!on && since !== null) {
      result.flashes.push(clock.now() - since)
      since = null
    }
  }
  const readInput = () => (held.some(([from, to]) => clock.now() >= from && clock.now() < to) ? 0 as const : null)
  const common = { clock, onPins, readInput, onLine: () => { steps++ }, onError: (e: { line: number; message: string }) => { result.error = e; result.done = true } }
  const print = (text: string) => { if (result.out.length < 20_000) result.out += text }
  const runner = parsed.program instanceof Array
    ? runPython(parsed.program, {
        ...common, onOutput: print, onDone: () => { result.done = true },
        readLine: () => {
          if (typed.length) return typed.shift()!
          ranDry = true
          return null
        },
      })
    : runProgram(parsed.program, { ...common, onSerial: print, readAnalog: p => analog[p] ?? null })
  // A loop that never ends stops here instead of freezing the page.
  clock.run(ms, () => result.done || ranDry || steps > 60_000)
  runner.stop()
  return result
}

export const stripComments = (code: string, lang: Lang) =>
  lang === 'python' ? code.replace(/#.*/g, '') : code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '')

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Change the value a variable starts with. Null if the program has no such variable. */
export function withValue(code: string, lang: Lang, name: string, value: string) {
  const line = lang === 'python'
    ? new RegExp(`^(${escape(name)}[ \\t]*=(?!=)[ \\t]*).*$`, 'm')
    : new RegExp(`(\\b(?:int|float|bool|long|byte|double)\\s+${escape(name)}\\s*(?:\\[\\s*\\d*\\s*\\])?\\s*=(?!=)\\s*)[^;]+;`)
  if (!line.test(code)) return null
  return code.replace(line, (_all, start: string) => start + value + (lang === 'python' ? '' : ';'))
}

const MARK = '\u0001'
/** Keep the learner's functions but run `call` in place of their main program. */
function harness(code: string, lang: Lang, call: string) {
  if (lang === 'python') return `${code}\nprint("${MARK}")\n${call}\n`
  return `${code.replace(/\bvoid\s+setup\s*\(/, 'void learnerSetup(').replace(/\bvoid\s+loop\s*\(/, 'void learnerLoop(')}
void setup() { Serial.begin(9600); ${call} }
void loop() {}`
}

const tidy = (s: string) => s.replace(/[ \t]+$/gm, '').trim()

export interface Verdict {
  ok: boolean
  message: string
  /** What the failed check wanted, when it is about printed text. */
  expected?: string
  got?: string
}

function describe(t: CodeTest) {
  if (t.vars) return `With ${Object.entries(t.vars).map(([k, v]) => `${k} = ${v}`).join(' and ')}: `
  if (t.inputs) return `When you type ${t.inputs.join(', then ')}: `
  return ''
}

/** The first check that fails, or a pass. */
export function judge(lang: Lang, code: string, tests: CodeTest[]): Verdict {
  const parsed = lang === 'python' ? parsePython(code) : parseSketch(code)
  if (!parsed.ok) return { ok: false, message: `Fix line ${parsed.error.line} first. ${parsed.error.message}` }
  const clean = stripComments(code, lang)
  for (const t of tests) {
    const fail = (message = t.say): Verdict => ({ ok: false, message: describe(t) + message })
    if (t.code && t.code.test(clean) === !!t.not) return fail()
    if (t.out === undefined && t.has === undefined && !t.flashes && !t.levels && !t.at) continue
    let source = code
    for (const [name, value] of Object.entries(t.vars ?? {})) {
      const next = withValue(source, lang, name, value)
      if (next === null) return { ok: false, message: `Keep the variable called ${name}, because the check changes its value.` }
      source = next
    }
    if (t.call) source = harness(source, lang, t.call)
    const r = runInstantly(lang, source, t)
    let out = r.out
    if (t.call && lang === 'python') out = out.includes(MARK) ? out.slice(out.indexOf(MARK) + MARK.length) : ''
    if (r.error) return fail(r.error.line && r.error.line <= code.split('\n').length ? `Line ${r.error.line} stopped the program. ${r.error.message}` : t.say)
    if (t.out !== undefined && tidy(out) !== tidy(t.out)) return { ...fail(), expected: tidy(t.out), got: tidy(out).slice(0, 600) }
    if (t.has !== undefined && !out.toLowerCase().includes(t.has.toLowerCase())) return { ...fail(), got: tidy(out).slice(0, 600) }
    if (t.flashes) {
      // loop() repeats, so extra flashes at the end are fine.
      const seen = r.flashes.slice(0, t.flashes.length)
      if (seen.length < t.flashes.length || seen.some((ms, i) => Math.abs(ms - t.flashes![i]) > 25)) return fail()
    }
    if (t.levels && t.levels.some((level, i) => Math.abs((r.changes[i]?.level ?? -99) - level) > 1)) return fail()
    if (t.at?.some(([ms, level]) => Math.abs((r.changes.findLast(c => c.at <= ms)?.level ?? 0) - level) > 1)) return fail()
  }
  return { ok: true, message: '' }
}
