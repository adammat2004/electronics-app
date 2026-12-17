// A small interpreter for the beginner subset of Arduino C++.
//
// Supported: global and local integer variables, setup() and loop(),
// if / else if / else, comparisons and && || !, + - * / %,
// x = …, x += …, x++ and x--, and the calls pinMode, digitalWrite,
// digitalRead, delay and millis. Comments are ignored.

export type PinModeValue = 'OUTPUT' | 'INPUT' | 'INPUT_PULLUP'

export interface SketchError {
  line: number
  message: string
}

// ---------- Tokens ----------

type TokKind = 'num' | 'id' | 'op' | 'eof'
interface Tok {
  kind: TokKind
  text: string
  line: number
}

const OPS = ['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '<', '>', '=', '!', '+', '-', '*', '/', '%', '(', ')', '{', '}', ';', ',', '.']

class ParseError extends Error {
  line: number
  constructor(line: number, message: string) {
    super(message)
    this.line = line
  }
}

function tokenize(src: string): Tok[] {
  const toks: Tok[] = []
  let i = 0
  let line = 1
  while (i < src.length) {
    const c = src[i]
    if (c === '\n') {
      line++
      i++
    } else if (/\s/.test(c)) {
      i++
    } else if (src.startsWith('//', i)) {
      while (i < src.length && src[i] !== '\n') i++
    } else if (src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2)
      const stop = end === -1 ? src.length : end + 2
      for (let j = i; j < stop; j++) if (src[j] === '\n') line++
      i = stop
    } else if (/[0-9]/.test(c)) {
      let j = i
      while (j < src.length && /[0-9]/.test(src[j])) j++
      if (/[A-Za-z_]/.test(src[j] ?? '')) {
        // allow suffixes like 1000UL / 1000L
        while (j < src.length && /[ULul]/.test(src[j])) j++
      }
      toks.push({ kind: 'num', text: src.slice(i, j).replace(/[ULul]+$/, ''), line })
      i = j
    } else if (/[A-Za-z_]/.test(c)) {
      let j = i
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++
      toks.push({ kind: 'id', text: src.slice(i, j), line })
      i = j
    } else {
      const op = OPS.find((o) => src.startsWith(o, i))
      if (!op) throw new ParseError(line, `Unexpected character "${c}".`)
      toks.push({ kind: 'op', text: op, line })
      i += op.length
    }
  }
  toks.push({ kind: 'eof', text: '', line })
  return toks
}

// ---------- Syntax tree ----------

export type Expr =
  | { k: 'num'; v: number }
  | { k: 'var'; name: string; line: number }
  | { k: 'call'; name: string; args: Expr[]; line: number }
  | { k: 'un'; op: '!' | '-'; e: Expr }
  | { k: 'bin'; op: string; a: Expr; b: Expr; line: number }

export type Stmt =
  | { k: 'decl'; name: string; init: Expr | null; line: number }
  | { k: 'assign'; name: string; op: '=' | '+=' | '-=' | '++' | '--'; e: Expr | null; line: number }
  | { k: 'call'; call: Extract<Expr, { k: 'call' }>; line: number }
  | { k: 'if'; cond: Expr; then: Stmt[]; else: Stmt[] | null; line: number }
  | { k: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { k: 'for'; init: Stmt | null; cond: Expr | null; update: Stmt | null; body: Stmt[]; line: number }

export interface Program {
  globals: Stmt[]
  setup: Stmt[]
  loop: Stmt[]
}

export type ParseResult = { ok: true; program: Program } | { ok: false; error: SketchError }

const TYPES = new Set(['int', 'byte', 'long', 'short', 'bool', 'boolean', 'unsigned', 'const', 'uint8_t', 'int16_t', 'uint16_t', 'int32_t', 'uint32_t'])
const STATEMENT_CALLS = new Set(['pinMode', 'digitalWrite', 'analogWrite', 'delay'])
const VALUE_CALLS = new Set(['digitalRead', 'millis'])
const KNOWN = new Set([...STATEMENT_CALLS, ...VALUE_CALLS])
const NOT_YET: Record<string, string> = {
analogRead: 'analogRead (it arrives in Level 3)', Serial: 'Serial (it arrives in Level 3)', float: 'decimal numbers (float)', double: 'decimal numbers (double)',
}
export const CONSTANTS: Record<string, number> = { HIGH: 1, LOW: 0, true: 1, false: 0, LED_BUILTIN: 13 }
const MODES = new Set(['OUTPUT', 'INPUT', 'INPUT_PULLUP'])

const PREC: Record<string, number> = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 }

class Parser {
  i = 0
  toks: Tok[]
  constructor(toks: Tok[]) {
    this.toks = toks
  }
  peek(o = 0) {
    return this.toks[this.i + o]
  }
  next() {
    return this.toks[this.i++]
  }
  is(text: string) {
    return this.peek().text === text && this.peek().kind !== 'num'
  }
  expect(text: string, what?: string) {
    const t = this.peek()
    if (t.text !== text) {
      if (text === ';') {
        const prev = this.toks[this.i - 1]
        throw new ParseError(prev?.line ?? t.line, 'Missing ; at the end of this line.')
      }
      throw new ParseError(t.line, `Expected ${what ?? `"${text}"`} but found ${t.kind === 'eof' ? 'the end of the code' : `"${t.text}"`}.`)
    }
    return this.next()
  }

  program(): Program {
    const prog: Program = { globals: [], setup: [], loop: [] }
    let sawSetup = false
    let sawLoop = false
    while (this.peek().kind !== 'eof') {
      const t = this.peek()
      if (t.text === 'void') {
        this.next()
        const name = this.expect(this.peek().text, 'a function name')
        if (name.kind !== 'id') throw new ParseError(name.line, 'Expected a function name after "void".')
        this.expect('(')
        if (this.is('void')) this.next()
        this.expect(')', '")" (setup and loop take no inputs)')
        const body = this.block()
        if (name.text === 'setup') {
          prog.setup = body
          sawSetup = true
        } else if (name.text === 'loop') {
          prog.loop = body
          sawLoop = true
        } else {
          throw new ParseError(name.line, `Your own functions like ${name.text}() aren't supported in the simulator yet. Put the code inside setup() or loop().`)
        }
      } else if (t.kind === 'id' && TYPES.has(t.text)) {
        prog.globals.push(this.decl())
      } else {
        throw new ParseError(t.line, `Unexpected "${t.text}" outside setup() and loop().`)
      }
    }
    if (!sawSetup) throw new ParseError(1, 'Missing "void setup() { ... }".')
    if (!sawLoop) throw new ParseError(1, 'Missing "void loop() { ... }".')
    return prog
  }

  block(): Stmt[] {
    this.expect('{', '"{"')
    const out: Stmt[] = []
    while (!this.is('}')) {
      if (this.peek().kind === 'eof') throw new ParseError(this.peek().line, 'Missing } to close a block.')
      out.push(this.stmt())
    }
    this.next()
    return out
  }

  /** A block in braces, or a single statement. */
  body(): Stmt[] {
    return this.is('{') ? this.block() : [this.stmt()]
  }

  decl(semi = true): Stmt {
    const line = this.peek().line
    while (this.peek().kind === 'id' && TYPES.has(this.peek().text)) this.next()
    const nameTok = this.next()
    if (nameTok.kind !== 'id') throw new ParseError(nameTok.line, 'Expected a variable name.')
    if (NOT_YET[nameTok.text]) throw new ParseError(nameTok.line, `The simulator doesn't support ${NOT_YET[nameTok.text]} yet.`)
    let init: Expr | null = null
    if (this.is('=')) {
      this.next()
      init = this.expr()
    }
    if (semi) this.expect(';')
    return { k: 'decl', name: nameTok.text, init, line }
  }

  stmt(): Stmt {
    const t = this.peek()
    if (t.kind === 'id' && NOT_YET[t.text]) throw new ParseError(t.line, `The simulator doesn't support ${NOT_YET[t.text]} yet.`)
    if (t.kind === 'id' && TYPES.has(t.text)) return this.decl()
    if (t.text === 'if') {
      this.next()
      this.expect('(')
      const cond = this.expr()
      this.expect(')')
      const then = this.body()
      let els: Stmt[] | null = null
      if (this.is('else')) {
        this.next()
        els = this.body()
      }
      return { k: 'if', cond, then, else: els, line: t.line }
    }
    if (t.text === 'while') {
      this.next()
      this.expect('(')
      const cond = this.expr()
      this.expect(')')
      return { k: 'while', cond, body: this.body(), line: t.line }
    }
    if (t.text === 'for') {
      this.next()
      this.expect('(')
      const init = this.is(';') ? null : this.peek().kind === 'id' && TYPES.has(this.peek().text) ? this.decl(false) : this.assign(false)
      this.expect(';')
      const cond = this.is(';') ? null : this.expr()
      this.expect(';')
      const update = this.is(')') ? null : this.assign(false)
      this.expect(')', '")" to close the for loop')
      return { k: 'for', init, cond, update, body: this.body(), line: t.line }
    }
    if (t.kind === 'id' && this.peek(1).text === '(') {
      const call = this.call()
      if (VALUE_CALLS.has(call.name)) throw new ParseError(t.line, `${call.name}() gives back a value. Store it, e.g. int x = ${call.name}(...);`)
      this.expect(';')
      return { k: 'call', call, line: t.line }
    }
    if (t.kind === 'id') return this.assign(true)
    throw new ParseError(t.line, `Unexpected "${t.text}".`)
  }

  assign(semi: boolean): Stmt {
    const t = this.next()
    if (t.kind !== 'id') throw new ParseError(t.line, `Unexpected "${t.text}".`)
    const op = this.next()
    let stmt: Stmt
    if (op.text === '++' || op.text === '--') {
      stmt = { k: 'assign', name: t.text, op: op.text, e: null, line: t.line }
    } else if (op.text === '=' || op.text === '+=' || op.text === '-=') {
      stmt = { k: 'assign', name: t.text, op: op.text, e: this.expr(), line: t.line }
    } else {
      throw new ParseError(t.line, `The simulator doesn't understand "${t.text} ${op.text}". Check spelling and capital letters.`)
    }
    if (semi) this.expect(';')
    return stmt
  }

  call(): Extract<Expr, { k: 'call' }> {
    const name = this.next()
    if (!KNOWN.has(name.text)) {
      const near = [...KNOWN].find((k) => k.toLowerCase() === name.text.toLowerCase())
      throw new ParseError(name.line, near ? `"${name.text}" should be "${near}". Capital letters matter in Arduino code.` : `The simulator doesn't know "${name.text}()" yet. Check spelling and capital letters.`)
    }
    this.expect('(')
    const args: Expr[] = []
    while (!this.is(')')) {
      args.push(this.expr())
      if (this.is(',')) this.next()
      else break
    }
    this.expect(')', '")"')
    const want = { pinMode: 2, digitalWrite: 2, analogWrite: 2, delay: 1, digitalRead: 1, millis: 0 }[name.text as 'delay']
    if (args.length !== want) throw new ParseError(name.line, `${name.text}() needs ${want} value${want === 1 ? '' : 's'} in its brackets.`)
    if (name.text === 'pinMode') {
      const m = args[1]
      if (m.k !== 'var' || !MODES.has(m.name)) throw new ParseError(name.line, 'pinMode needs OUTPUT, INPUT or INPUT_PULLUP as its second value.')
    }
    return { k: 'call', name: name.text, args, line: name.line }
  }

  expr(min = 0): Expr {
    let a = this.unary()
    for (;;) {
      const t = this.peek()
      const p = t.kind === 'op' ? PREC[t.text] : undefined
      if (p === undefined || p <= min) return a
      this.next()
      const b = this.expr(p)
      a = { k: 'bin', op: t.text, a, b, line: t.line }
    }
  }

  unary(): Expr {
    const t = this.peek()
    if (t.text === '!' || t.text === '-') {
      this.next()
      return { k: 'un', op: t.text, e: this.unary() }
    }
    if (t.text === '(') {
      this.next()
      const e = this.expr()
      this.expect(')')
      return e
    }
    if (t.kind === 'num') {
      this.next()
      return { k: 'num', v: parseInt(t.text, 10) }
    }
    if (t.kind === 'id') {
      if (this.peek(1).text === '(') {
        const c = this.call()
        if (STATEMENT_CALLS.has(c.name)) throw new ParseError(t.line, `${c.name}() doesn't give back a value.`)
        return c
      }
      if (NOT_YET[t.text]) throw new ParseError(t.line, `The simulator doesn't support ${NOT_YET[t.text]} yet.`)
      this.next()
      return { k: 'var', name: t.text, line: t.line }
    }
    throw new ParseError(t.line, t.kind === 'eof' ? 'The code ends too early.' : `Unexpected "${t.text}".`)
  }
}

/** Check every variable is declared before it is used. */
function checkNames(prog: Program) {
  const globals = new Set(Object.keys(CONSTANTS).concat([...MODES]))
  const visitE = (e: Expr, scope: Set<string>) => {
    if (e.k === 'var' && !scope.has(e.name)) throw new ParseError(e.line, `"${e.name}" hasn't been declared. Add a line like: int ${e.name} = 0;`)
    if (e.k === 'call') e.args.forEach((x) => visitE(x, scope))
    if (e.k === 'un') visitE(e.e, scope)
    if (e.k === 'bin') {
      visitE(e.a, scope)
      visitE(e.b, scope)
    }
  }
  const visit = (list: Stmt[], scope: Set<string>) => {
    for (const s of list) {
      if (s.k === 'decl') {
        if (s.init) visitE(s.init, scope)
        scope.add(s.name)
      } else if (s.k === 'assign') {
        if (!scope.has(s.name)) throw new ParseError(s.line, `"${s.name}" hasn't been declared. Add a line like: int ${s.name} = 0;`)
        if (s.e) visitE(s.e, scope)
      } else if (s.k === 'call') visitE(s.call, scope)
      else if (s.k === 'if') {
        visitE(s.cond, scope)
        visit(s.then, new Set(scope))
        if (s.else) visit(s.else, new Set(scope))
      } else if (s.k === 'while') {
        visitE(s.cond, scope)
        visit(s.body, new Set(scope))
      } else if (s.k === 'for') {
        const inner = new Set(scope)
        if (s.init) visit([s.init], inner)
        if (s.cond) visitE(s.cond, inner)
        if (s.update) visit([s.update], inner)
        visit(s.body, inner)
      }
    }
  }
  visit(prog.globals, globals)
  visit(prog.setup, new Set(globals))
  visit(prog.loop, new Set(globals))
}

export function parseSketch(source: string): ParseResult {
  try {
    const program = new Parser(tokenize(source)).program()
    checkNames(program)
    return { ok: true, program }
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, error: { line: e.line, message: e.message } }
    throw e
  }
}

// ---------- Running ----------

export interface PinState {
  mode?: PinModeValue
  high: boolean
  /** Switched on and off within one delay-free loop() pass: looks dimly lit. */
  dim?: boolean
  /** Set by analogWrite: 0–255 duty cycle. Cleared by digitalWrite. */
  pwm?: number
}

export const PWM_PINS = new Set([3, 5, 6, 9, 10, 11])

export interface RunnerCallbacks {
  onPins: (pins: Record<number, PinState>) => void
  onLine?: (line: number) => void
  onWarning?: (message: string) => void
  onError?: (error: SketchError) => void
  /**
   * The voltage the outside circuit puts on an input pin: 1 (HIGH), 0 (LOW),
   * or null when nothing drives it. A null pin with INPUT_PULLUP reads HIGH;
   * with plain INPUT it "floats" and reads at random.
   */
  readInput?: (pin: number) => 0 | 1 | null
}

type Yield = { delay: number } | { line: number }

class RuntimeError extends Error {
  line: number
  constructor(line: number, message: string) {
    super(message)
    this.line = line
  }
}

/** Runs a parsed program in real time. Call stop() to end it. */
export function runProgram(program: Program, cb: RunnerCallbacks): { stop: () => void } {
  const pins: Record<number, PinState> = {}
  const vars = new Map<string, number>()
  const warned = new Set<string>()
  const start = Date.now()
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const warn = (key: string, msg: string) => {
    if (warned.has(key)) return
    warned.add(key)
    cb.onWarning?.(msg)
  }

  const checkPin = (pin: number, line: number) => {
    if (!Number.isInteger(pin) || pin < 0 || pin > 19) throw new RuntimeError(line, `Pin ${pin} doesn't exist on an Arduino Uno. Digital pins are 0 to 13.`)
  }

  const read = (pin: number): number => {
    const mode = pins[pin]?.mode
    if (mode === 'OUTPUT') return pins[pin].high ? 1 : 0
    const v = cb.readInput?.(pin) ?? null
    if (v !== null) return v
    if (mode === 'INPUT_PULLUP') return 1
    warn(`float${pin}`, `Pin ${pin} isn't connected to anything definite, so it "floats" and reads random values. Use INPUT_PULLUP or add a resistor.`)
    return Math.random() < 0.5 ? 0 : 1
  }

  const evalE = (e: Expr): number => {
    switch (e.k) {
      case 'num':
        return e.v
      case 'var':
        if (vars.has(e.name)) return vars.get(e.name)!
        if (e.name in CONSTANTS) return CONSTANTS[e.name]
        return 0
      case 'un':
        return e.op === '!' ? (evalE(e.e) ? 0 : 1) : -evalE(e.e)
      case 'call':
        if (e.name === 'millis') return Date.now() - start
        {
          const pin = evalE(e.args[0])
          checkPin(pin, e.line)
          return read(pin)
        }
      case 'bin': {
        const a = evalE(e.a)
        if (e.op === '&&') return a && evalE(e.b) ? 1 : 0
        if (e.op === '||') return a || evalE(e.b) ? 1 : 0
        const b = evalE(e.b)
        switch (e.op) {
          case '==': return a === b ? 1 : 0
          case '!=': return a !== b ? 1 : 0
          case '<': return a < b ? 1 : 0
          case '>': return a > b ? 1 : 0
          case '<=': return a <= b ? 1 : 0
          case '>=': return a >= b ? 1 : 0
          case '+': return a + b
          case '-': return a - b
          case '*': return a * b
          case '/':
            if (b === 0) throw new RuntimeError(e.line, 'Division by zero.')
            return Math.trunc(a / b)
          case '%':
            if (b === 0) throw new RuntimeError(e.line, 'Division by zero.')
            return a % b
        }
      }
    }
    return 0
  }

  function* exec(list: Stmt[]): Generator<Yield> {
    for (const s of list) {
      yield { line: s.line }
      if (s.k === 'decl') vars.set(s.name, s.init ? evalE(s.init) : 0)
      else if (s.k === 'assign') {
        const cur = vars.get(s.name) ?? 0
        const v = s.e ? evalE(s.e) : 0
        vars.set(s.name, s.op === '=' ? v : s.op === '+=' ? cur + v : s.op === '-=' ? cur - v : s.op === '++' ? cur + 1 : cur - 1)
      } else if (s.k === 'if') {
        yield* exec(evalE(s.cond) ? s.then : (s.else ?? []))
      } else if (s.k === 'while') {
        while (evalE(s.cond)) {
          yield* exec(s.body)
          yield { line: s.line }
        }
      } else if (s.k === 'for') {
        if (s.init) yield* exec([s.init])
        while (!s.cond || evalE(s.cond)) {
          yield* exec(s.body)
          if (s.update) yield* exec([s.update])
          yield { line: s.line }
        }
      } else {
        const { name, args } = s.call
        if (name === 'delay') {
          const ms = evalE(args[0])
          if (ms < 0) throw new RuntimeError(s.line, 'delay() needs a positive number.')
          yield { delay: ms }
        } else if (name === 'pinMode') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          const mode = (args[1] as { name: PinModeValue }).name
          pins[pin] = { ...pins[pin], high: pins[pin]?.high ?? false, mode }
          cb.onPins({ ...pins })
        } else if (name === 'digitalWrite') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          const high = evalE(args[1]) !== 0
          if (pins[pin]?.mode !== 'OUTPUT') warn(`out${pin}`, `Pin ${pin} was never set with pinMode(${pin}, OUTPUT), so on a real board an LED on it would be very dim.`)
          ;(high ? passHigh : passLow).add(pin)
          pins[pin] = { ...pins[pin], high, pwm: undefined }
          cb.onPins({ ...pins })
        } else if (name === 'analogWrite') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          let value = evalE(args[1])
          if (value < 0 || value > 255) {
            warn(`range${pin}`, `analogWrite takes 0 to 255, but got ${value}. Values outside that range wrap around on a real board; the simulator clamps them.`)
            value = Math.max(0, Math.min(255, value))
          }
          if (pins[pin]?.mode !== 'OUTPUT') warn(`out${pin}`, `Pin ${pin} was never set with pinMode(${pin}, OUTPUT). analogWrite still works, but it's good practice to set it.`)
          if (!PWM_PINS.has(pin)) {
            warn(`nopwm${pin}`, `Pin ${pin} can't do PWM on an Uno (only 3, 5, 6, 9, 10 and 11 can, marked ~). analogWrite on it just switches fully on (128 and above) or off.`)
            pins[pin] = { ...pins[pin], high: value >= 128, pwm: undefined }
          } else {
            pins[pin] = { ...pins[pin], high: value > 0, pwm: value }
          }
          cb.onPins({ ...pins })
        }
      }
    }
  }

  // Drive the generator in real time. A loop() pass with no delay is paced
  // at ~10 ms so the page stays responsive (a real Uno runs it far faster).
  let gen: Generator<Yield> = exec(program.globals)
  let phase: 'globals' | 'setup' | 'loop' = 'globals'
  let passDelay = 0
  const passHigh = new Set<number>()
  const passLow = new Set<number>()

  const step = () => {
    if (stopped) return
    try {
      for (let budget = 0; budget < 5000; budget++) {
        const r = gen.next()
        if (r.done) {
          if (phase === 'globals') {
            phase = 'setup'
            gen = exec(program.setup)
            continue
          }
          const fast = phase === 'loop' && passDelay === 0
          if (phase === 'loop') {
            let changed = false
            for (const pin of Object.keys(pins).map(Number)) {
              const dim = fast && passHigh.has(pin) && passLow.has(pin)
              if (!!pins[pin].dim !== dim) {
                pins[pin] = { ...pins[pin], dim }
                changed = true
              }
              if (dim) warn(`dim${pin}`, `Pin ${pin} switches on and off with no delay in between, thousands of times a second. An LED on it just looks dim.`)
            }
            if (changed) cb.onPins({ ...pins })
          }
          passHigh.clear()
          passLow.clear()
          phase = 'loop'
          passDelay = 0
          gen = exec(program.loop)
          if (fast) {
            timer = setTimeout(step, 10)
            return
          }
          continue
        }
        const y = r.value
        if ('line' in y) {
          cb.onLine?.(y.line)
        } else {
          passDelay += y.delay
          timer = setTimeout(step, y.delay)
          return
        }
      }
      timer = setTimeout(step, 10)
    } catch (e) {
      if (e instanceof RuntimeError) {
        stopped = true
        cb.onError?.({ line: e.line, message: e.message })
      } else throw e
    }
  }
  step()

  return {
    stop: () => {
      stopped = true
      if (timer) clearTimeout(timer)
    },
  }
}
