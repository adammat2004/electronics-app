// A small interpreter for the beginner subset of Arduino C++.
//
// Supported: global and local int and float variables, setup() and loop(),
// if / else if / else, ? :, switch, static and enum, while, do and for, break and continue, comparisons and && || !, + - * / %,
// x = …, x += … (and -=, *=, /=), x++ and x--, and the calls pinMode,
// digitalWrite, digitalRead, analogWrite, analogRead, delay, millis, map,
// constrain, abs, min, max, random, tone, pulseIn, Serial.begin / print / println,
// String variables joined with +, and the libraries Servo, Stepper,
// LiquidCrystal_I2C (a 16x2 LCD), Adafruit_SSD1306 (an OLED) and Adafruit_BME280.
// An ESP32 board adds WiFi, WebServer and analogReadMilliVolts.
// Comments are ignored.
import { PixelBuffer, type OledView } from './oled'
import type { WebResponse } from './python'

import { REAL_TIME, type Clock } from './clock'

export type PinModeValue = 'OUTPUT' | 'INPUT' | 'INPUT_PULLUP'

export interface SketchError {
  line: number
  message: string
}

// ---------- Tokens ----------

type TokKind = 'num' | 'id' | 'op' | 'str' | 'eof'
interface Tok {
  kind: TokKind
  text: string
  line: number
}

const OPS = ['<<=', '>>=', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '<', '>', '=', '!', '+', '-', '*', '/', '%', '&', '|', '^', '~', '(', ')', '{', '}', '[', ']', ';', ':', ',', '.', '?']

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
    } else if (c === '0' && /[xX]/.test(src[i + 1] ?? '') && /[0-9a-fA-F]/.test(src[i + 2] ?? '')) {
      let j = i + 2
      while (j < src.length && /[0-9a-fA-F]/.test(src[j])) j++
      toks.push({ kind: 'num', text: String(parseInt(src.slice(i + 2, j), 16)), line })
      i = j
    } else if (c === '0' && /[bB]/.test(src[i + 1] ?? '') && /[01]/.test(src[i + 2] ?? '')) {
      let j = i + 2
      while (j < src.length && /[01]/.test(src[j])) j++
      toks.push({ kind: 'num', text: String(parseInt(src.slice(i + 2, j), 2)), line })
      i = j
    } else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      let j = i
      while (j < src.length && /[0-9]/.test(src[j])) j++
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] ?? '')) {
        j++
        while (j < src.length && /[0-9]/.test(src[j])) j++
      } else if (src[j] === '.' && !/[A-Za-z_]/.test(src[j + 1] ?? '')) j++ // "5." is a float too
      const text = src.slice(i, j)
      if (/[A-Za-z_]/.test(src[j] ?? '')) {
        // allow suffixes like 1000UL / 1000L / 2.5f
        while (j < src.length && /[ULulFf]/.test(src[j])) j++
      }
      toks.push({ kind: 'num', text: /[fF]$/.test(src.slice(i, j)) && !text.includes('.') ? `${text}.0` : text, line })
      i = j
    } else if (c === '"') {
      let j = i + 1
      let text = ''
      while (j < src.length && src[j] !== '"' && src[j] !== '\n') {
        if (src[j] === '\\' && j + 1 < src.length) {
          const e = src[j + 1]
          text += e === 'n' ? '\n' : e === 't' ? '\t' : e
          j += 2
        } else text += src[j++]
      }
      if (src[j] !== '"') throw new ParseError(line, 'This text is missing its closing " mark.')
      toks.push({ kind: 'str', text, line })
      i = j + 1
    } else if (c === "'" && /^'(\\.|[^\\'\n])'/.test(src.slice(i, i + 4))) {
      // One character, like '%'. It prints the same as text.
      const esc = src[i + 1] === '\\'
      const ch = esc ? src[i + 2] : src[i + 1]
      toks.push({ kind: 'str', text: esc && ch === 'n' ? '\n' : esc && ch === 't' ? '\t' : ch, line })
      i += esc ? 4 : 3
    } else if (/[A-Za-z_]/.test(c)) {
      let j = i
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++
      const word = src.slice(i, j)
      // Arduino's B10110 binary constants
      if (/^B[01]{1,8}$/.test(word)) toks.push({ kind: 'num', text: String(parseInt(word.slice(1), 2)), line })
      else toks.push({ kind: 'id', text: word, line })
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
  | { k: 'num'; v: number; f: boolean }
  | { k: 'str'; v: string; line: number }
  | { k: 'var'; name: string; line: number }
  | { k: 'idx'; name: string; index: Expr; line: number }
  | { k: 'call'; name: string; args: Expr[]; line: number; obj?: string; user?: boolean }
  | { k: 'un'; op: '!' | '-' | '~'; e: Expr }
  | { k: 'bin'; op: string; a: Expr; b: Expr; line: number }
  /** test ? a : b */
  | { k: 'cond'; test: Expr; a: Expr; b: Expr }
  | { k: 'cast'; float: boolean; e: Expr }
  /** sizeof(list), counted in items, so sizeof(a) / sizeof(a[0]) works. */
  | { k: 'size'; name: string; line: number }
  /** x++, ++x, x-- or --x used as a value. */
  | { k: 'step'; of: Extract<Expr, { k: 'var' | 'idx' }>; by: 1 | -1; before: boolean }

type AssignOp = '=' | '+=' | '-=' | '*=' | '/=' | '%=' | '&=' | '|=' | '^=' | '<<=' | '>>=' | '++' | '--'
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='])

export type Stmt =
  | { k: 'decl'; name: string; init: Expr | null; float: boolean; line: number; size?: Expr | null; items?: Expr[]; text?: boolean; keep?: boolean }
  | { k: 'assign'; name: string; op: AssignOp; e: Expr | null; line: number; index?: Expr }
  | { k: 'call'; call: Extract<Expr, { k: 'call' }>; line: number }
  | { k: 'if'; cond: Expr; then: Stmt[]; else: Stmt[] | null; line: number }
  | { k: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { k: 'for'; init: Stmt | null; cond: Expr | null; update: Stmt | null; body: Stmt[]; line: number }
  | { k: 'do'; cond: Expr; body: Stmt[]; line: number }
  | { k: 'switch'; e: Expr; cases: { test: Expr | null; body: Stmt[] }[]; line: number }
  | { k: 'break' | 'continue'; line: number }
  | { k: 'nop'; line: number }
  | { k: 'return'; e: Expr | null; line: number }

/** A function the learner writes, like void blinkTwice() { … } or int doubled(int x) { … }. */
export interface UserFn {
  name: string
  params: { name: string; float: boolean }[]
  returns: 'void' | 'int' | 'float'
  body: Stmt[]
  line: number
}

/** Library classes the simulator knows. */
export type ClassName = 'Servo' | 'Stepper' | 'LiquidCrystal_I2C' | 'Adafruit_SSD1306' | 'Adafruit_BME280' | 'WebServer'
interface Method {
  args: [number, number]
  /** 'either' methods can be used as a statement or for their value. */
  returns: 'none' | 'value' | 'either'
  /** Which values may be text (0 is the first). */
  text?: number[]
  /** Gives a decimal number. */
  float?: boolean
}
const CLASSES: Record<ClassName, { what: string; ctor: [number, number]; example: string; methods: Record<string, Method> }> = {
  Servo: {
    what: 'Servos',
    ctor: [0, 0],
    example: 'Servo myServo;',
    methods: {
      attach: { args: [1, 3], returns: 'none' },
      write: { args: [1, 1], returns: 'none' },
      writeMicroseconds: { args: [1, 1], returns: 'none' },
      detach: { args: [0, 0], returns: 'none' },
      read: { args: [0, 0], returns: 'value' },
      attached: { args: [0, 0], returns: 'value' },
    },
  },
  Stepper: {
    what: 'Stepper motors',
    ctor: [3, 5],
    example: 'Stepper motor(2048, 8, 10, 9, 11);',
    methods: {
      setSpeed: { args: [1, 1], returns: 'none' },
      step: { args: [1, 1], returns: 'none' },
    },
  },
  Adafruit_SSD1306: {
    what: 'OLED screens',
    ctor: [2, 4],
    example: 'Adafruit_SSD1306 display(128, 64, &Wire, -1);',
    methods: {
      begin: { args: [1, 2], returns: 'either' },
      clearDisplay: { args: [0, 0], returns: 'none' },
      display: { args: [0, 0], returns: 'none' },
      setTextSize: { args: [1, 1], returns: 'none' },
      setTextColor: { args: [1, 2], returns: 'none' },
      setCursor: { args: [2, 2], returns: 'none' },
      print: { args: [1, 2], returns: 'none', text: [0] },
      println: { args: [0, 2], returns: 'none', text: [0] },
      drawPixel: { args: [3, 3], returns: 'none' },
      drawLine: { args: [5, 5], returns: 'none' },
      drawRect: { args: [5, 5], returns: 'none' },
      fillRect: { args: [5, 5], returns: 'none' },
      drawCircle: { args: [4, 4], returns: 'none' },
      fillCircle: { args: [4, 4], returns: 'none' },
    },
  },
  WebServer: {
    what: 'Web servers',
    ctor: [0, 1],
    example: 'WebServer server(80);',
    methods: {
      on: { args: [2, 2], returns: 'none', text: [0] },
      begin: { args: [0, 0], returns: 'none' },
      handleClient: { args: [0, 0], returns: 'none' },
      send: { args: [1, 3], returns: 'none', text: [1, 2] },
    },
  },
  LiquidCrystal_I2C: {
    what: 'LCD screens',
    ctor: [3, 3],
    example: 'LiquidCrystal_I2C lcd(0x27, 16, 2);',
    methods: {
      init: { args: [0, 0], returns: 'none' },
      begin: { args: [0, 2], returns: 'none' },
      backlight: { args: [0, 0], returns: 'none' },
      noBacklight: { args: [0, 0], returns: 'none' },
      clear: { args: [0, 0], returns: 'none' },
      home: { args: [0, 0], returns: 'none' },
      setCursor: { args: [2, 2], returns: 'none' },
      print: { args: [1, 2], returns: 'none', text: [0] },
    },
  },
  Adafruit_BME280: {
    what: 'BME280 sensors',
    ctor: [0, 0],
    example: 'Adafruit_BME280 bme;',
    methods: {
      begin: { args: [0, 1], returns: 'either' },
      readTemperature: { args: [0, 0], returns: 'value', float: true },
      readHumidity: { args: [0, 0], returns: 'value', float: true },
      readPressure: { args: [0, 0], returns: 'value', float: true },
    },
  },
}
const isClass = (s: string): s is ClassName => Object.hasOwn(CLASSES, s)

export interface ObjectDecl {
  name: string
  cls: ClassName
  args: Expr[]
  line: number
}

export interface Program {
  /** Library objects declared at the top, like "Servo myServo;". */
  objects: ObjectDecl[]
  /** The sketch's own functions, besides setup and loop. */
  functions: Record<string, UserFn>
  globals: Stmt[]
  setup: Stmt[]
  loop: Stmt[]
  /** Names of String variables. */
  strings: Set<string>
}

export type ParseResult = { ok: true; program: Program } | { ok: false; error: SketchError }

const TYPES = new Set(['volatile', 'int', 'byte', 'long', 'short', 'bool', 'boolean', 'unsigned', 'const', 'uint8_t', 'int16_t', 'uint16_t', 'int32_t', 'uint32_t', 'float', 'double', 'static', 'constexpr'])
const STATEMENT_CALLS = new Set(['shiftOut', 'pinMode', 'digitalWrite', 'analogWrite', 'delay', 'delayMicroseconds', 'WiFi.mode', 'Serial.begin', 'Serial.print', 'Serial.println', 'Wire.begin', 'tone', 'noTone', 'attachInterrupt', 'detachInterrupt', 'interrupts', 'noInterrupts'])
const VALUE_CALLS = new Set(['round', 'sq', 'sqrt', 'pow', 'String', 'pulseIn', 'analogReadMilliVolts', 'WiFi.status', 'WiFi.localIP', 'bitRead', 'digitalRead', 'millis', 'micros', 'analogRead', 'map', 'constrain', 'abs', 'min', 'max', 'random', 'digitalPinToInterrupt'])
/** Calls that give a value you may ignore. */
const EITHER_CALLS = new Set(['WiFi.begin'])
/** Calls that give text rather than a number. */
const TEXT_CALLS = new Set(['String', 'WiFi.localIP'])
const KNOWN = new Set([...STATEMENT_CALLS, ...VALUE_CALLS, ...EITHER_CALLS])
/** How many values each call takes: [fewest, most]. */
const ARGS: Record<string, [number, number]> = {
  pinMode: [2, 2], digitalWrite: [2, 2], analogWrite: [2, 2], delay: [1, 1], digitalRead: [1, 1], millis: [0, 0], analogRead: [1, 1],
  map: [5, 5], constrain: [3, 3], abs: [1, 1], min: [2, 2], max: [2, 2], random: [1, 2], 'Serial.begin': [1, 1], 'Serial.print': [1, 2], 'Serial.println': [0, 2],
  'Wire.begin': [0, 1], tone: [2, 3], noTone: [1, 1], micros: [0, 0], shiftOut: [4, 4], bitRead: [2, 2], round: [1, 1], sq: [1, 1], sqrt: [1, 1], pow: [2, 2],
  delayMicroseconds: [1, 1], pulseIn: [2, 3], String: [1, 2], analogReadMilliVolts: [1, 1],
  'WiFi.begin': [1, 2], 'WiFi.status': [0, 0], 'WiFi.localIP': [0, 0], 'WiFi.mode': [1, 1],
  attachInterrupt: [3, 3], detachInterrupt: [1, 1], interrupts: [0, 0], noInterrupts: [0, 0], digitalPinToInterrupt: [1, 1],
}
const NOT_YET: Record<string, string> = { char: 'char variables (use String for text)' }
const EDGES = new Set(['RISING', 'FALLING', 'CHANGE', 'LOW'])
export const CONSTANTS: Record<string, number> = { BIN: 2, OCT: 8, DEC: 10, HEX: 16, SSD1306_SWITCHCAPVCC: 2, SSD1306_BLACK: 0, SSD1306_WHITE: 1, SSD1306_INVERSE: 2, WL_CONNECTED: 3, WIFI_STA: 1, MSBFIRST: 1, LSBFIRST: 0, RISING: 3, FALLING: 2, CHANGE: 1, HIGH: 1, LOW: 0, true: 1, false: 0, LED_BUILTIN: 13, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19 }
const MODES = new Set(['OUTPUT', 'INPUT', 'INPUT_PULLUP'])

const PREC: Record<string, number> = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 }

type CallExpr = Extract<Expr, { k: 'call' }>
const methodOf = (c: CallExpr): Method | undefined => {
  if (!c.obj) return undefined
  const [cls, m] = c.name.split('.')
  return CLASSES[cls as ClassName].methods[m]
}
let userReturns: Record<string, UserFn['returns']> = {}
const returnsOf = (c: CallExpr): Method['returns'] => (c.user ? (userReturns[c.name] === 'void' ? 'none' : 'either') : (methodOf(c)?.returns ?? (EITHER_CALLS.has(c.name) ? 'either' : VALUE_CALLS.has(c.name) ? 'value' : 'none')))
const shownName = (c: CallExpr) => (c.obj ? `${c.obj}.${c.name.split('.')[1]}` : c.name)

class Parser {
  i = 0
  strings = new Set<string>()
  objects = new Map<string, ClassName>()
  /** The sketch's own functions and how many inputs each takes, found before parsing. */
  fns = new Map<string, { params: number; returns: UserFn['returns'] }>()
  toks: Tok[]
  constructor(toks: Tok[]) {
    this.toks = toks
    // enum State { GO, STOP }; makes State another name for int.
    const enums = new Set(toks.filter((t, i) => t.kind === 'id' && toks[i - 1]?.text === 'enum').map((t) => t.text))
    toks.forEach((t, i) => { if (t.kind === 'id' && enums.has(t.text) && toks[i - 1]?.text !== 'enum') t.text = 'int' })
    let depth = 0
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]
      if (t.text === '{') depth++
      if (t.text === '}') depth--
      if (depth !== 0 || t.kind !== 'id' || !(t.text === 'void' || TYPES.has(t.text))) continue
      let j = i
      let float = false
      while (toks[j].kind === 'id' && (toks[j].text === 'void' || TYPES.has(toks[j].text))) {
        if (toks[j].text === 'float' || toks[j].text === 'double') float = true
        j++
      }
      const name = toks[j]
      if (name?.kind !== 'id' || toks[j + 1]?.text !== '(' || name.text === 'setup' || name.text === 'loop') continue
      let k = j + 2
      let params = 0
      if (toks[k].text !== ')' && !(toks[k].text === 'void' && toks[k + 1].text === ')')) {
        params = 1
        for (; k < toks.length && toks[k].text !== ')'; k++) if (toks[k].text === ',') params++
      }
      this.fns.set(name.text, { params, returns: t.text === 'void' ? 'void' : float ? 'float' : 'int' })
      i = j
    }
    userReturns = Object.fromEntries([...this.fns].map(([k, v]) => [k, v.returns]))
  }
  peek(o = 0) {
    return this.toks[this.i + o]
  }
  next() {
    return this.toks[this.i++]
  }
  is(text: string) {
    // Text in quotes can look like code: the "-" in Serial.print("-") isn't a minus.
    return this.peek().text === text && this.peek().kind !== 'num' && this.peek().kind !== 'str'
  }
  expect(text: string, what?: string) {
    const t = this.peek()
    if (t.text !== text || t.kind === 'str') {
      if (text === ';') {
        const prev = this.toks[this.i - 1]
        throw new ParseError(prev?.line ?? t.line, 'Missing ; at the end of this line.')
      }
      if (text === ')' && t.text === '=') throw new ParseError(t.line, 'A single = stores a value. Use == to compare two values.')
      throw new ParseError(t.line, `Expected ${what ?? `"${text}"`} but found ${t.kind === 'eof' ? 'the end of the code' : `"${t.text}"`}.`)
    }
    return this.next()
  }

  program(): Program {
    const prog: Program = { objects: [], functions: {}, globals: [], setup: [], loop: [], strings: this.strings }
    let sawSetup = false
    let sawLoop = false
    while (this.peek().kind !== 'eof') {
      const t = this.peek()
      if (t.kind === 'id' && (t.text === 'void' || TYPES.has(t.text)) && this.isFunctionAhead()) {
        if (this.skipPrototype()) continue
        const f = this.userFn()
        if (prog.functions[f.name]) throw new ParseError(f.line, `There are two functions called ${f.name}(). Give one a different name.`)
        prog.functions[f.name] = f
      } else if (t.text === 'void') {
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
        }
      } else if (t.kind === 'id' && TYPES.has(t.text)) {
        prog.globals.push(...this.decls())
      } else if (t.text === 'enum') {
        prog.globals.push(...this.enumDecl())
      } else if (t.text === 'String') {
        prog.globals.push(this.textDecl())
      } else if (isClass(t.text)) {
        this.next()
        const cls = CLASSES[t.text]
        for (;;) {
          const n = this.next()
          if (n.kind !== 'id') throw new ParseError(n.line, `Expected a name after ${t.text}, like: ${cls.example}`)
          const args: Expr[] = []
          if (this.is('(')) {
            this.next()
            while (!this.is(')')) {
              // Displays take &Wire, the I2C bus to use. There is only one here.
              if (this.is('&') && this.peek(1).text === 'Wire') {
                this.i += 2
                args.push({ k: 'num', v: 0, f: false })
              } else args.push(this.expr())
              if (this.is(',')) this.next()
              else break
            }
            this.expect(')')
          }
          if (args.length < cls.ctor[0] || args.length > cls.ctor[1]) throw new ParseError(n.line, `Set it up like this: ${cls.example}`)
          this.objects.set(n.text, t.text)
          prog.objects.push({ name: n.text, cls: t.text, args, line: n.line })
          if (this.is(',')) this.next()
          else break
        }
        this.expect(';')
      } else if (t.text === ';') {
        this.next()
      } else {
        throw new ParseError(t.line, `Unexpected "${t.text}" outside setup() and loop().`)
      }
    }
    if (!sawSetup) throw new ParseError(1, 'Missing "void setup() { ... }".')
    if (!sawLoop) throw new ParseError(1, 'Missing "void loop() { ... }".')
    return prog
  }

  /** Step over a line like "void beep(int times);" that only announces a function. */
  skipPrototype() {
    let j = 0
    while (this.peek(j).kind !== 'eof' && this.peek(j).text !== ')') j++
    if (this.peek(j).kind === 'eof' || this.peek(j + 1).text !== ';') return false
    this.i += j + 2
    return true
  }

  /** enum State { GO, STOP }; is a run of constants counting up from 0. */
  enumDecl(): Stmt[] {
    this.next()
    if (this.peek().kind === 'id') this.next()
    this.expect('{')
    const out: Stmt[] = []
    let v = 0
    while (!this.is('}')) {
      const n = this.next()
      if (n.kind !== 'id') throw new ParseError(n.line, 'List the names in an enum with commas between them, like: enum State { GO, STOP };')
      if (this.is('=')) {
        this.next()
        const e = this.expr()
        if (e.k !== 'num') throw new ParseError(n.line, 'Give the names in an enum plain numbers.')
        v = e.v
      }
      out.push({ k: 'decl', name: n.text, init: { k: 'num', v: v++, f: false }, float: false, line: n.line })
      if (this.is(',')) this.next()
      else break
    }
    this.expect('}')
    this.expect(';')
    return out
  }

  /** Is this "type name(" — the start of a function? */
  isFunctionAhead() {
    let j = 0
    while (this.peek(j).kind === 'id' && (this.peek(j).text === 'void' || TYPES.has(this.peek(j).text))) j++
    const n = this.peek(j)
    return n.kind === 'id' && this.peek(j + 1).text === '(' && n.text !== 'setup' && n.text !== 'loop'
  }

  userFn(): UserFn {
    const line = this.peek().line
    let returns: UserFn['returns'] = 'int'
    while (this.peek().kind === 'id' && (this.peek().text === 'void' || TYPES.has(this.peek().text))) {
      const ty = this.next().text
      if (ty === 'void') returns = 'void'
      else if (ty === 'float' || ty === 'double') returns = 'float'
    }
    const name = this.next()
    if (isClass(name.text) || KNOWN.has(name.text)) throw new ParseError(name.line, `${name.text} is already a built-in name. Call your function something else.`)
    this.expect('(')
    const params: UserFn['params'] = []
    if (this.is('void') && this.peek(1).text === ')') this.next()
    while (!this.is(')')) {
      let float = false
      let sawType = false
      while (this.peek().kind === 'id' && TYPES.has(this.peek().text)) {
        sawType = true
        const ty = this.next().text
        if (ty === 'float' || ty === 'double') float = true
      }
      const p = this.next()
      if (!sawType || p.kind !== 'id') throw new ParseError(p.line, 'Each input needs a type and a name, like: void blinkTimes(int times)')
      params.push({ name: p.text, float })
      if (this.is(',')) this.next()
      else break
    }
    this.expect(')', '")" to close the inputs')
    const body = this.block()
    return { name: name.text, params, returns, body, line }
  }

  block(): Stmt[] {
    this.expect('{', '"{"')
    const out: Stmt[] = []
    while (!this.is('}')) {
      if (this.peek().kind === 'eof') throw new ParseError(this.peek().line, 'Missing } to close a block.')
      out.push(...this.stmts())
    }
    this.next()
    return out
  }

  /** One statement, or a line like "int a = 1, b = 2;" that makes several. */
  stmts(): Stmt[] {
    const t = this.peek()
    return t.kind === 'id' && TYPES.has(t.text) ? this.decls() : [this.stmt()]
  }

  /** A block in braces, or a single statement. */
  body(): Stmt[] {
    return this.is('{') ? this.block() : [this.stmt()]
  }

  /** Text the learner can add to: a String variable, String(x) or a sum that contains one. */
  isString(e: Expr): boolean {
    return (e.k === 'cond' && this.isString(e.a)) || (e.k === 'var' && this.strings.has(e.name)) || (e.k === 'call' && e.name === 'String') || (e.k === 'bin' && e.op === '+' && (this.isString(e.a) || this.isString(e.b)))
  }
  /** Any text, including plain quotes. */
  isText(e: Expr): boolean {
    return e.k === 'str' || (e.k === 'call' && TEXT_CALLS.has(e.name)) || (e.k === 'cond' && this.isText(e.a)) || this.isString(e)
  }

  /** String page = "Hello"; */
  textDecl(): Stmt {
    const line = this.next().line
    const name = this.next()
    if (name.kind !== 'id') throw new ParseError(name.line, 'Expected a name after String, like: String page = "Hello";')
    if (this.is('(')) throw new ParseError(line, 'The simulator can’t give text back from a function yet. Build the text where you use it.')
    if (this.is('[')) throw new ParseError(line, 'Lists in the simulator hold numbers, not text.')
    let init: Expr | null = null
    if (this.is('=')) {
      this.next()
      init = this.expr()
      if (!this.isText(init)) throw new ParseError(line, `${name.text} holds text. Turn the number into text with String(...).`)
    }
    this.expect(';')
    this.strings.add(name.text)
    return { k: 'decl', name: name.text, init, float: false, line, text: true }
  }

  /** int a = 1; or int a = 1, b = 2; */
  decls(): Stmt[] {
    const out = [this.decl(false)]
    const first = out[0]
    if (first.k !== 'decl' || first.text) return out // text ends its own line
    while (this.is(',')) {
      this.next()
      out.push(this.decl(false, first))
    }
    this.expect(';')
    return out
  }

  /** `like` is the first variable on the line, when this is one of several. */
  decl(semi = true, like?: Extract<Stmt, { k: 'decl' }>): Stmt {
    const line = this.peek().line
    let float = like?.float ?? false
    let keep = like?.keep
    while (this.peek().kind === 'id' && TYPES.has(this.peek().text)) {
      const ty = this.next().text
      if (ty === 'float' || ty === 'double') float = true
      if (ty === 'static') keep = true
    }
    if (this.is('String') || (this.is('char') && this.peek(1).text === '*')) {
      if (keep) throw new ParseError(line, 'The simulator can’t keep text in a static variable. Declare it at the top of the sketch instead.')
      if (this.is('char')) this.next() // const char* name = "text" works like a String here
      return this.textDecl()
    }
    const nameTok = this.next()
    if (nameTok.kind !== 'id') throw new ParseError(nameTok.line, 'Expected a variable name.')
    if (NOT_YET[nameTok.text]) throw new ParseError(nameTok.line, `The simulator doesn't support ${NOT_YET[nameTok.text]} yet.`)
    if (this.is('[')) {
      // An array: int pins[3] = {9, 10, 11}; or byte digits[] = {...};
      this.next()
      const size = this.is(']') ? null : this.expr()
      this.expect(']', '"]" to close the array size')
      let items: Expr[] = []
      if (this.is('=')) {
        this.next()
        this.expect('{', '"{" with the list of values')
        while (!this.is('}')) {
          items.push(this.expr())
          if (this.is(',')) this.next()
          else break
        }
        this.expect('}', '"}" to close the list')
      }
      if (!size && !items.length) throw new ParseError(line, `Give ${nameTok.text} a size, like ${nameTok.text}[8], or a list of values.`)
      if (items.some((x) => this.isText(x))) throw new ParseError(line, 'Arrays in the simulator hold numbers, not text.')
      if (semi) this.expect(';')
      return { k: 'decl', name: nameTok.text, init: null, float, line, size, items, keep }
    }
    let init: Expr | null = null
    if (this.is('=')) {
      this.next()
      init = this.expr()
      if (this.isText(init)) throw new ParseError(line, 'Number variables can’t hold text in quotes.')
    }
    if (semi) this.expect(';')
    return { k: 'decl', name: nameTok.text, init, float, line, keep }
  }

  stmt(): Stmt {
    const t = this.peek()
    if (t.kind === 'id' && NOT_YET[t.text]) throw new ParseError(t.line, `The simulator doesn't support ${NOT_YET[t.text]} yet.`)
    if (t.kind === 'id' && TYPES.has(t.text)) return this.decl()
    if (t.text === 'String' && this.peek(1).kind === 'id') return this.textDecl()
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
    if (t.text === 'do') {
      this.next()
      const body = this.body()
      this.expect('while', '"while" after the do block')
      this.expect('(')
      const cond = this.expr()
      this.expect(')')
      this.expect(';')
      return { k: 'do', cond, body, line: t.line }
    }
    if (t.text === 'switch') {
      this.next()
      this.expect('(')
      const e = this.expr()
      this.expect(')')
      this.expect('{')
      const cases: { test: Expr | null; body: Stmt[] }[] = []
      while (!this.is('}')) {
        const c = this.next()
        if (c.text !== 'case' && c.text !== 'default') throw new ParseError(c.line, 'Inside switch, start each option with "case 1:" or "default:".')
        const test = c.text === 'case' ? this.expr() : null
        this.expect(':', `a colon after ${c.text}`)
        const body: Stmt[] = []
        while (!this.is('case') && !this.is('default') && !this.is('}')) body.push(...this.stmts())
        cases.push({ test, body })
      }
      this.next()
      return { k: 'switch', e, cases, line: t.line }
    }
    if (t.text === 'break' || t.text === 'continue') {
      this.next()
      this.expect(';')
      return { k: t.text, line: t.line }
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
    if (t.text === ';') {
      this.next()
      return { k: 'nop', line: t.line }
    }
    if (t.text === 'return') {
      this.next()
      const e = this.is(';') ? null : this.expr()
      if (e && this.isText(e)) throw new ParseError(t.line, 'The simulator can only give numbers back from a function, not text.')
      this.expect(';')
      return { k: 'return', e, line: t.line }
    }
    if (t.text === 'void' && this.isFunctionAhead()) throw new ParseError(t.line, 'Functions go outside setup() and loop(), not inside them. Move it below the closing } of loop().')
    if (t.kind === 'id' && isClass(t.text)) throw new ParseError(t.line, `Declare it at the top of the sketch, outside setup() and loop(): ${CLASSES[t.text].example}`)
    if (t.kind === 'id' && /^bit(Set|Clear|Write)$/.test(t.text) && this.peek(1).text === '(') return this.bitChange()
    if (t.kind === 'id' && this.callAhead()) {
      const call = this.call()
      const shown = shownName(call)
      if (returnsOf(call) === 'value') throw new ParseError(t.line, `${shown}() gives back a value. Store it, e.g. int x = ${shown}(...);`)
      this.expect(';')
      return { k: 'call', call, line: t.line }
    }
    if (t.kind === 'id' || t.text === '++' || t.text === '--') return this.assign(true)
    throw new ParseError(t.line, `Unexpected "${t.text}".`)
  }

  /** bitSet(x, n), bitClear(x, n) and bitWrite(x, n, b) change x, so they are sums in disguise. */
  bitChange(): Stmt {
    const { text: name, line } = this.next()
    this.expect('(')
    const x = this.expr()
    this.expect(',')
    const n = this.expr()
    let on: Expr = { k: 'num', v: name === 'bitSet' ? 1 : 0, f: false }
    if (name === 'bitWrite') {
      this.expect(',')
      on = this.expr()
    }
    this.expect(')')
    this.expect(';')
    if (x.k !== 'var' && x.k !== 'idx') throw new ParseError(line, `The first value of ${name}() is the variable to change.`)
    const bit: Expr = { k: 'bin', op: '<<', a: { k: 'num', v: 1, f: false }, b: n, line }
    const e: Expr = { k: 'cond', test: on, a: { k: 'bin', op: '|', a: x, b: bit, line }, b: { k: 'bin', op: '&', a: x, b: { k: 'un', op: '~', e: bit }, line } }
    return { k: 'assign', name: x.name, op: '=', e, line, index: x.k === 'idx' ? x.index : undefined }
  }

  assign(semi: boolean): Stmt {
    // ++i does the same as i++ when it stands on its own.
    const before = this.is('++') || this.is('--') ? this.next() : null
    const t = this.next()
    if (t.kind !== 'id') throw new ParseError(t.line, `Unexpected "${t.text}".`)
    let index: Expr | undefined
    if (this.is('[')) {
      this.next()
      index = this.expr()
      this.expect(']', '"]"')
    }
    const op = before ?? this.next()
    let stmt: Stmt
    if (op.text === '++' || op.text === '--') {
      stmt = { k: 'assign', name: t.text, op: op.text, e: null, line: t.line, index }
    } else if (ASSIGN_OPS.has(op.text)) {
      const e = this.expr()
      const text = this.isText(e)
      if (this.strings.has(t.text)) {
        if (op.text !== '=' && op.text !== '+=') throw new ParseError(t.line, `${t.text} holds text, so you can set it with = or add to it with +=.`)
        if (op.text === '=' && !text) throw new ParseError(t.line, `${t.text} holds text. Turn the number into text with String(...).`)
      } else if (text) throw new ParseError(t.line, 'Number variables can’t hold text in quotes.')
      stmt = { k: 'assign', name: t.text, op: op.text as AssignOp, e, line: t.line, index }
    } else {
      throw new ParseError(t.line, `The simulator doesn't understand "${t.text} ${op.text}". Check spelling and capital letters.`)
    }
    if (semi) this.expect(';')
    return stmt
  }

  /** Is the next thing a call, like foo(…), Serial.print(…) or lcd.print(…)? */
  callAhead() {
    const t = this.peek()
    return this.peek(1).text === '(' || ((t.text === 'Serial' || t.text === 'Wire' || t.text === 'WiFi' || this.objects.has(t.text)) && this.peek(1).text === '.')
  }

  call(): Extract<Expr, { k: 'call' }> {
    const name = { ...this.next() }
    let obj: string | undefined
    let method: Method | undefined
    const cls = this.objects.get(name.text)
    if (cls) {
      obj = name.text
      this.expect('.')
      const m = this.next()
      const names = Object.keys(CLASSES[cls].methods)
      if (!names.includes(m.text)) {
        const near = names.find((k) => k.toLowerCase() === m.text.toLowerCase())
        const list = names.length > 2 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(' and ')
        throw new ParseError(name.line, near ? `"${obj}.${m.text}" should be "${obj}.${near}". Capital letters matter.` : `${CLASSES[cls].what} understand ${list}, not ${m.text}.`)
      }
      method = CLASSES[cls].methods[m.text]
      name.text = `${cls}.${m.text}`
    } else if (name.text === 'Wire') {
      this.expect('.')
      const m = this.next()
      if (m.text !== 'begin') throw new ParseError(name.line, `The simulator only needs Wire.begin(), not Wire.${m.text}. The LCD and sensor libraries do the rest.`)
      name.text = 'Wire.begin'
    } else if (name.text === 'WiFi') {
      this.expect('.')
      const m = this.next()
      name.text = `WiFi.${m.text}`
      if (!KNOWN.has(name.text)) throw new ParseError(name.line, `The simulator knows WiFi.begin, WiFi.status, WiFi.localIP and WiFi.mode, but not WiFi.${m.text}.`)
    } else if (name.text === 'Serial') {
      if (!this.is('.')) throw new ParseError(name.line, 'Serial needs a dot and a command, like Serial.println(...).')
      this.next()
      const m = this.next()
      name.text = `Serial.${m.text}`
      if (!KNOWN.has(name.text)) {
        const near = ['begin', 'print', 'println'].find((k) => k.toLowerCase() === m.text.toLowerCase())
        throw new ParseError(name.line, near ? `"Serial.${m.text}" should be "Serial.${near}". Capital letters matter.` : `The simulator knows Serial.begin, Serial.print and Serial.println, but not Serial.${m.text}.`)
      }
    }
    const user = this.fns.get(name.text)
    if (user) {
      this.expect('(')
      const args: Expr[] = []
      while (!this.is(')')) {
        args.push(this.expr())
        if (this.is(',')) this.next()
        else break
      }
      this.expect(')', '")"')
      if (args.length !== user.params) throw new ParseError(name.line, `${name.text}() takes ${user.params} value${user.params === 1 ? '' : 's'}, but got ${args.length}.`)
      if (args.some((a) => this.isText(a))) throw new ParseError(name.line, `${name.text}() takes numbers, not text.`)
      return { k: 'call', name: name.text, args, line: name.line, user: true }
    }
    if (!method && !KNOWN.has(name.text)) {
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
    const [lo, hi] = method ? method.args : ARGS[name.text]
    const shown = obj ? `${obj}.${name.text.split('.')[1]}` : name.text
    if (args.length < lo || args.length > hi) {
      const want = lo === hi ? `${lo}` : hi - lo === 1 ? `${lo} or ${hi}` : `${lo} to ${hi}`
      throw new ParseError(name.line, lo === 0 && hi === 0 ? `${shown}() takes nothing in its brackets.` : `${shown}() needs ${want} value${want === '1' ? '' : 's'} in its brackets.`)
    }
    if (obj) {
      args.forEach((a, i) => {
        if (this.isText(a) && !method!.text?.includes(i)) throw new ParseError(name.line, `${shown}() takes numbers, not text.`)
      })
      if (name.text === 'WebServer.on') {
        const f = args[1]
        if (args[0].k !== 'str') throw new ParseError(name.line, `The first value of ${shown} is the page’s address in quotes, like "/".`)
        if (f.k !== 'var' || !this.fns.has(f.name)) throw new ParseError(name.line, `The second value of ${shown} is the name of your function, without brackets: ${shown}("/", handleRoot);`)
        if (this.fns.get(f.name)!.params !== 0) throw new ParseError(name.line, `The server calls ${f.name}() itself, so it must have empty brackets.`)
      }
      if (name.text === 'WebServer.send' && args.length > 1 && !args.slice(1).every((a) => this.isText(a))) throw new ParseError(name.line, `The page sent by ${shown} has to be text. Turn a number into text with String(...).`)
      return { k: 'call', name: name.text, args, line: name.line, obj }
    }
    const textOk = name.text === 'Serial.print' || name.text === 'Serial.println' || name.text === 'String'
    if (name.text === 'WiFi.begin') {
      if (!args.every((a) => this.isText(a))) throw new ParseError(name.line, 'WiFi.begin needs the network name and password as text: WiFi.begin("MyNetwork", "password");')
    } else args.forEach((a, i) => {
      if (this.isText(a) && !(textOk && i === 0)) throw new ParseError(name.line, `Text in quotes can't go inside ${name.text}(). Only Serial.print and Serial.println take text.`)
    })
    if (name.text === 'attachInterrupt') {
      const f = args[1]
      if (f.k !== 'var' || !this.fns.has(f.name)) throw new ParseError(name.line, 'The second value of attachInterrupt is the name of your function, without brackets: attachInterrupt(digitalPinToInterrupt(2), onPress, FALLING);')
      if (this.fns.get(f.name)!.params !== 0) throw new ParseError(name.line, `An interrupt function can't take inputs, so ${f.name}() must have empty brackets.`)
      const m = args[2]
      if (m.k !== 'var' || !EDGES.has(m.name)) throw new ParseError(name.line, 'attachInterrupt needs RISING, FALLING, CHANGE or LOW as its last value.')
    }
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
      if (min === 0 && this.is('?')) {
        this.next()
        const yes = this.expr()
        this.expect(':', 'a colon between the two choices')
        const no = this.expr()
        if (this.isText(yes) !== this.isText(no)) throw new ParseError(t.line, 'Both choices around the : need to be the same kind, two numbers or two pieces of text.')
        return { k: 'cond', test: a, a: yes, b: no }
      }
      if (p === undefined || p <= min) return a
      this.next()
      const b = this.expr(p)
      if (this.isText(a) || this.isText(b)) {
        const strings = this.isString(a) || this.isString(b)
        if (t.text === '+' ? !strings : !(strings && (t.text === '==' || t.text === '!=') && this.isText(a) && this.isText(b)))
          throw new ParseError(t.line, t.text === '+' ? 'Text in quotes can’t be added like this. Turn one side into a String first, like String("Temp: ") + value, or print them separately.' : 'Text in quotes can’t be used in sums or comparisons. Print the text and the number separately.')
      }
      a = { k: 'bin', op: t.text, a, b, line: t.line }
    }
  }

  /** The words of a type, like "unsigned long". True for a decimal type. */
  typeWords() {
    let float = false
    while (this.peek().kind === 'id' && TYPES.has(this.peek().text)) if (/^(float|double)$/.test(this.next().text)) float = true
    return float
  }

  unary(): Expr {
    const before = this.is('++') || this.is('--') ? this.next() : null
    const e = this.single()
    const op = before ?? (this.is('++') || this.is('--') ? this.next() : null)
    if (!op) return e
    if ((e.k !== 'var' && e.k !== 'idx') || this.strings.has(e.name)) throw new ParseError(op.line, `${op.text} only works on a number variable, like count${op.text}.`)
    return { k: 'step', of: e, by: op.text === '++' ? 1 : -1, before: !!before }
  }

  private single(): Expr {
    const t = this.peek()
    if (t.kind === 'op' && (t.text === '!' || t.text === '-' || t.text === '~')) {
      this.next()
      return { k: 'un', op: t.text, e: this.unary() }
    }
    if (this.is('(')) {
      this.next()
      if (this.peek().kind === 'id' && TYPES.has(this.peek().text)) {
        const float = this.typeWords()
        this.expect(')')
        return { k: 'cast', float, e: this.unary() }
      }
      const e = this.expr()
      this.expect(')')
      return e
    }
    if (t.kind === 'id' && TYPES.has(t.text)) {
      const float = this.typeWords()
      this.expect('(')
      const e = this.expr()
      this.expect(')')
      return { k: 'cast', float, e }
    }
    if (t.kind === 'id' && t.text === 'F' && this.peek(1).text === '(' && this.peek(2).kind === 'str') {
      this.i += 4 // F("text") keeps text out of a real board's working memory
      return { k: 'str', v: this.peek(-2).text, line: t.line }
    }
    if (t.kind === 'id' && t.text === 'sizeof') {
      this.next()
      this.expect('(')
      const name = this.next()
      const item = this.is('[')
      if (item) {
        this.next()
        this.expr()
        this.expect(']')
      }
      this.expect(')')
      return item ? { k: 'num', v: 1, f: false } : { k: 'size', name: name.text, line: t.line }
    }
    if (t.kind === 'num') {
      this.next()
      const f = t.text.includes('.')
      return { k: 'num', v: f ? parseFloat(t.text) : parseInt(t.text, 10), f }
    }
    if (t.kind === 'str') {
      this.next()
      return { k: 'str', v: t.text, line: t.line }
    }
    if (t.kind === 'id') {
      if (this.callAhead()) {
        const c = this.call()
        if (returnsOf(c) === 'none') throw new ParseError(t.line, `${shownName(c)}() doesn't give back a value.`)
        return c
      }
      if (NOT_YET[t.text]) throw new ParseError(t.line, `The simulator doesn't support ${NOT_YET[t.text]} yet.`)
      this.next()
      if (this.is('[')) {
        this.next()
        const index = this.expr()
        this.expect(']', '"]"')
        return { k: 'idx', name: t.text, index, line: t.line }
      }
      return { k: 'var', name: t.text, line: t.line }
    }
    throw new ParseError(t.line, t.kind === 'eof' ? 'The code ends too early.' : `Unexpected "${t.text}".`)
  }
}

/** Check every variable is declared before it is used. */
function checkNames(prog: Program) {
  const globals = new Set(Object.keys(CONSTANTS).concat([...MODES]))
  let inFn: UserFn | null = null
  const visitE = (e: Expr, scope: Set<string>) => {
    if (e.k === 'call' && (e.name === 'attachInterrupt' || e.name === 'WebServer.on')) {
      visitE(e.args[0], scope)
      return
    }
    if (e.k === 'var' && !scope.has(e.name)) throw new ParseError(e.line, `"${e.name}" hasn't been declared. Add a line like: int ${e.name} = 0;`)
    if (e.k === 'idx') {
      if (!scope.has(e.name)) throw new ParseError(e.line, `"${e.name}" hasn't been declared. Add a line like: int ${e.name}[4] = {0, 0, 0, 0};`)
      visitE(e.index, scope)
    }
    if (e.k === 'call') e.args.forEach((x) => visitE(x, scope))
    if (e.k === 'size' && !scope.has(e.name)) throw new ParseError(e.line, `"${e.name}" hasn't been declared.`)
    if (e.k === 'un' || e.k === 'cast') visitE(e.e, scope)
    if (e.k === 'step') visitE(e.of, scope)
    if (e.k === 'cond') [e.test, e.a, e.b].forEach((x) => visitE(x, scope))
    if (e.k === 'bin') {
      visitE(e.a, scope)
      visitE(e.b, scope)
    }
  }
  let loops = 0
  let switches = 0
  const visit = (list: Stmt[], scope: Set<string>) => {
    for (const s of list) {
      if (s.k === 'break' && !loops && !switches) throw new ParseError(s.line, '"break" only works inside a loop or a switch.')
      if (s.k === 'continue' && !loops) throw new ParseError(s.line, '"continue" only works inside a loop.')
      if (s.k === 'decl') {
        if (s.init) visitE(s.init, scope)
        if (s.size) visitE(s.size, scope)
        s.items?.forEach((x) => visitE(x, scope))
        scope.add(s.name)
      } else if (s.k === 'assign') {
        if (!scope.has(s.name)) throw new ParseError(s.line, `"${s.name}" hasn't been declared. Add a line like: int ${s.name} = 0;`)
        if (s.index) visitE(s.index, scope)
        if (s.e) visitE(s.e, scope)
      } else if (s.k === 'call') visitE(s.call, scope)
      else if (s.k === 'return') {
        if (s.e) {
          if (inFn?.returns === 'void') throw new ParseError(s.line, `${inFn.name}() is void, so it can't give back a value. Change void to int, or use plain return;`)
          if (!inFn) throw new ParseError(s.line, 'setup() and loop() can’t give back a value. Use plain return; to end early.')
          visitE(s.e, scope)
        }
      } else if (s.k === 'if') {
        visitE(s.cond, scope)
        visit(s.then, new Set(scope))
        if (s.else) visit(s.else, new Set(scope))
      } else if (s.k === 'while' || s.k === 'do') {
        visitE(s.cond, scope)
        loops++
        visit(s.body, new Set(scope))
        loops--
      } else if (s.k === 'switch') {
        visitE(s.e, scope)
        const inner = new Set(scope)
        switches++
        for (const c of s.cases) {
          if (c.test) visitE(c.test, scope)
          visit(c.body, inner)
        }
        switches--
      } else if (s.k === 'for') {
        const inner = new Set(scope)
        if (s.init) visit([s.init], inner)
        if (s.cond) visitE(s.cond, inner)
        if (s.update) visit([s.update], inner)
        loops++
        visit(s.body, inner)
        loops--
      }
    }
  }
  visit(prog.globals, globals)
  prog.objects.forEach((o) => o.args.forEach((a) => visitE(a, globals)))
  visit(prog.setup, new Set(globals))
  visit(prog.loop, new Set(globals))
  for (const f of Object.values(prog.functions)) {
    inFn = f
    visit(f.body, new Set([...globals, ...f.params.map((p) => p.name)]))
  }
  inFn = null
}

const LIBRARIES = ['Arduino.h', 'Servo.h', 'Wire.h', 'SPI.h', 'LiquidCrystal_I2C.h', 'Adafruit_Sensor.h', 'Adafruit_BME280.h', 'Stepper.h', 'Adafruit_GFX.h', 'Adafruit_SSD1306.h', 'WiFi.h', 'WebServer.h']

/** Handle #include (ignored: the simulator has its libraries built in) and simple #define constants. Keeps line numbers. */
function preprocess(source: string) {
  return source
    .split('\n')
    .map((line, i) => {
      const t = line.trim()
      if (!t.startsWith('#')) return line
      const inc = /^#include\s*[<"]([^>"]+)[>"]/.exec(t)
      if (inc) {
        if (!LIBRARIES.includes(inc[1])) throw new ParseError(i + 1, `The simulator doesn't have the ${inc[1]} library. It has Servo.h, Stepper.h, Wire.h, LiquidCrystal_I2C.h, Adafruit_SSD1306.h, Adafruit_BME280.h, WiFi.h and WebServer.h built in.`)
        return ''
      }
      const def = /^#define\s+([A-Za-z_]\w*)\s+(.+?)\s*(\/\/.*)?$/.exec(t)
      if (def) return `const ${def[2].startsWith('"') ? 'String' : /\d\.\d/.test(def[2]) ? 'float' : 'int'} ${def[1]} = ${def[2]};`
      throw new ParseError(i + 1, 'The simulator only understands #include and #define lines.')
    })
    .join('\n')
}

export function parseSketch(source: string): ParseResult {
  try {
    const program = new Parser(tokenize(preprocess(source))).program()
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
  /** Angle (0–180) of a servo attached to this pin. */
  servo?: number
  /** Frequency in Hz while tone() plays on this pin. */
  tone?: number
  /** On a shiftOut() data pin: the byte latched into a 74HC595, bit 0 = output Q0. */
  shift?: number
  /** On a stepper motor's first pin: steps turned so far. */
  steps?: number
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
  /** The reading (0–1023) the outside circuit gives an analog pin (14–19 = A0–A5), or null if nothing is connected. */
  readAnalog?: (pin: number) => number | null
  /** How long an echo pin stays at a level in µs, given the pins that were just pulsed. Null when nothing answers. */
  readPulse?: (pin: number, triggered: ReadonlySet<number>) => number | null
  /** An OLED's display() was called. */
  onOled?: (view: OledView) => void
  /** Which board's pins and features to simulate. An Uno unless set. */
  board?: 'esp32'
  /** An ESP32's web server started. */
  onServing?: (on: boolean) => void
  /** Text sent with Serial.print / println. */
  onSerial?: (text: string) => void
  /** Is a device answering at this I2C address? Without this callback, every device is there. */
  i2c?: (address: number) => boolean
  /** What a BME280 sensor measures. */
  readEnv?: () => EnvReading
  /** The text on an LCD screen changed. */
  onLcd?: (name: string, lcd: LcdView) => void
  /** Replaces real time, to run a sketch instantly. */
  clock?: Clock
  /** How many lines may run before 10 ms pass, for a loop with no delay. */
  slice?: number
}

export interface EnvReading {
  /** °C */
  temperature: number
  /** % relative humidity */
  humidity: number
  /** pascals */
  pressure: number
}

export interface LcdView {
  /** One string per row, padded to the screen width. */
  lines: string[]
  backlight: boolean
  /** False when nothing answers at the LCD's address (the screen stays blank). */
  connected: boolean
}

export const DEFAULT_ENV: EnvReading = { temperature: 21.4, humidity: 48.2, pressure: 101_325 }
const hex = (n: number) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`

type Yield = { delay: number } | { line: number }

class RuntimeError extends Error {
  line: number
  constructor(line: number, message: string) {
    super(message)
    this.line = line
  }
}

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  v: number
  constructor(v: number) {
    this.v = v
  }
}

/** Runs a parsed program in real time. Call stop() to end it. */
export interface SketchRunner {
  stop: () => void
  /** Ask the sketch's web server for a page. Null when no server is running. */
  request: (path: string) => Promise<WebResponse> | null
}

/** ESP32 pins you can use freely, and the ones that can only read. */
const ESP32_PINS = new Set([0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39])
const ESP32_INPUT_ONLY = new Set([34, 35, 36, 39])
/** How long the pretend router takes to let the board in. */
const WIFI_JOIN_MS = 1200

export function runProgram(program: Program, cb: RunnerCallbacks): SketchRunner {
  const esp32 = cb.board === 'esp32'
  const pins: Record<number, PinState> = {}
  const vars = new Map<string, number>() // globals
  let local: Map<string, number> | null = null // the running function's variables
  const getVar = (name: string) => (local?.has(name) ? local.get(name) : vars.get(name))
  const setVar = (name: string, v: number) => {
    if (local && (local.has(name) || !vars.has(name))) local.set(name, v)
    else vars.set(name, v)
  }
  const texts = new Map<string, string>() // global String variables
  let localTexts: Map<string, string> | null = null
  const isText = (e: Expr): boolean =>
    e.k === 'str' || (e.k === 'var' && program.strings.has(e.name)) || (e.k === 'call' && TEXT_CALLS.has(e.name)) || (e.k === 'cond' && isText(e.a)) || (e.k === 'bin' && e.op === '+' && (isText(e.a) || isText(e.b)))
  /** Pins that went HIGH then LOW since the last pulseIn(). */
  const triggered = new Set<number>()
  const steppers = new Map<string, { perTurn: number; pins: number[]; rpm: number; steps: number }>()
  const oleds = new Map<string, { addr: number | null; buf: PixelBuffer; text: string }>()
  // ----- ESP32 Wi-Fi -----
  let wifiFrom: number | null = null
  const time = cb.clock ?? REAL_TIME
  const online = () => wifiFrom !== null && time.now() - wifiFrom >= WIFI_JOIN_MS
  const routes = new Map<string, string>()
  let serverUp = false
  let reply: WebResponse | null = null
  const queue: { path: string; done: (r: WebResponse) => void }[] = []
  const needWifi = (line: number, what: string) => {
    if (!esp32) throw new RuntimeError(line, `An Arduino Uno has no Wi-Fi, so ${what} doesn’t work here. Use an ESP32 board.`)
  }
  const floats = new Set<string>()
  const arrays = new Map<string, number[]>() // global arrays
  let localArrays: Map<string, number[]> | null = null
  const getArr = (name: string, line: number) => {
    const a = localArrays?.get(name) ?? arrays.get(name)
    if (!a) throw new RuntimeError(line, `${name} isn't a list. Declare it with square brackets, like int ${name}[4] = {1, 2, 3, 4};`)
    return a
  }
  const slot = (name: string, index: Expr, line: number) => {
    const a = getArr(name, line)
    const i = Math.trunc(evalE(index))
    if (i < 0 || i >= a.length) throw new RuntimeError(line, `${name}[${i}] is outside the list. ${name} has ${a.length} items, numbered 0 to ${a.length - 1}.`)
    return { a, i }
  }
  /** A shiftOut() waiting for the latch pin to go HIGH. */
  let pendingShift: { data: number; clock: number; value: number } | null = null
  let serialBegun = false
  const servos = new Map(program.objects.filter((o) => o.cls === 'Servo').map((o) => [o.name, { pin: null as number | null, angle: 90 }]))
  interface Lcd { addr: number; cols: number; rows: number; ready: boolean; backlight: boolean; cx: number; cy: number; chars: string[][] }
  const lcds = new Map<string, Lcd>()
  const bmes = new Map<string, { addr: number | null }>()
  const present = (addr: number) => cb.i2c?.(addr) ?? true
  const showLcd = (name: string) => {
    const d = lcds.get(name)!
    cb.onLcd?.(name, { lines: d.chars.map((r) => r.join('')), backlight: d.backlight, connected: present(d.addr) })
  }
  const servoSet = (name: string, angle: number) => {
    const sv = servos.get(name)!
    sv.angle = Math.max(0, Math.min(180, Math.round(angle)))
    if (sv.pin === null) warn(`sv${name}`, `${name} isn't attached to a pin yet. Call ${name}.attach(9); in setup() first.`)
    else {
      pins[sv.pin] = { ...pins[sv.pin], servo: sv.angle }
      cb.onPins({ ...pins })
    }
  }
  const warned = new Set<string>()
  const start = time.now()
  let stopped = false
  let timer: number | undefined

  const warn = (key: string, msg: string) => {
    if (warned.has(key)) return
    warned.add(key)
    cb.onWarning?.(msg)
  }

  const checkPin = (pin: number, line: number, output = false) => {
    if (esp32) {
      if (!ESP32_PINS.has(pin)) throw new RuntimeError(line, `Pin ${pin} isn’t free to use on this ESP32 board. GPIO 6 to 11 run its memory, and some numbers don’t exist.`)
      if (output && ESP32_INPUT_ONLY.has(pin)) throw new RuntimeError(line, `GPIO ${pin} can only read on an ESP32. Pick another pin for an output, such as 26.`)
      return
    }
    if (!Number.isInteger(pin) || pin < 0 || pin > 19) throw new RuntimeError(line, `Pin ${pin} doesn't exist on an Arduino Uno. Digital pins are 0 to 13.`)
  }

  /** Does this expression give a decimal (float) result? */
  const isF = (e: Expr): boolean => {
    switch (e.k) {
      case 'num': return e.f
      case 'var': return floats.has(e.name)
      case 'un': return e.op === '-' && isF(e.e)
      case 'bin': return ['+', '-', '*', '/'].includes(e.op) && (isF(e.a) || isF(e.b))
      case 'idx': return floats.has(e.name)
      case 'cond': return isF(e.a) || isF(e.b)
      case 'cast': return e.float
      case 'step': return isF(e.of)
      case 'call': return (!!e.user && program.functions[e.name]?.returns === 'float') || !!methodOf(e)?.float || e.name === 'sqrt' || e.name === 'pow' || (e.name === 'sq' || e.name === 'abs' || e.name === 'min' || e.name === 'max' || e.name === 'constrain') && e.args.some(isF)
      default: return false
    }
  }

  const analogIn = (raw: number, line: number) => {
    if (esp32) {
      if (raw < 32 || raw > 39 || !ESP32_PINS.has(raw)) throw new RuntimeError(line, `While Wi-Fi is on, an ESP32 reads voltages on GPIO 32 to 39, not GPIO ${raw}.`)
      const v = cb.readAnalog?.(raw) ?? null
      if (v === null) warn(`afloat${raw}`, `GPIO ${raw} isn’t connected to anything, so its reading drifts at random.`)
      return Math.max(0, Math.min(4095, Math.round(v ?? 1100 + Math.random() * 400)))
    }
    const pin = raw >= 0 && raw <= 5 ? raw + 14 : raw
    if (pin < 14 || pin > 19) throw new RuntimeError(line, `analogRead works on the analog pins A0 to A5, not pin ${raw}.`)
    const v = cb.readAnalog?.(pin) ?? null
    if (v !== null) return Math.max(0, Math.min(1023, Math.round(v)))
    warn(`afloat${pin}`, `A${pin - 14} isn't connected to anything, so its reading drifts at random. Wire a sensor or potentiometer to it.`)
    return 280 + Math.floor(Math.random() * 120)
  }

  const fmt = (e: Expr, digits?: number) => {
    if (isText(e)) return textOf(e)
    const v = evalE(e)
    if (Number.isNaN(v)) return 'nan'
    if (isF(e)) return v.toFixed(digits ?? 2)
    return digits === 2 || digits === 8 || digits === 16 ? Math.trunc(v).toString(digits).toUpperCase() : String(Math.trunc(v))
  }

  /** The value of a text expression. */
  const textOf = (e: Expr): string => {
    if (e.k === 'str') return e.v
    if (e.k === 'var') return localTexts?.get(e.name) ?? texts.get(e.name) ?? ''
    if (e.k === 'bin') return fmt(e.a) + fmt(e.b)
    if (e.k === 'cond') return textOf(evalE(e.test) ? e.a : e.b)
    if (e.k === 'call' && e.name === 'WiFi.localIP') {
      needWifi(e.line, 'WiFi')
      return online() ? '192.168.1.42' : '0.0.0.0'
    }
    if (e.k === 'call') return fmt(e.args[0], e.args[1] ? evalE(e.args[1]) : undefined)
    return fmt(e)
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
      case 'str':
        return 0
      case 'var':
        if (local?.has(e.name)) return local.get(e.name)!
        if (vars.has(e.name)) return vars.get(e.name)!
        if (e.name in CONSTANTS) return CONSTANTS[e.name]
        return 0
      case 'un':
        return e.op === '!' ? (evalE(e.e) ? 0 : 1) : e.op === '~' ? ~Math.trunc(evalE(e.e)) : -evalE(e.e)
      case 'cond': return evalE(evalE(e.test) ? e.a : e.b)
      case 'cast': return e.float ? evalE(e.e) : Math.trunc(evalE(e.e))
      case 'size': return (localArrays?.get(e.name) ?? arrays.get(e.name))?.length ?? 1
      case 'idx': {
        const { a, i } = slot(e.name, e.index, e.line)
        return a[i]
      }
      case 'step': {
        const { of } = e
        const at = of.k === 'idx' ? slot(of.name, of.index, of.line) : null
        const was = at ? at.a[at.i] : getVar(of.name) ?? 0
        if (at) at.a[at.i] += e.by
        else setVar(of.name, was + e.by)
        return e.before ? was + e.by : was
      }
      case 'call': {
        if (e.obj) return objCall(e)
        if (e.user) return runSync(callUser(e), 'value')
        const a = e.args.map(evalE)
        switch (e.name) {
          case 'millis': return time.now() - start
          case 'micros': return (time.now() - start) * 1000
          case 'digitalPinToInterrupt': return a[0] === 2 ? 0 : a[0] === 3 ? 1 : -1
          case 'bitRead': return (Math.trunc(a[0]) >> Math.trunc(a[1])) & 1
          case 'analogRead': return analogIn(a[0], e.line)
          case 'analogReadMilliVolts':
            if (!esp32) throw new RuntimeError(e.line, 'analogReadMilliVolts() only exists on the ESP32. On an Uno use analogRead() and work out the voltage.')
            return Math.round(analogIn(a[0], e.line) * 3300 / 4095)
          case 'pulseIn': {
            checkPin(a[0], e.line)
            const us = cb.readPulse?.(a[0], triggered) ?? null
            const fired = triggered.size > 0
            triggered.clear()
            if (us === null) warn(`pulse${a[0]}`, fired ? `Nothing answered on pin ${a[0]}, so pulseIn() gave 0. Check which pins are TRIG and ECHO.` : `pulseIn() gave 0 because nothing sent a ping. Take TRIG HIGH for 10 µs, then LOW, just before you listen.`)
            return us === null || (a[2] && us > a[2]) ? 0 : Math.round(us)
          }
          case 'WiFi.begin':
            needWifi(e.line, 'WiFi')
            wifiFrom = time.now()
            return 0
          case 'WiFi.status':
            needWifi(e.line, 'WiFi')
            return online() ? 3 : 6
          case 'map':
            if (a[2] === a[1]) throw new RuntimeError(e.line, 'map() needs two different "from" numbers.')
            return Math.trunc(((a[0] - a[1]) * (a[4] - a[3])) / (a[2] - a[1]) + a[3])
          case 'constrain': return Math.min(Math.max(a[0], a[1]), a[2])
          case 'round': return Math.sign(a[0]) * Math.round(Math.abs(a[0]))
          case 'sq': return a[0] * a[0]
          case 'sqrt': return Math.sqrt(a[0])
          case 'pow': return a[0] ** a[1]
          case 'abs': return Math.abs(a[0])
          case 'min': return Math.min(a[0], a[1])
          case 'max': return Math.max(a[0], a[1])
          case 'random': {
            const [lo, hi] = a.length === 1 ? [0, a[0]] : [a[0], a[1]]
            return hi <= lo ? lo : lo + Math.floor(Math.random() * (hi - lo))
          }
          default:
            checkPin(a[0], e.line)
            return read(a[0])
        }
      }
      case 'bin': {
        if (isText(e.a) || isText(e.b)) return (textOf(e.a) === textOf(e.b)) === (e.op === '==') ? 1 : 0
        const a = evalE(e.a)
        if (e.op === '&&') return a && evalE(e.b) ? 1 : 0
        if (e.op === '||') return a || evalE(e.b) ? 1 : 0
        const b = evalE(e.b)
        const intMath = !isF(e.a) && !isF(e.b)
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
            return intMath ? Math.trunc(a / b) : a / b
          case '%':
            if (b === 0) throw new RuntimeError(e.line, 'Division by zero.')
            return a % b
          case '&': return Math.trunc(a) & Math.trunc(b)
          case '|': return Math.trunc(a) | Math.trunc(b)
          case '^': return Math.trunc(a) ^ Math.trunc(b)
          case '<<': return Math.trunc(a) << Math.trunc(b)
          case '>>': return Math.trunc(a) >> Math.trunc(b)
        }
      }
    }
    return 0
  }

  /** A call on a library object, like myServo.write(90) or lcd.print("Hi"). */
  const objCall = (c: CallExpr): number => {
    const obj = c.obj!
    const [cls, m] = c.name.split('.')
    const args = c.args
    if (cls === 'Servo') {
      const sv = servos.get(obj)!
      if (m === 'read') return sv.angle
      if (m === 'attached') return sv.pin !== null ? 1 : 0
      if (m === 'attach') {
        const pin = evalE(args[0])
        checkPin(pin, c.line)
        sv.pin = pin
        pins[pin] = { ...pins[pin], mode: 'OUTPUT', high: false, servo: sv.angle }
        cb.onPins({ ...pins })
      } else if (m === 'detach') {
        if (sv.pin !== null) {
          pins[sv.pin] = { ...pins[sv.pin], servo: undefined }
          cb.onPins({ ...pins })
        }
        sv.pin = null
      } else if (m === 'write') {
        const v = evalE(args[0])
        // Like the real library, big numbers are treated as microseconds.
        if (v >= 544) servoSet(obj, ((Math.min(2400, v) - 544) / (2400 - 544)) * 180)
        else {
          if (v < 0 || v > 180) warn(`svr${obj}`, `Servo angles go from 0 to 180, so ${obj}.write(${v}) is clamped.`)
          servoSet(obj, v)
        }
      } else if (m === 'writeMicroseconds') {
        const us = Math.max(544, Math.min(2400, evalE(args[0])))
        servoSet(obj, ((us - 544) / (2400 - 544)) * 180)
      }
      return 0
    }
    if (cls === 'LiquidCrystal_I2C') {
      const d = lcds.get(obj)!
      if (m === 'init' || m === 'begin') {
        d.ready = true
        d.chars = d.chars.map((r) => r.map(() => ' '))
        d.cx = 0
        d.cy = 0
        if (!present(d.addr)) warn(`lcd${obj}`, `Nothing answered at I2C address ${hex(d.addr)}, so the screen stays blank. Check SDA goes to A4 (or SDA), SCL to A5 (or SCL), and that VCC and GND are connected.`)
      } else if (!d.ready) {
        warn(`lcdinit${obj}`, `Call ${obj}.init(); in setup() before using the screen. Until then it ignores everything.`)
        return 0
      } else if (m === 'backlight' || m === 'noBacklight') d.backlight = m === 'backlight'
      else if (m === 'clear') {
        d.chars = d.chars.map((r) => r.map(() => ' '))
        d.cx = 0
        d.cy = 0
      } else if (m === 'home') {
        d.cx = 0
        d.cy = 0
      } else if (m === 'setCursor') {
        const col = Math.trunc(evalE(args[0]))
        const row = Math.trunc(evalE(args[1]))
        if (row < 0 || row >= d.rows || col < 0 || col >= d.cols) warn(`lcdcur${obj}`, `${obj}.setCursor(${col}, ${row}) is off the screen. Columns go 0 to ${d.cols - 1} and rows 0 to ${d.rows - 1}. Column first, then row.`)
        d.cx = col
        d.cy = Math.max(0, Math.min(d.rows - 1, row))
      } else if (m === 'print') {
        const digits = args[1] ? evalE(args[1]) : undefined
        const text = fmt(args[0], digits)
        if (text.includes('°')) warn(`lcddeg${obj}`, 'The LCD has no ° character, so it shows a strange symbol. Print (char)223 on real hardware, or just write C.')
        for (const ch of text) {
          if (d.cx >= 0 && d.cx < d.cols) d.chars[d.cy][d.cx] = ch === '°' ? 'ß' : ch
          d.cx++
        }
        if (d.cx > d.cols) warn(`lcdlong${obj}`, `Some text ran off the right edge of the ${d.cols}-character screen and can't be seen.`)
      }
      showLcd(obj)
      return 0
    }
    if (cls === 'Stepper') {
      const st = steppers.get(obj)!
      if (m === 'setSpeed') {
        st.rpm = evalE(args[0])
        if (st.rpm <= 0) throw new RuntimeError(c.line, `${obj}.setSpeed() needs a speed above 0 turns per minute.`)
      }
      return 0
    }
    if (cls === 'WebServer') {
      needWifi(c.line, 'WebServer')
      if (m === 'on') routes.set(textOf(args[0]), (args[1] as { name: string }).name)
      else if (m === 'begin') {
        serverUp = true
        if (!online()) warn('serverwifi', 'The server started before the board joined the Wi-Fi. Wait until WiFi.status() is WL_CONNECTED first.')
        cb.onServing?.(true)
      } else if (m === 'send') reply ??= { status: Math.trunc(evalE(args[0])), body: args[2] ? textOf(args[2]) : '' }
      else {
        const job = online() ? queue.shift() : undefined
        if (job) {
          reply = null
          const fn = routes.get(job.path)
          if (fn) runSync(callUser({ k: 'call', name: fn, args: [], line: c.line, user: true }), 'value')
          job.done(fn ? reply ?? { status: 500, body: `<p>${fn}() finished without calling ${obj}.send().</p>` } : { status: 404, body: `<p>Not found: nothing is set up for this address. Add a ${obj}.on(...) line.</p>` })
          reply = null
        }
      }
      return 0
    }
    if (cls === 'Adafruit_SSD1306') {
      const d = oleds.get(obj)!
      const { buf } = d
      if (m === 'begin') {
        const addr = args[1] ? evalE(args[1]) : 0x3c
        if (present(addr)) {
          d.addr = addr
          return 1
        }
        warn(`oled${obj}`, `No screen answered at I2C address ${hex(addr)}. This one uses 0x3C: ${obj}.begin(SSD1306_SWITCHCAPVCC, 0x3C).`)
        return 0
      }
      if (d.addr === null) {
        warn(`oledbegin${obj}`, `Call ${obj}.begin(SSD1306_SWITCHCAPVCC, 0x3C); in setup() before you draw. Until then the screen stays dark.`)
        return 0
      }
      if (m === 'print' || m === 'println') {
        const text = (args[0] ? fmt(args[0], args[1] ? evalE(args[1]) : undefined) : '') + (m === 'println' ? '\n' : '')
        buf.print(text)
        d.text += text
        return 0
      }
      const a = args.map((x) => Math.trunc(evalE(x)))
      switch (m) {
        case 'clearDisplay':
          buf.clear()
          d.text = ''
          break
        case 'display':
          cb.onOled?.({ w: buf.w, h: buf.h, bits: buf.bits.slice(), text: d.text })
          break
        case 'setTextSize': buf.size = Math.max(1, a[0]); break
        case 'setTextColor':
          buf.color = a[0]
          buf.background = a[1] ?? null
          break
        case 'setCursor':
          if (a[0] >= buf.w || a[1] >= buf.h || a[0] < 0 || a[1] < 0) warn(`oledcur${obj}`, `${obj}.setCursor(${a[0]}, ${a[1]}) is off the screen. x goes from 0 to ${buf.w - 1} and y from 0 to ${buf.h - 1}.`)
          buf.cx = a[0]
          buf.cy = a[1]
          break
        case 'drawPixel': buf.pixel(a[0], a[1], a[2]); break
        case 'drawLine': buf.line(a[0], a[1], a[2], a[3], a[4]); break
        case 'drawRect': buf.rect(a[0], a[1], a[2], a[3], a[4]); break
        case 'fillRect': buf.fillRect(a[0], a[1], a[2], a[3], a[4]); break
        case 'drawCircle': buf.circle(a[0], a[1], a[2], a[3], false); break
        case 'fillCircle': buf.circle(a[0], a[1], a[2], a[3], true); break
      }
      return 0
    }
    // Adafruit_BME280
    const b = bmes.get(obj)!
    if (m === 'begin') {
      const addr = args[0] ? evalE(args[0]) : 0x77
      if (present(addr)) {
        b.addr = addr
        return 1
      }
      warn(`bme${obj}`, addr === 0x77 && present(0x76) ? `No BME280 at ${hex(addr)}, the library's default address. This board uses 0x76: try ${obj}.begin(0x76).` : `No BME280 answered at ${hex(addr)}. Check the wiring: SDA to A4, SCL to A5, VIN to 5V, GND to GND.`)
      return 0
    }
    if (b.addr === null) {
      warn(`bmeready${obj}`, `${obj} hasn't been found yet, so its readings are "nan" (not a number). Call ${obj}.begin(0x76) in setup() and check it worked.`)
      return NaN
    }
    const env = cb.readEnv?.() ?? DEFAULT_ENV
    return m === 'readTemperature' ? env.temperature : m === 'readHumidity' ? env.humidity : env.pressure
  }

  /** Turn a stepper. Like the real library, this holds up the sketch until the move is done. */
  function* stepMotor(c: CallExpr): Generator<Yield> {
    const st = steppers.get(c.obj!)!
    const total = Math.trunc(evalE(c.args[0]))
    if (st.rpm <= 0) {
      warn(`rpm${c.obj}`, `Set a speed first, for example ${c.obj}.setSpeed(10); in setup().`)
      return
    }
    const ascending = st.pins.length === 4 && st.pins.every((p, i) => !i || p > st.pins[i - 1])
    const tooFast = st.perTurn >= 2000 && st.rpm > 15
    if (ascending) warn(`order${c.obj}`, `The motor hums but doesn’t turn. This one needs its coils in the order IN1, IN3, IN2, IN4, so list the pins as ${[st.pins[0], st.pins[2], st.pins[1], st.pins[3]].join(', ')}.`)
    else if (tooFast) warn(`fast${c.obj}`, `At ${st.rpm} turns per minute the pulses come too fast, so the motor buzzes and stays still. A 28BYJ-48 manages about 15.`)
    const ms = Math.abs(total) * 60000 / (st.perTurn * st.rpm)
    const from = st.steps
    for (let t = 0; t < ms;) {
      const wait = Math.min(40, ms - t)
      yield { delay: wait }
      t += wait
      if (ascending || tooFast) continue
      st.steps = t >= ms ? from + total : from + Math.trunc(total * t / ms)
      pins[st.pins[0]] = { ...pins[st.pins[0]], steps: st.steps }
      cb.onPins({ ...pins })
    }
  }

  /** Run one of the sketch's own functions with fresh local variables. */
  function* callUser(c: CallExpr): Generator<Yield, number> {
    const f = program.functions[c.name]
    const args = c.args.map(evalE)
    const saved = local
    const savedArrays = localArrays
    const savedTexts = localTexts
    localArrays = new Map()
    localTexts = new Map()
    const savedKept = kept
    kept = []
    const frame = new Map<string, number>()
    f.params.forEach((p, i) => {
      if (p.float) floats.add(p.name)
      else floats.delete(p.name)
      frame.set(p.name, p.float ? args[i] : Math.trunc(args[i]))
    })
    if (depth > 200) throw new RuntimeError(c.line, `${c.name}() keeps calling itself and never stops.`)
    depth++
    local = frame
    try {
      yield* exec(f.body)
      return 0
    } catch (x) {
      if (x instanceof ReturnSignal) return f.returns === 'float' ? x.v : Math.trunc(x.v)
      throw x
    } finally {
      storeKept()
      kept = savedKept
      local = saved
      localArrays = savedArrays
      localTexts = savedTexts
      depth--
    }
  }
  let depth = 0
  /** Static variables keep their value here between calls, and `kept` lists the ones this call uses. */
  const statics = new Map<Stmt, number>()
  const staticArrays = new Map<Stmt, number[]>()
  let kept: Extract<Stmt, { k: 'decl' }>[] = []
  const storeKept = () => kept.forEach((s) => statics.set(s, local?.get(s.name) ?? 0))

  /** Run a function straight through (inside an expression, or as an interrupt). */
  const runSync = (gen: Generator<Yield, number>, why: 'value' | 'isr'): number => {
    for (;;) {
      const r = gen.next()
      if (r.done) return r.value
      if ('delay' in r.value && r.value.delay > 0)
        warn(`syncdelay${why}`, why === 'isr' ? 'delay() doesn’t work inside an interrupt function on a real Arduino, so the simulator skips it. Keep interrupt functions short: set a variable and get out.' : 'delay() inside a function that gives back a value is skipped by the simulator. Call that function on its own line to let the delay happen.')
    }
  }

  // ----- interrupts -----
  const isrs = new Map<number, { fn: string; mode: number; last: number }>()
  let interruptsOn = true
  const pollIsrs = () => {
    if (stopped || !interruptsOn) return
    for (const [pin, isr] of isrs) {
      const v = read(pin)
      const fire = isr.mode === 3 ? isr.last === 0 && v === 1 : isr.mode === 2 ? isr.last === 1 && v === 0 : isr.mode === 1 ? isr.last !== v : v === 0
      isr.last = v
      if (!fire) continue
      try {
        runSync(callUser({ k: 'call', name: isr.fn, args: [], line: 0, user: true }), 'isr')
      } catch (e) {
        if (e instanceof RuntimeError) {
          stopped = true
          cb.onError?.({ line: e.line, message: e.message })
          return
        }
        throw e
      }
    }
  }
  const isrTimer = cb.clock ? undefined : setInterval(pollIsrs, 4)
  /** With a replacement clock, the pins are only watched while a sketch has an interrupt attached. */
  let watching = false
  const watchPins = () => {
    pollIsrs()
    watching = !stopped && isrs.size > 0
    if (watching) time.later(watchPins, 4)
  }

  /** One pass of a loop. True means a break ended the loop. */
  function* loopBody(body: Stmt[]): Generator<Yield, boolean> {
    try {
      yield* exec(body)
    } catch (x) {
      if (x instanceof BreakSignal) return true
      if (!(x instanceof ContinueSignal)) throw x
    }
    return false
  }

  function* exec(list: Stmt[]): Generator<Yield> {
    for (const s of list) {
      yield { line: s.line }
      if (s.k === 'decl' && s.text) {
        ;(localTexts ?? texts).set(s.name, s.init ? textOf(s.init) : '')
      } else if (s.k === 'assign' && program.strings.has(s.name)) {
        const store = localTexts?.has(s.name) ? localTexts : texts
        const next = (s.op === '+=' ? store.get(s.name) ?? '' : '') + fmt(s.e!)
        if (next.length > 20000) throw new RuntimeError(s.line, `${s.name} keeps growing and has filled the board’s memory. Start it again with = before adding to it.`)
        store.set(s.name, next)
      } else if (s.k === 'decl') {
        if (s.float) floats.add(s.name)
        else floats.delete(s.name)
        if (s.keep && local && staticArrays.has(s)) {
          ;(localArrays ??= new Map()).set(s.name, staticArrays.get(s)!)
          continue
        }
        if (s.size !== undefined || s.items) {
          const items = (s.items ?? []).map((x) => (s.float ? evalE(x) : Math.trunc(evalE(x))))
          const n = s.size ? Math.trunc(evalE(s.size)) : items.length
          if (n < 1 || n > 1024) throw new RuntimeError(s.line, `A list needs between 1 and 1024 items, not ${n}.`)
          if (items.length > n) throw new RuntimeError(s.line, `${s.name} has room for ${n} items but you gave ${items.length}.`)
          const arr = Array.from({ length: n }, (_, i) => items[i] ?? 0)
          if (s.keep) staticArrays.set(s, arr)
          ;(local ? (localArrays ??= new Map()) : arrays).set(s.name, arr)
          continue
        }
        if (s.keep && local && !kept.includes(s)) kept.push(s)
        const v = (s.keep && local ? statics.get(s) : undefined) ?? (s.init ? evalE(s.init) : 0)
        ;(local ?? vars).set(s.name, s.float ? v : Math.trunc(v))
      } else if (s.k === 'assign') {
        const target = s.index ? slot(s.name, s.index, s.line) : null
        const cur = target ? target.a[target.i] : (getVar(s.name) ?? 0)
        const v = s.e ? evalE(s.e) : 0
        if ((s.op === '/=' || s.op === '%=') && v === 0) throw new RuntimeError(s.line, 'Division by zero.')
        const isFloat = floats.has(s.name)
        const intDiv = s.op === '/=' && !isFloat && !(s.e && isF(s.e))
        const I = Math.trunc
        let next: number
        switch (s.op) {
          case '=': next = v; break
          case '+=': next = cur + v; break
          case '-=': next = cur - v; break
          case '*=': next = cur * v; break
          case '/=': next = intDiv ? I(cur / v) : cur / v; break
          case '%=': next = cur % v; break
          case '&=': next = I(cur) & I(v); break
          case '|=': next = I(cur) | I(v); break
          case '^=': next = I(cur) ^ I(v); break
          case '<<=': next = I(cur) << I(v); break
          case '>>=': next = I(cur) >> I(v); break
          case '++': next = cur + 1; break
          default: next = cur - 1
        }
        if (!isFloat) next = I(next)
        if (target) target.a[target.i] = next
        else setVar(s.name, next)
      } else if (s.k === 'if') {
        yield* exec(evalE(s.cond) ? s.then : (s.else ?? []))
      } else if (s.k === 'while') {
        while (evalE(s.cond)) {
          if (yield* loopBody(s.body)) break
          yield { line: s.line }
        }
      } else if (s.k === 'do') {
        do {
          if (yield* loopBody(s.body)) break
          yield { line: s.line }
        } while (evalE(s.cond))
      } else if (s.k === 'break') {
        throw new BreakSignal()
      } else if (s.k === 'continue') {
        throw new ContinueSignal()
      } else if (s.k === 'switch') {
        const v = evalE(s.e)
        let at = s.cases.findIndex((c) => c.test && evalE(c.test) === v)
        if (at < 0) at = s.cases.findIndex((c) => !c.test)
        try {
          // Without a break, the next case runs too.
          if (at >= 0) for (const c of s.cases.slice(at)) yield* exec(c.body)
        } catch (x) {
          if (!(x instanceof BreakSignal)) throw x
        }
      } else if (s.k === 'for') {
        if (s.init) yield* exec([s.init])
        while (!s.cond || evalE(s.cond)) {
          if (yield* loopBody(s.body)) break
          if (s.update) yield* exec([s.update])
          yield { line: s.line }
        }
      } else if (s.k === 'return') {
        throw new ReturnSignal(s.e ? evalE(s.e) : 0)
      } else if (s.k === 'call') {
        const { name, args } = s.call
        if (s.call.user) {
          yield* callUser(s.call)
        } else if (name === 'attachInterrupt') {
          const n = evalE(args[0])
          const pin = n === 0 ? 2 : n === 1 ? 3 : -1
          if (pin < 0) throw new RuntimeError(s.line, 'On an Uno only pins 2 and 3 can use interrupts. Use digitalPinToInterrupt(2) or digitalPinToInterrupt(3).')
          const fn = (args[1] as { name: string }).name
          const mode = CONSTANTS[(args[2] as { name: string }).name]
          if (pins[pin]?.mode !== 'INPUT_PULLUP' && pins[pin]?.mode !== 'INPUT') warn(`isrmode${pin}`, `Set pinMode(${pin}, INPUT_PULLUP) before attaching the interrupt, or the pin floats and fires at random.`)
          if (cb.clock && !watching) {
            watching = true
            time.later(watchPins, 4)
          }
          isrs.set(pin, { fn, mode, last: read(pin) })
        } else if (name === 'detachInterrupt') {
          const n = evalE(args[0])
          isrs.delete(n === 0 ? 2 : n === 1 ? 3 : -1)
        } else if (name === 'interrupts' || name === 'noInterrupts') {
          interruptsOn = name === 'interrupts'
        } else if (name === 'Stepper.step') {
          yield* stepMotor(s.call)
        } else if (s.call.obj) {
          objCall(s.call)
        } else if (name === 'WiFi.begin') {
          evalE(s.call)
        } else if (name === 'WiFi.mode') {
          needWifi(s.line, 'WiFi')
        } else if (name === 'delayMicroseconds') {
          if (evalE(args[0]) > 16383) warn('delayus', 'delayMicroseconds() is only accurate up to 16383. Use delay() for longer waits.')
        } else if (name === 'tone') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          const hz = Math.trunc(evalE(args[1]))
          pins[pin] = { ...pins[pin], tone: hz, high: true }
          cb.onPins({ ...pins })
          if (args[2]) {
            const ms = Math.trunc(evalE(args[2]))
            time.later(() => {
              if (!stopped && pins[pin]?.tone === hz) {
                pins[pin] = { ...pins[pin], tone: undefined, high: false }
                cb.onPins({ ...pins })
              }
            }, ms)
          }
        } else if (name === 'noTone') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          pins[pin] = { ...pins[pin], tone: undefined, high: false }
          cb.onPins({ ...pins })
        } else if (name === 'Serial.begin') {
          serialBegun = true
        } else if (name === 'Serial.print' || name === 'Serial.println') {
          if (!serialBegun) warn('serial', 'Call Serial.begin(9600); in setup() before printing. On a real board nothing would show up without it.')
          const digits = args[1] ? evalE(args[1]) : undefined
          const text = args[0] ? fmt(args[0], digits) : ''
          cb.onSerial?.(name === 'Serial.println' ? `${text}\n` : text)
        } else if (name === 'delay') {
          const ms = Math.trunc(evalE(args[0]))
          if (ms < 0) throw new RuntimeError(s.line, 'delay() needs a positive number.')
          yield { delay: ms }
        } else if (name === 'pinMode') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          const mode = (args[1] as { name: PinModeValue }).name
          checkPin(pin, s.line, mode === 'OUTPUT')
          pins[pin] = { ...pins[pin], high: pins[pin]?.high ?? false, mode }
          cb.onPins({ ...pins })
        } else if (name === 'digitalWrite') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          const high = evalE(args[1]) !== 0
          if (pins[pin]?.mode !== 'OUTPUT') warn(`out${pin}`, `Pin ${pin} was never set with pinMode(${pin}, OUTPUT), so on a real board an LED on it would be very dim.`)
          ;(high ? passHigh : passLow).add(pin)
          if (!high && pins[pin]?.high) triggered.add(pin)
          pins[pin] = { ...pins[pin], high, pwm: undefined }
          // A rising latch pin copies the shifted byte to the 74HC595's outputs.
          if (high && pendingShift && pin !== pendingShift.data && pin !== pendingShift.clock) {
            pins[pendingShift.data] = { ...pins[pendingShift.data], shift: pendingShift.value }
            pendingShift = null
          }
          cb.onPins({ ...pins })
        } else if (name === 'shiftOut') {
          const data = evalE(args[0])
          const clock = evalE(args[1])
          checkPin(data, s.line)
          checkPin(clock, s.line)
          const order = evalE(args[2])
          const raw = Math.trunc(evalE(args[3]))
          if (raw < 0 || raw > 255) warn('shiftrange', `shiftOut() sends one byte, 0 to 255. ${raw} is cut down to its lowest 8 bits.`)
          const byte = raw & 255
          if (pins[data]?.mode !== 'OUTPUT' || pins[clock]?.mode !== 'OUTPUT') warn('shiftmode', 'Set the data, clock and latch pins with pinMode(pin, OUTPUT) before calling shiftOut().')
          // MSBFIRST sends bit 7 first, so it ends up on Q7: outputs match the bits as written.
          let value = byte
          if (order === 0) {
            value = 0
            for (let b = 0; b < 8; b++) if (byte & (1 << b)) value |= 1 << (7 - b)
          }
          pendingShift = { data, clock, value }
        } else if (name === 'analogWrite') {
          const pin = evalE(args[0])
          checkPin(pin, s.line)
          let value = Math.trunc(evalE(args[1]))
          if (value < 0 || value > 255) {
            warn(`range${pin}`, `analogWrite takes 0 to 255, but got ${value}. Values outside that range wrap around on a real board; the simulator clamps them.`)
            value = Math.max(0, Math.min(255, value))
          }
          if (pins[pin]?.mode !== 'OUTPUT') warn(`out${pin}`, `Pin ${pin} was never set with pinMode(${pin}, OUTPUT). analogWrite still works, but it's good practice to set it.`)
          if (!esp32 && !PWM_PINS.has(pin)) {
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

  /** Set up library objects once the globals they use have their values. */
  const createObjects = () => {
    for (const o of program.objects) {
      if (o.cls === 'LiquidCrystal_I2C') {
        const [addr, cols, rows] = o.args.map((a) => Math.trunc(evalE(a)))
        lcds.set(o.name, { addr, cols, rows, ready: false, backlight: false, cx: 0, cy: 0, chars: Array.from({ length: rows }, () => Array(cols).fill(' ')) })
        showLcd(o.name)
      } else if (o.cls === 'Stepper') {
        const [perTurn, ...motorPins] = o.args.map((a) => Math.trunc(evalE(a)))
        motorPins.forEach((pin) => (pins[pin] = { ...pins[pin], mode: 'OUTPUT', high: false }))
        steppers.set(o.name, { perTurn, pins: motorPins, rpm: 0, steps: 0 })
      } else if (o.cls === 'Adafruit_SSD1306') {
        const [w, h] = o.args.map((a) => Math.trunc(evalE(a)))
        if (w < 1 || h < 1 || w > 256 || h > 128) {
          stopped = true
          cb.onError?.({ line: o.line, message: `This screen is 128 pixels wide and 64 high: ${CLASSES.Adafruit_SSD1306.example}` })
        }
        else oleds.set(o.name, { addr: null, buf: new PixelBuffer(w, h), text: '' })
      } else if (o.cls === 'Adafruit_BME280') bmes.set(o.name, { addr: null })
    }
  }
  /** setup() or loop(): its own variables, and "return;" ends it early. */
  function* top(list: Stmt[]): Generator<Yield> {
    local = new Map()
    localArrays = new Map()
    localTexts = new Map()
    kept = []
    try {
      yield* exec(list)
    } catch (x) {
      if (!(x instanceof ReturnSignal)) throw x
    }
    storeKept()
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
      for (let budget = 0; budget < (cb.slice ?? 5000); budget++) {
        const r = gen.next()
        if (r.done) {
          if (phase === 'globals') {
            createObjects()
            if (stopped) return
            phase = 'setup'
            gen = top(program.setup)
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
          gen = top(program.loop)
          if (fast) {
            timer = time.later(step, 10)
            return
          }
          continue
        }
        const y = r.value
        if ('line' in y) {
          cb.onLine?.(y.line)
        } else {
          passDelay += y.delay
          timer = time.later(step, y.delay)
          return
        }
      }
      timer = time.later(step, 10)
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
      if (timer !== undefined) time.cancel(timer)
      clearInterval(isrTimer)
      queue.splice(0).forEach((job) => job.done({ status: 503, body: '<p>The board stopped.</p>' }))
    },
    request: (path) => {
      if (!serverUp || stopped) return null
      return new Promise((resolve) => {
        const job = { path, done: (r: WebResponse) => { time.cancel(timeout); resolve(r) } }
        const timeout = time.later(() => {
          queue.splice(queue.indexOf(job), 1)
          resolve({ status: 504, body: '<p>The board didn’t answer. Is server.handleClient() running in loop()?</p>' })
        }, 5000)
        queue.push(job)
      })
    },
  }
}
