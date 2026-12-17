// A tiny interpreter for the subset of Arduino C++ used in the early projects.
// Supports: global int constants, pinMode, digitalWrite, delay, comments.

export type PinModeValue = 'OUTPUT' | 'INPUT' | 'INPUT_PULLUP'

export type Op =
  | { kind: 'pinMode'; pin: number; mode: PinModeValue; line: number }
  | { kind: 'digitalWrite'; pin: number; high: boolean; line: number }
  | { kind: 'delay'; ms: number; line: number }

export interface Program {
  setup: Op[]
  loop: Op[]
}

export interface SketchError {
  line: number
  message: string
}

export type ParseResult = { ok: true; program: Program } | { ok: false; error: SketchError }

const BUILTINS: Record<string, number> = { LED_BUILTIN: 13, HIGH: 1, LOW: 0 }

/** Replace comments with spaces so line numbers stay correct. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length))
}

function lineAt(src: string, index: number): number {
  return src.slice(0, index).split('\n').length
}

/** Find `void name() { ... }` and return the body and its start offset. */
function findFunction(src: string, name: string): { body: string; start: number } | null {
  const re = new RegExp(`void\\s+${name}\\s*\\(\\s*(?:void)?\\s*\\)\\s*\\{`)
  const m = re.exec(src)
  if (!m) return null
  const open = m.index + m[0].length
  let depth = 1
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') {
      depth--
      if (depth === 0) return { body: src.slice(open, i), start: open }
    }
  }
  return null
}

function resolveNumber(token: string, vars: Record<string, number>): number | null {
  const t = token.trim()
  if (/^\d+$/.test(t)) return parseInt(t, 10)
  if (t in vars) return vars[t]
  if (t in BUILTINS) return BUILTINS[t]
  return null
}

function parseStatements(
  body: string,
  offset: number,
  full: string,
  vars: Record<string, number>,
): { ok: true; ops: Op[] } | { ok: false; error: SketchError } {
  const ops: Op[] = []
  let cursor = 0
  for (const raw of body.split(';')) {
    const stmtStart = offset + cursor + (raw.length - raw.trimStart().length)
    cursor += raw.length + 1
    const stmt = raw.trim()
    if (!stmt) continue
    const line = lineAt(full, stmtStart)
    let m: RegExpExecArray | null
    if ((m = /^pinMode\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)$/.exec(stmt))) {
      const pin = resolveNumber(m[1], vars)
      if (pin === null) return { ok: false, error: { line, message: `Unknown pin "${m[1]}".` } }
      if (!['OUTPUT', 'INPUT', 'INPUT_PULLUP'].includes(m[2]))
        return { ok: false, error: { line, message: `pinMode needs OUTPUT, INPUT or INPUT_PULLUP, not "${m[2]}".` } }
      ops.push({ kind: 'pinMode', pin, mode: m[2] as PinModeValue, line })
    } else if ((m = /^digitalWrite\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)$/.exec(stmt))) {
      const pin = resolveNumber(m[1], vars)
      if (pin === null) return { ok: false, error: { line, message: `Unknown pin "${m[1]}".` } }
      const level = resolveNumber(m[2], vars)
      if (level === null || (level !== 0 && level !== 1))
        return { ok: false, error: { line, message: `digitalWrite needs HIGH or LOW, not "${m[2]}".` } }
      ops.push({ kind: 'digitalWrite', pin, high: level === 1, line })
    } else if ((m = /^delay\s*\(\s*(\w+)\s*\)$/.exec(stmt))) {
      const ms = resolveNumber(m[1], vars)
      if (ms === null) return { ok: false, error: { line, message: `delay needs a number of milliseconds, not "${m[1]}".` } }
      ops.push({ kind: 'delay', ms, line })
    } else {
      const firstLine = stmt.split('\n')[0]
      return {
        ok: false,
        error: { line, message: `The simulator doesn't understand "${firstLine}" yet. Check spelling and capital letters.` },
      }
    }
  }
  return { ok: true, ops }
}

export function parseSketch(source: string): ParseResult {
  const src = stripComments(source)
  const vars: Record<string, number> = {}

  const setup = findFunction(src, 'setup')
  const loop = findFunction(src, 'loop')
  if (!setup) return { ok: false, error: { line: 1, message: 'Missing "void setup() { ... }".' } }
  if (!loop) return { ok: false, error: { line: 1, message: 'Missing "void loop() { ... }".' } }

  // Globals: everything outside the two functions, e.g. `const int ledPin = 13;`
  const globalRe = /(?:const\s+)?(?:int|byte|long|unsigned\s+long)\s+(\w+)\s*=\s*(\w+)\s*;/g
  let g: RegExpExecArray | null
  while ((g = globalRe.exec(src))) {
    const insideFn =
      (g.index >= setup.start && g.index < setup.start + setup.body.length) ||
      (g.index >= loop.start && g.index < loop.start + loop.body.length)
    if (insideFn) continue
    const value = resolveNumber(g[2], vars)
    if (value === null) return { ok: false, error: { line: lineAt(src, g.index), message: `Unknown value "${g[2]}".` } }
    vars[g[1]] = value
  }

  const s = parseStatements(setup.body, setup.start, src, vars)
  if (!s.ok) return s
  const l = parseStatements(loop.body, loop.start, src, vars)
  if (!l.ok) return l
  return { ok: true, program: { setup: s.ops, loop: l.ops } }
}

export interface PinState {
  mode?: PinModeValue
  high: boolean
}

export interface RunnerCallbacks {
  onPins: (pins: Record<number, PinState>) => void
  onLine?: (line: number) => void
  onWarning?: (message: string) => void
}

/** Runs a parsed program in real time with setTimeout. Call stop() to end. */
export function runProgram(program: Program, cb: RunnerCallbacks): { stop: () => void } {
  const pins: Record<number, PinState> = {}
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const warned = new Set<number>()

  const loopDelay = program.loop.reduce((t, op) => t + (op.kind === 'delay' ? op.ms : 0), 0)
  if (loopDelay === 0 && program.loop.length > 0) {
    cb.onWarning?.('loop() has no delay, so it runs thousands of times a second. An LED switched on and off this fast looks dimly lit.')
  }

  const apply = (op: Op) => {
    if (op.kind === 'pinMode') {
      pins[op.pin] = { ...(pins[op.pin] ?? { high: false }), mode: op.mode }
    } else if (op.kind === 'digitalWrite') {
      const current = pins[op.pin] ?? { high: false }
      if (current.mode !== 'OUTPUT' && !warned.has(op.pin)) {
        warned.add(op.pin)
        cb.onWarning?.(`Pin ${op.pin} was never set with pinMode(${op.pin}, OUTPUT), so on a real board the LED would be very dim.`)
      }
      pins[op.pin] = { ...current, high: op.high }
    }
    cb.onPins({ ...pins })
  }

  // Run a list of ops; delays pause, other ops run instantly.
  const runList = (ops: Op[], i: number, done: () => void) => {
    if (stopped) return
    // Without delays, yield every pass so the page stays responsive.
    if (i >= ops.length) {
      timer = setTimeout(done, loopDelay === 0 ? 16 : 0)
      return
    }
    const op = ops[i]
    cb.onLine?.(op.line)
    if (op.kind === 'delay') {
      timer = setTimeout(() => runList(ops, i + 1, done), op.ms)
    } else {
      apply(op)
      runList(ops, i + 1, done)
    }
  }

  const loopForever = () => runList(program.loop, 0, loopForever)
  runList(program.setup, 0, loopForever)

  return {
    stop: () => {
      stopped = true
      if (timer) clearTimeout(timer)
    },
  }
}
