// A small Python interpreter for Raspberry Pi GPIO scripts.
//
// Covers the beginner subset: variables, numbers (int and float), strings,
// lists, tuples, dictionaries, slices, if / elif / else, while, for … in, def
// with default values, return, global, try / except / finally, raise, assert,
// import and from … import, print and input. On top of that
// it models gpiozero (LED, PWMLED, Button, Buzzer), RPi.GPIO, time.sleep,
// signal.pause, serial.Serial (reading lines from an Arduino), a BME280 on
// I2C (board + adafruit_bme280) and a tiny Flask web server. f-strings and
// @decorators work too.
//
// Code runs as generators so sleep() and waiting for a button pause the
// script without freezing the page, and button callbacks run alongside it.

import { REAL_TIME, type Clock } from './clock'
import { DEFAULT_ENV, type EnvReading, type PinState } from './sketch'

export interface PyError {
  line: number
  message: string
}

// ---------- Tokens ----------

type TK = 'name' | 'num' | 'str' | 'op' | 'nl' | 'indent' | 'dedent' | 'eof'
interface Tok {
  k: TK
  t: string
  line: number
  /** An f-string. */
  f?: boolean
}

class PyParseError extends Error {
  line: number
  constructor(line: number, message: string) {
    super(message)
    this.line = line
  }
}

const OPS = ['**=', '//=', '**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '->', '+', '-', '*', '/', '%', '(', ')', '[', ']', '{', '}', ',', ':', '.', '=', '<', '>', '@']

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  const indents = [0]
  const lines = src.replace(/\r\n?/g, '\n').split('\n')
  let depth = 0 // inside brackets, newlines don't end the statement
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li]
    const line = li + 1
    let i = 0
    if (depth === 0) {
      let col = 0
      while (i < raw.length && (raw[i] === ' ' || raw[i] === '\t')) {
        col += raw[i] === '\t' ? 4 : 1
        i++
      }
      if (i >= raw.length || raw[i] === '#') continue // blank or comment-only
      const top = indents[indents.length - 1]
      if (col > top) {
        if (out.length === 0 || out[out.length - 1].t !== ':') {
          // indented line that doesn't follow a colon
          const prev = out.length ? out[out.length - 1] : null
          if (!(prev && prev.k === 'nl' && out[out.length - 2]?.t === ':')) throw new PyParseError(line, 'This line is indented, but nothing above it ends with a colon. Remove the extra spaces at the start.')
        }
        indents.push(col)
        out.push({ k: 'indent', t: '', line })
      } else {
        while (col < indents[indents.length - 1]) {
          indents.pop()
          out.push({ k: 'dedent', t: '', line })
        }
        if (col !== indents[indents.length - 1]) throw new PyParseError(line, 'The spaces at the start of this line don’t line up with the lines above. Use the same indent (usually 4 spaces).')
      }
    }
    let fNext = false
    while (i < raw.length) {
      const c = raw[i]
      if (c === '0' && /[xX]/.test(raw[i + 1] ?? '') && /[0-9a-fA-F]/.test(raw[i + 2] ?? '')) {
        let j = i + 2
        while (j < raw.length && /[0-9a-fA-F_]/.test(raw[j])) j++
        out.push({ k: 'num', t: String(parseInt(raw.slice(i + 2, j).replace(/_/g, ''), 16)), line })
        i = j
        continue
      }
      if (c === ' ' || c === '\t') {
        i++
        continue
      }
      if (c === '#') break
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(raw[i + 1] ?? ''))) {
        let j = i
        while (j < raw.length && /[0-9_]/.test(raw[j])) j++
        if (raw[j] === '.') {
          j++
          while (j < raw.length && /[0-9]/.test(raw[j])) j++
        }
        if (/[eE]/.test(raw[j] ?? '') && /[-+0-9]/.test(raw[j + 1] ?? '')) {
          j += 2
          while (j < raw.length && /[0-9]/.test(raw[j])) j++
        }
        out.push({ k: 'num', t: raw.slice(i, j).replace(/_/g, ''), line })
        i = j
        continue
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i
        while (j < raw.length && /[A-Za-z0-9_]/.test(raw[j])) j++
        const word = raw.slice(i, j)
        if ((raw[j] === '"' || raw[j] === "'") && /^[bBrRfFuU]{1,2}$/.test(word)) {
          fNext = /f/i.test(word)
          i = j // b'…' and r'…' are read as plain text
          continue
        }
        out.push({ k: 'name', t: word, line })
        i = j
        continue
      }
      if (c === '"' || c === "'") {
        if (raw.startsWith(c.repeat(3), i)) throw new PyParseError(line, 'Triple-quoted strings aren’t supported in the simulator. Use # comments instead.')
        let j = i + 1
        let s = ''
        while (j < raw.length && raw[j] !== c) {
          if (raw[j] === '\\' && j + 1 < raw.length) {
            const e = raw[j + 1]
            s += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e
            j += 2
          } else s += raw[j++]
        }
        if (raw[j] !== c) throw new PyParseError(line, `This text is missing its closing ${c} mark.`)
        out.push({ k: 'str', t: s, line, f: fNext || undefined })
        fNext = false
        i = j + 1
        continue
      }
      const op = OPS.find((o) => raw.startsWith(o, i))
      if (!op) throw new PyParseError(line, `Unexpected character "${c}".`)
      if (op === '(' || op === '[' || op === '{') depth++
      if (op === ')' || op === ']' || op === '}') depth = Math.max(0, depth - 1)
      out.push({ k: 'op', t: op, line })
      i += op.length
    }
    if (depth === 0 && out.length && out[out.length - 1].k !== 'nl' && out[out.length - 1].k !== 'indent' && out[out.length - 1].k !== 'dedent') out.push({ k: 'nl', t: '', line })
  }
  const last = lines.length
  if (out.length && out[out.length - 1].k !== 'nl') out.push({ k: 'nl', t: '', line: last })
  while (indents.length > 1) {
    indents.pop()
    out.push({ k: 'dedent', t: '', line: last })
  }
  out.push({ k: 'eof', t: '', line: last })
  return out
}

// ---------- Syntax tree ----------

export type Expr =
  | { k: 'num'; v: number; f: boolean }
  | { k: 'str'; v: string }
  | { k: 'name'; id: string; line: number }
  | { k: 'const'; v: boolean | null }
  | { k: 'list'; items: Expr[]; tuple?: boolean }
  | { k: 'dict'; pairs: [Expr, Expr][]; line: number }
  | { k: 'comp'; e: Expr; names: string[]; iter: Expr; cond: Expr | null; line: number }
  | { k: 'slice'; from: Expr | null; to: Expr | null; step: Expr | null }
  | { k: 'ternary'; cond: Expr; a: Expr; b: Expr }
  | { k: 'attr'; obj: Expr; name: string; line: number }
  | { k: 'index'; obj: Expr; idx: Expr; line: number }
  | { k: 'call'; fn: Expr; args: Expr[]; kw: Record<string, Expr>; line: number }
  | { k: 'un'; op: 'not' | '-' | '+'; e: Expr; line: number }
  | { k: 'bin'; op: string; a: Expr; b: Expr; line: number }
  | { k: 'cmp'; ops: string[]; items: Expr[]; line: number }
  | { k: 'bool'; op: 'and' | 'or'; a: Expr; b: Expr }
  | { k: 'lambda'; params: Param[]; body: Stmt[]; line: number }
  | { k: 'fstr'; parts: (string | { e: Expr; spec: string })[]; line: number }

type Target = { k: 'name'; id: string; line: number } | { k: 'attr'; obj: Expr; name: string; line: number } | { k: 'index'; obj: Expr; idx: Expr; line: number }
  /** a, b = … */
  | { k: 'many'; items: Target[]; line: number }

interface Param {
  name: string
  /** The value used when the caller leaves this input out. */
  def?: Expr
}

export type Stmt =
  | { k: 'expr'; e: Expr; line: number }
  | { k: 'assign'; target: Target; e: Expr; line: number }
  | { k: 'aug'; target: Target; op: string; e: Expr; line: number }
  | { k: 'if'; tests: { cond: Expr; body: Stmt[] }[]; else: Stmt[] | null; line: number }
  | { k: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { k: 'for'; names: string[]; iter: Expr; body: Stmt[]; line: number }
  | { k: 'def'; name: string; params: Param[]; body: Stmt[]; line: number; decorators?: Expr[] }
  | { k: 'return'; e: Expr | null; line: number }
  | { k: 'try'; body: Stmt[]; handlers: Handler[]; fin: Stmt[] | null; line: number }
  | { k: 'import'; names: { mod: string; as: string }[]; line: number }
  | { k: 'from'; mod: string; names: string[]; as?: Record<string, string>; line: number }
  | { k: 'pass' | 'break' | 'continue'; line: number }
  | { k: 'global'; names: string[]; line: number }
  | { k: 'raise'; e: Expr | null; line: number }
  | { k: 'assert'; e: Expr; message: Expr | null; line: number }

interface Handler {
  type: string | null
  /** The name after "as". */
  as?: string
  body: Stmt[]
}

const KEYWORDS = new Set(['if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'pass', 'break', 'continue', 'import', 'from', 'as', 'and', 'or', 'not', 'True', 'False', 'None', 'try', 'except', 'finally', 'global', 'is', 'raise', 'assert', 'lambda'])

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
  is(t: string) {
    const p = this.peek()
    return (p.k === 'op' || p.k === 'name') && p.t === t
  }
  expect(t: string, msg?: string) {
    if (!this.is(t)) {
      const p = this.peek()
      if (p.t === '=' && (t === ':' || t === ')')) throw new PyParseError(p.line, 'A single = stores a value. Use == to compare two values.')
      if (t === ':') throw new PyParseError(this.toks[this.i - 1]?.line ?? p.line, 'Missing colon (:) at the end of this line.')
      throw new PyParseError(p.line, msg ?? `Expected "${t}" but found ${p.k === 'nl' ? 'the end of the line' : p.k === 'eof' ? 'the end of the code' : `"${p.t}"`}.`)
    }
    return this.next()
  }
  /** Like expect, for a colon that doesn't end a line. */
  expect2(t: string, msg: string) {
    if (!this.is(t)) throw new PyParseError(this.peek().line, msg)
    return this.next()
  }
  endLine() {
    const p = this.peek()
    if (p.k === 'nl') return this.next()
    if (p.k === 'eof' || p.k === 'dedent') return p
    throw new PyParseError(p.line, `Unexpected "${p.t}" here. Each statement goes on its own line.`)
  }

  program(): Stmt[] {
    const out: Stmt[] = []
    while (this.peek().k !== 'eof') {
      if (this.peek().k === 'nl') {
        this.next()
        continue
      }
      if (this.peek().k === 'indent') throw new PyParseError(this.peek().line, 'This line is indented, but nothing above it ends with a colon.')
      out.push(this.stmt())
    }
    return out
  }

  block(): Stmt[] {
    this.expect(':')
    if (this.peek().k !== 'nl') return [this.simple()] // "if x: y()" on one line
    this.next()
    if (this.peek().k !== 'indent') throw new PyParseError(this.peek().line, 'Expected an indented block after the colon. Indent the next line by 4 spaces.')
    this.next()
    const body: Stmt[] = []
    while (this.peek().k !== 'dedent' && this.peek().k !== 'eof') {
      if (this.peek().k === 'nl') {
        this.next()
        continue
      }
      body.push(this.stmt())
    }
    if (this.peek().k === 'dedent') this.next()
    return body
  }

  stmt(): Stmt {
    const t = this.peek()
    const line = t.line
    if (t.k === 'op' && t.t === '@') {
      this.next()
      const dec = this.expr()
      if (this.peek().k !== 'nl') throw new PyParseError(line, 'A decorator like @app.route("/") goes on its own line, just above a def.')
      this.next()
      if (!this.is('def') && !this.is('@')) throw new PyParseError(line, 'A decorator must be followed by a function: put def on the next line.')
      const d = this.stmt()
      if (d.k !== 'def') throw new PyParseError(line, 'A decorator must be followed by a function.')
      return { ...d, decorators: [dec, ...(d.decorators ?? [])] }
    }
    if (t.k === 'name') {
      switch (t.t) {
        case 'if': {
          this.next()
          const tests = [{ cond: this.expr(), body: this.block() }]
          let els: Stmt[] | null = null
          for (;;) {
            if (this.is('elif')) {
              this.next()
              tests.push({ cond: this.expr(), body: this.block() })
            } else if (this.is('else')) {
              this.next()
              els = this.block()
              break
            } else break
          }
          return { k: 'if', tests, else: els, line }
        }
        case 'while': {
          this.next()
          const cond = this.expr()
          return { k: 'while', cond, body: this.block(), line }
        }
        case 'for': {
          this.next()
          const names = this.loopNames()
          const iter = this.exprs()
          return { k: 'for', names, iter, body: this.block(), line }
        }
        case 'def': {
          this.next()
          const name = this.next()
          if (name.k !== 'name') throw new PyParseError(line, 'Expected a function name after "def".')
          this.expect('(')
          const params: Param[] = []
          while (!this.is(')')) {
            const p = this.next()
            if (p.k !== 'name') throw new PyParseError(line, 'Function inputs must be simple names.')
            const param: Param = { name: p.t }
            if (this.is('=')) {
              this.next()
              param.def = this.expr()
            } else if (params.some((x) => x.def)) throw new PyParseError(line, 'Inputs with a default value must come after the ones without.')
            params.push(param)
            if (this.is(',')) this.next()
            else break
          }
          this.expect(')')
          return { k: 'def', name: name.t, params, body: this.block(), line }
        }
        case 'try': {
          this.next()
          const body = this.block()
          const handlers: Handler[] = []
          while (this.is('except')) {
            this.next()
            let type: string | null = null
            let as: string | undefined
            if (this.peek().k === 'name' && !this.is(':')) {
              type = this.next().t
              if (this.is('as')) {
                this.next()
                as = this.next().t
              }
            }
            handlers.push({ type, as, body: this.block() })
          }
          let fin: Stmt[] | null = null
          if (this.is('finally')) {
            this.next()
            fin = this.block()
          }
          if (!handlers.length && !fin) throw new PyParseError(line, '"try:" needs an "except:" or "finally:" block after it.')
          return { k: 'try', body, handlers, fin, line }
        }
        case 'elif':
        case 'else':
          throw new PyParseError(line, `"${t.t}" must come straight after an if block, at the same indent as the "if".`)
        case 'except':
        case 'finally':
          throw new PyParseError(line, `"${t.t}" must come straight after a try block, at the same indent as the "try".`)
      }
    }
    const s = this.simple()
    this.endLine()
    return s
  }

  simple(): Stmt {
    const t = this.peek()
    const line = t.line
    if (t.k === 'name') {
      switch (t.t) {
        case 'pass':
        case 'break':
        case 'continue':
          this.next()
          return { k: t.t, line }
        case 'return': {
          this.next()
          const e = this.atEnd() ? null : this.exprs()
          return { k: 'return', e, line }
        }
        case 'raise':
          this.next()
          return { k: 'raise', e: this.atEnd() ? null : this.expr(), line }
        case 'assert': {
          this.next()
          const e = this.expr()
          let message: Expr | null = null
          if (this.is(',')) {
            this.next()
            message = this.expr()
          }
          return { k: 'assert', e, message, line }
        }
        case 'global': {
          this.next()
          const names: string[] = []
          while (this.peek().k === 'name' || this.is(',')) {
            const n = this.next()
            if (n.k === 'name') names.push(n.t)
          }
          return { k: 'global', names, line }
        }
        case 'import': {
          this.next()
          const names: { mod: string; as: string }[] = []
          for (;;) {
            const mod = this.dotted()
            let as = mod.split('.')[0]
            let full = mod
            if (this.is('as')) {
              this.next()
              as = this.next().t
            } else full = as === mod ? mod : mod // "import RPi.GPIO" binds RPi
            names.push({ mod: full, as })
            if (this.is(',')) this.next()
            else break
          }
          return { k: 'import', names, line }
        }
        case 'from': {
          this.next()
          const mod = this.dotted()
          this.expect('import', 'Expected "import", as in: from gpiozero import LED')
          const names: string[] = []
          const aliases: Record<string, string> = {}
          const paren = this.is('(')
          if (paren) this.next()
          for (;;) {
            if (this.is('*')) {
              this.next()
              names.push('*')
            } else {
              const n = this.next()
              if (n.k !== 'name') throw new PyParseError(line, 'Expected a name to import.')
              names.push(n.t)
              if (this.is('as')) {
                this.next()
                const a = this.next()
                if (a.k !== 'name') throw new PyParseError(line, 'Expected a name after "as".')
                aliases[n.t] = a.t
              }
            }
            if (this.is(',')) this.next()
            else break
          }
          if (paren) this.expect(')')
          return { k: 'from', mod, names, as: aliases, line }
        }
      }
    }
    const e = this.exprs()
    if (this.is('=')) {
      this.next()
      const target = this.target(e, line)
      const value = this.exprs()
      if (this.is('=')) throw new PyParseError(line, 'Chained assignments (a = b = 1) aren’t supported in the simulator.')
      return { k: 'assign', target, e: value, line }
    }
    const aug = ['+=', '-=', '*=', '/=', '//=', '%=', '**='].find((o) => this.is(o))
    if (aug) {
      this.next()
      return { k: 'aug', target: this.target(e, line), op: aug.slice(0, -1), e: this.expr(), line }
    }
    if (this.is('==')) throw new PyParseError(line, 'This line compares with == but doesn’t use the answer. Did you mean = to store a value?')
    return { k: 'expr', e, line }
  }

  dotted() {
    let name = this.next().t
    while (this.is('.')) {
      this.next()
      name += `.${this.next().t}`
    }
    return name
  }

  target(e: Expr, line: number): Target {
    if (e.k === 'name' || e.k === 'attr' || e.k === 'index') return e
    if (e.k === 'list') return { k: 'many', items: e.items.map((x) => this.target(x, line)), line }
    throw new PyParseError(line, 'You can only store a value in a variable name, like x = 5.')
  }

  atEnd() {
    return this.peek().k === 'nl' || this.peek().k === 'eof'
  }
  /** The names in "for x in" or "for key, value in", up to and including the "in". */
  loopNames(): string[] {
    const names: string[] = []
    for (;;) {
      const v = this.next()
      if (v.k !== 'name' || KEYWORDS.has(v.t)) throw new PyParseError(v.line, 'Expected a variable name after "for".')
      names.push(v.t)
      if (!this.is(',')) break
      this.next()
    }
    this.expect('in', 'Expected "in", as in: for i in range(10):')
    return names
  }
  /** One expression, or several with commas between, which make a tuple. */
  exprs(): Expr {
    const first = this.expr()
    if (!this.is(',')) return first
    const items = [first]
    while (this.is(',')) {
      this.next()
      if (this.atEnd() || this.is('=') || this.is(')')) break
      items.push(this.expr())
    }
    return { k: 'list', items, tuple: true }
  }
  expr(): Expr {
    if (this.is('lambda')) return this.lambda()
    const a = this.or()
    if (!this.is('if')) return a
    this.next()
    const cond = this.or()
    this.expect('else', 'Expected "else", as in: "on" if lit else "off"')
    return { k: 'ternary', cond, a, b: this.expr() }
  }
  /** lambda x: x * 2 is a function with one line and no name. */
  lambda(): Expr {
    const line = this.next().line
    const params: Param[] = []
    while (!this.is(':')) {
      const n = this.next()
      if (n.k !== 'name' || KEYWORDS.has(n.t)) throw new PyParseError(line, 'Write a lambda like this: lambda x: x * 2')
      let def: Expr | undefined
      if (this.is('=')) {
        this.next()
        def = this.expr()
      }
      params.push({ name: n.t, def })
      if (this.is(',')) this.next()
      else break
    }
    this.expect(':')
    return { k: 'lambda', params, body: [{ k: 'return', e: this.expr(), line }], line }
  }
  or(): Expr {
    let a = this.and()
    while (this.is('or')) {
      this.next()
      a = { k: 'bool', op: 'or', a, b: this.and() }
    }
    return a
  }
  and(): Expr {
    let a = this.not()
    while (this.is('and')) {
      this.next()
      a = { k: 'bool', op: 'and', a, b: this.not() }
    }
    return a
  }
  not(): Expr {
    if (this.is('not')) {
      const line = this.next().line
      return { k: 'un', op: 'not', e: this.not(), line }
    }
    return this.cmp()
  }
  cmp(): Expr {
    const first = this.arith()
    const ops: string[] = []
    const items = [first]
    for (;;) {
      const p = this.peek()
      let op: string | null = null
      if (p.k === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(p.t)) op = p.t
      else if (this.is('in')) op = 'in'
      else if (this.is('is')) op = 'is'
      else if (this.is('not') && this.peek(1).t === 'in') op = 'not in'
      if (!op) break
      this.next()
      if (op === 'not in') this.next()
      if (op === 'is' && this.is('not')) {
        this.next()
        op = 'is not'
      }
      ops.push(op)
      items.push(this.arith())
    }
    if (this.is('=') && this.peek(1).t === '=') throw new PyParseError(this.peek().line, 'Use == (no space) to compare.')
    return ops.length ? { k: 'cmp', ops, items, line: this.peek().line } : first
  }
  arith(): Expr {
    let a = this.term()
    while (this.is('+') || this.is('-')) {
      const op = this.next()
      a = { k: 'bin', op: op.t, a, b: this.term(), line: op.line }
    }
    return a
  }
  term(): Expr {
    let a = this.unary()
    while (this.is('*') || this.is('/') || this.is('//') || this.is('%')) {
      const op = this.next()
      a = { k: 'bin', op: op.t, a, b: this.unary(), line: op.line }
    }
    return a
  }
  unary(): Expr {
    if (this.is('-') || this.is('+')) {
      const op = this.next()
      return { k: 'un', op: op.t as '-' | '+', e: this.unary(), line: op.line }
    }
    return this.power()
  }
  power(): Expr {
    const a = this.postfix()
    if (this.is('**')) {
      const op = this.next()
      return { k: 'bin', op: '**', a, b: this.unary(), line: op.line }
    }
    return a
  }
  postfix(): Expr {
    let e = this.atom()
    for (;;) {
      if (this.is('(')) {
        const line = this.next().line
        const args: Expr[] = []
        const kw: Record<string, Expr> = {}
        while (!this.is(')')) {
          if (this.peek().k === 'name' && this.peek(1).t === '=') {
            const n = this.next().t
            this.next()
            kw[n] = this.expr()
          } else {
            if (Object.keys(kw).length) throw new PyParseError(line, 'Named values (like on_time=1) must come after plain ones.')
            args.push(this.expr())
          }
          if (this.is(',')) this.next()
          else break
        }
        this.expect(')', 'Missing ) to close the brackets.')
        e = { k: 'call', fn: e, args, kw, line }
      } else if (this.is('.')) {
        const line = this.next().line
        const n = this.next()
        if (n.k !== 'name') throw new PyParseError(line, 'Expected a name after the dot.')
        e = { k: 'attr', obj: e, name: n.t, line }
      } else if (this.is('[')) {
        const line = this.next().line
        const part = () => (this.is(':') || this.is(']') ? null : this.expr())
        let idx = part()
        if (this.is(':')) {
          this.next()
          const to = part()
          let step: Expr | null = null
          if (this.is(':')) {
            this.next()
            step = part()
          }
          idx = { k: 'slice', from: idx, to, step }
        }
        if (!idx) throw new PyParseError(line, 'Put a position inside the square brackets, like readings[0].')
        this.expect(']')
        e = { k: 'index', obj: e, idx, line }
      } else return e
    }
  }
  atom(): Expr {
    const t = this.next()
    if (t.k === 'num') {
      const f = /[.eE]/.test(t.t)
      return { k: 'num', v: Number(t.t), f }
    }
    if (t.k === 'str') {
      const toks = [t]
      while (this.peek().k === 'str') toks.push(this.next())
      if (!toks.some((x) => x.f)) return { k: 'str', v: toks.map((x) => x.t).join('') }
      const parts: (string | { e: Expr; spec: string })[] = []
      for (const x of toks) {
        if (x.f) parts.push(...fstringParts(x.t, x.line))
        else parts.push(x.t)
      }
      return { k: 'fstr', parts, line: t.line }
    }
    if (t.k === 'name') {
      if (t.t === 'True' || t.t === 'False') return { k: 'const', v: t.t === 'True' }
      if (t.t === 'None') return { k: 'const', v: null }
      if (KEYWORDS.has(t.t)) throw new PyParseError(t.line, `"${t.t}" can’t go here.`)
      return { k: 'name', id: t.t, line: t.line }
    }
    if (t.t === '(') {
      if (this.is(')')) {
        this.next()
        return { k: 'list', items: [], tuple: true }
      }
      const e = this.exprs()
      this.expect(')', 'Missing ) to close the brackets.')
      return e
    }
    if (t.t === '{') {
      const pairs: [Expr, Expr][] = []
      while (!this.is('}')) {
        const key = this.expr()
        this.expect2(':', 'A dictionary needs a colon between each key and value, like {"temp": 21}.')
        pairs.push([key, this.expr()])
        if (this.is(',')) this.next()
        else break
      }
      this.expect('}', 'Missing } or a comma in this dictionary.')
      return { k: 'dict', pairs, line: t.line }
    }
    if (t.t === '[') {
      const items: Expr[] = []
      if (!this.is(']')) {
        const e = this.expr()
        if (this.is('for')) {
          this.next()
          const names = this.loopNames()
          const iter = this.or()
          let cond: Expr | null = null
          if (this.is('if')) {
            this.next()
            cond = this.or()
          }
          this.expect(']')
          return { k: 'comp', e, names, iter, cond, line: t.line }
        }
        items.push(e)
        if (this.is(',')) this.next()
        else if (!this.is(']')) throw new PyParseError(this.peek().line, 'Missing a comma or ] in this list.')
      }
      while (!this.is(']')) {
        items.push(this.expr())
        if (this.is(',')) this.next()
        else break
      }
      this.expect(']')
      return { k: 'list', items }
    }
    if (t.k === 'nl' || t.k === 'eof') throw new PyParseError(t.line, 'This line ends too early.')
    throw new PyParseError(t.line, `Unexpected "${t.t}".`)
  }
}

/** Split the text of an f-string into plain text and {expression:format} parts. */
function fstringParts(s: string, line: number): (string | { e: Expr; spec: string })[] {
  const out: (string | { e: Expr; spec: string })[] = []
  let lit = ''
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if ((c === '{' || c === '}') && s[i + 1] === c) {
      lit += c
      i += 2
      continue
    }
    if (c === '}') throw new PyParseError(line, 'A } in an f-string has no { before it. Write }} for a plain }.')
    if (c !== '{') {
      lit += c
      i++
      continue
    }
    let depth = 0
    let j = i + 1
    let colon = -1
    let quote = ''
    for (; j < s.length; j++) {
      const d = s[j]
      if (quote) {
        if (d === quote) quote = ''
      } else if (d === '"' || d === "'") quote = d
      else if (d === '(' || d === '[' || d === '{') depth++
      else if (d === ')' || d === ']') depth--
      else if (d === '}') {
        if (depth === 0) break
        depth--
      } else if (d === ':' && depth === 0 && colon < 0) colon = j
    }
    if (j >= s.length) throw new PyParseError(line, 'An f-string has a { with no } to close it.')
    let code = s.slice(i + 1, colon < 0 ? j : colon)
    const spec = colon < 0 ? '' : s.slice(colon + 1, j)
    code = code.replace(/![rsa]$/, '').replace(/=$/, '')
    if (!code.trim()) throw new PyParseError(line, 'Empty {} in an f-string. Put a variable inside, like {temp}.')
    if (lit) out.push(lit)
    lit = ''
    const toks = tokenize(code.trim()).map((tk) => ({ ...tk, line }))
    const p = new Parser(toks)
    const e = p.expr()
    if (p.peek().k !== 'nl' && p.peek().k !== 'eof') throw new PyParseError(line, `Couldn’t read {${code}} in the f-string.`)
    out.push({ e, spec })
    i = j + 1
  }
  if (lit) out.push(lit)
  return out
}

/** Python's format mini-language, the common parts: fill/align, width, comma, precision, f d % e. */
export function formatSpec(v: number | string, spec: string, isFloatValue: boolean): string {
  const m = /^(?:(.)?([<>^]))?(0)?(\d*)(,)?(?:\.(\d+))?([fdeg%s])?$/.exec(spec)
  if (!m) return String(v)
  const [, fillCh, align, zero, width, comma, prec, type] = m
  let out: string
  if (typeof v === 'string') out = prec !== undefined ? v.slice(0, Number(prec)) : v
  else {
    const p = prec !== undefined ? Number(prec) : undefined
    if (type === 'f') out = v.toFixed(p ?? 6)
    else if (type === '%') out = `${(v * 100).toFixed(p ?? 6)}%`
    else if (type === 'e') out = v.toExponential(p ?? 6)
    else if (type === 'd') out = String(Math.trunc(v))
    else if (p !== undefined) out = String(Number(v.toPrecision(p)))
    else out = isFloatValue ? fmtFloat(v) : String(v)
    if (comma) {
      const [a, b] = out.split('.')
      out = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b !== undefined ? `.${b}` : '')
    }
  }
  const w = Number(width || 0)
  if (out.length < w) {
    const fill = zero && !align ? '0' : (fillCh ?? ' ')
    const pad = fill.repeat(w - out.length)
    const al = align ?? (typeof v === 'string' ? '<' : '>')
    if (zero && !align && /^-/.test(out)) out = `-${pad}${out.slice(1)}`
    else if (al === '<') out += pad
    else if (al === '^') out = pad.slice(0, Math.floor(pad.length / 2)) + out + pad.slice(Math.floor(pad.length / 2))
    else out = pad + out
  }
  return out
}

export type PyParseResult = { ok: true; program: Stmt[] } | { ok: false; error: PyError }

export function parsePython(src: string): PyParseResult {
  try {
    const program = new Parser(tokenize(src)).program()
    if (/^\s*void\s+(setup|loop)\s*\(/m.test(src)) throw new PyParseError(1, 'This looks like Arduino code. The Raspberry Pi runs Python.')
    return { ok: true, program }
  } catch (e) {
    if (e instanceof PyParseError) return { ok: false, error: { line: e.line, message: e.message } }
    throw e
  }
}

// ---------- Values ----------

interface PyFloat {
  t: 'float'
  v: number
}
interface PyList {
  t: 'list'
  items: Value[]
  tuple?: boolean
}
interface PyDict {
  t: 'dict'
  map: Map<string, [key: Value, value: Value]>
}
interface PyFunc {
  t: 'func'
  name: string
  params: { name: string; def?: Value }[]
  body: Stmt[]
  /** Names the function assigns to, and those it declared global. */
  locals: Set<string>
  globals: Set<string>
}
type NativeResult = Value | Generator<Yield, Value, unknown>
interface Native {
  t: 'native'
  name: string
  fn: (args: Value[], kw: Record<string, Value>, line: number) => NativeResult
}
interface PyObj {
  t: 'obj'
  cls: string
  get: (name: string, line: number) => Value | undefined
  set?: (name: string, v: Value, line: number) => boolean
}
type Value = number | string | boolean | null | PyFloat | PyList | PyDict | PyFunc | Native | PyObj

type Yield = { sleep: number } | { line: number } | { until: () => boolean }

class PyRuntimeError extends Error {
  line: number
  type: string
  constructor(line: number, type: string, message: string) {
    super(message)
    this.line = line
    this.type = type
  }
}
class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  v: Value
  constructor(v: Value) {
    this.v = v
  }
}

/** A running function's variables. */
class Scope extends Map<string, Value> {
  locals: Set<string>
  globals: Set<string>
  constructor(fn: Pick<PyFunc, 'locals' | 'globals'>) {
    super()
    this.locals = fn.locals
    this.globals = fn.globals
  }
}

/** Python decides which names belong to a function by looking for assignments anywhere in its body. */
function namesIn(body: Stmt[], locals = new Set<string>(), globals = new Set<string>()) {
  const add = (t: Target) => {
    if (t.k === 'name') locals.add(t.id)
    else if (t.k === 'many') t.items.forEach(add)
  }
  for (const s of body) {
    if (s.k === 'assign' || s.k === 'aug') add(s.target)
    else if (s.k === 'global') s.names.forEach((n) => globals.add(n))
    else if (s.k === 'def') locals.add(s.name)
    else if (s.k === 'if') {
      s.tests.forEach((t) => namesIn(t.body, locals, globals))
      if (s.else) namesIn(s.else, locals, globals)
    } else if (s.k === 'for' || s.k === 'while') {
      if (s.k === 'for') s.names.forEach((n) => locals.add(n))
      namesIn(s.body, locals, globals)
    } else if (s.k === 'try') {
      namesIn(s.body, locals, globals)
      s.handlers.forEach((h) => {
        if (h.as) locals.add(h.as)
        namesIn(h.body, locals, globals)
      })
      if (s.fin) namesIn(s.fin, locals, globals)
    }
  }
  globals.forEach((n) => locals.delete(n))
  return { locals, globals }
}

const list = (items: Value[], tuple?: boolean): PyList => ({ t: 'list', items, tuple })
const isDict = (v: Value): v is PyDict => typeof v === 'object' && v !== null && v.t === 'dict'
const isFloat = (v: Value): v is PyFloat => typeof v === 'object' && v !== null && (v as PyFloat).t === 'float'
const fl = (v: number): PyFloat => ({ t: 'float', v })

function typeName(v: Value): string {
  if (v === null) return 'NoneType'
  if (typeof v === 'boolean') return 'bool'
  if (typeof v === 'number') return 'int'
  if (typeof v === 'string') return 'str'
  if (isFloat(v)) return 'float'
  if (v.t === 'list') return v.tuple ? 'tuple' : 'list'
  if (v.t === 'dict') return 'dict'
  if (v.t === 'func' || v.t === 'native') return 'function'
  return v.cls
}

function num(v: Value, line: number): number {
  if (typeof v === 'number') return v
  if (typeof v === 'boolean') return v ? 1 : 0
  if (isFloat(v)) return v.v
  throw new PyRuntimeError(line, 'TypeError', `Expected a number but got ${typeName(v)}${typeof v === 'string' ? ` "${v}". Use int() or float() to turn text into a number` : ''}.`)
}

function truthy(v: Value): boolean {
  if (v === null || v === false || v === 0 || v === '') return false
  if (isFloat(v)) return v.v !== 0
  if (typeof v === 'object' && v.t === 'list') return v.items.length > 0
  if (isDict(v)) return v.map.size > 0
  return true
}

function fmtFloat(v: number) {
  if (Number.isInteger(v) && Math.abs(v) < 1e16) return `${v}.0`
  return String(v)
}

export function pyStr(v: Value, repr = false): string {
  if (v === null) return 'None'
  if (v === true) return 'True'
  if (v === false) return 'False'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'string') return repr ? `'${v}'` : v
  if (isFloat(v)) return fmtFloat(v.v)
  if (v.t === 'list') {
    const inside = v.items.map((x) => pyStr(x, true)).join(', ')
    return v.tuple ? `(${inside}${v.items.length === 1 ? ',' : ''})` : `[${inside}]`
  }
  if (v.t === 'dict') return `{${[...v.map.values()].map(([k, x]) => `${pyStr(k, true)}: ${pyStr(x, true)}`).join(', ')}}`
  if (v.t === 'func') return `<function ${v.name}>`
  if (v.t === 'native') return `<built-in function ${v.name}>`
  if (v.cls === 'exception') return String(v.get('message', 0) ?? '')
  return `<${v.cls} object>`
}

function eq(a: Value, b: Value): boolean {
  const an = typeof a === 'number' || typeof a === 'boolean' || isFloat(a)
  const bn = typeof b === 'number' || typeof b === 'boolean' || isFloat(b)
  if (an && bn) return num(a, 0) === num(b, 0)
  if (typeof a === 'object' && a?.t === 'list' && typeof b === 'object' && b?.t === 'list') return !a.tuple === !b.tuple && a.items.length === b.items.length && a.items.every((x, i) => eq(x, b.items[i]))
  if (isDict(a) && isDict(b)) return a.map.size === b.map.size && [...a.map].every(([k, [, x]]) => b.map.has(k) && eq(x, b.map.get(k)![1]))
  return a === b
}

/** The text a dictionary files a key under. 1, 1.0 and True are the same key, as in Python. */
function keyOf(v: Value, line: number): string {
  if (typeof v === 'string') return `s${v}`
  if (v === null) return 'None'
  if (typeof v === 'number' || typeof v === 'boolean' || isFloat(v)) return `n${num(v, line)}`
  if (v.t === 'list' && v.tuple) return `t${v.items.map((x) => keyOf(x, line)).join('|')}`
  throw new PyRuntimeError(line, 'TypeError', `A ${typeName(v)} can’t be a dictionary key. Use text or a number.`)
}

/** Python rounds halves to the nearest even number: round(2.5) is 2. */
function roundHalfEven(v: number) {
  const down = Math.floor(v)
  return v - down === 0.5 ? (down % 2 === 0 ? down : down + 1) : Math.round(v)
}

// ---------- Raspberry Pi pins ----------

/** Physical header pin (1–40) → BCM GPIO number, for GPIO.setmode(GPIO.BOARD). */
export const PHYSICAL_TO_BCM: Record<number, number> = {
  3: 2, 5: 3, 7: 4, 8: 14, 10: 15, 11: 17, 12: 18, 13: 27, 15: 22, 16: 23, 18: 24, 19: 10, 21: 9, 22: 25, 23: 11, 24: 8, 26: 7, 27: 0, 28: 1, 29: 5, 31: 6, 32: 12, 33: 13, 35: 19, 36: 16, 37: 26, 38: 20, 40: 21,
}

export interface PyCallbacks {
  /** Output pins by BCM number. */
  onPins: (pins: Record<number, PinState>) => void
  onLine?: (line: number) => void
  /** Text from print(). */
  onOutput?: (text: string) => void
  onWarning?: (message: string) => void
  onError?: (e: PyError) => void
  /** Voltage on an input pin from the circuit: 1, 0, or null when nothing drives it. */
  readInput?: (bcm: number) => 0 | 1 | null
  /** Next complete line from the serial port, or null if none has arrived yet. */
  readSerialLine?: () => string | null
  /** Called when the script finishes (not when it is stopped). */
  onDone?: () => void
  /** Is a device answering at this I2C address? Without this callback, every device is there. */
  i2c?: (address: number) => boolean
  /** What a BME280 measures. */
  readEnv?: () => EnvReading
  /** A Flask app started (true) or the script ended (false). */
  onServing?: (serving: boolean) => void
  /** The next line typed for input(), or null while waiting. Without this callback input() is an error. */
  readLine?: () => string | null
  /** Replaces real time, to run a script instantly. */
  clock?: Clock
  /** How many lines may run before 10 ms pass, for a loop with no sleep. */
  slice?: number
}

/** A page fetched from a Flask app running in the simulator. */
export interface WebResponse {
  status: number
  body: string
}

export interface PyRunner {
  stop: () => void
  /** Ask the running Flask app for a page, like a browser would. Null if no app is running. */
  request: (path: string) => Promise<WebResponse> | null
}

interface Thread {
  gen: Generator<Yield, unknown, unknown>
  wake: number
  until?: () => boolean
  owner?: object // an LED's blink thread belongs to that LED
}

// ---------- Running ----------

export function runPython(program: Stmt[], cb: PyCallbacks): PyRunner {
  const pins: Record<number, PinState> = {}
  const warned = new Set<string>()
  const globals = new Map<string, Value>()
  const threads: Thread[] = []
  const watchers: (() => void)[] = [] // run every tick: button edge detection
  let stopped = false
  let timer: number | undefined
  const clock = cb.clock ?? REAL_TIME
  const now = clock.now

  const warn = (key: string, msg: string) => {
    if (warned.has(key)) return
    warned.add(key)
    cb.onWarning?.(msg)
  }
  const emitPins = () => cb.onPins({ ...pins })
  const err = (line: number, type: string, msg: string) => new PyRuntimeError(line, type, msg)

  // ----- pins -----
  const claimed = new Map<number, string>()
  const checkPin = (pin: Value, line: number, what: string) => {
    const n = num(pin, line)
    if (!Number.isInteger(n) || n < 0 || n > 27) throw err(line, 'ValueError', `GPIO${n} doesn’t exist. The Pi’s GPIO numbers go from 0 to 27 (these are BCM numbers, not header pin positions).`)
    if (claimed.has(n) && claimed.get(n) !== what) throw err(line, 'GPIOPinInUse', `GPIO${n} is already used by ${claimed.get(n)}.`)
    claimed.set(n, what)
    return n
  }
  const readPin = (pin: number, pull: 'up' | 'down' | 'none') => {
    const v = cb.readInput?.(pin) ?? null
    if (v !== null) return v
    if (pull === 'up') return 1
    if (pull === 'down') return 0
    warn(`float${pin}`, `GPIO${pin} isn’t connected to anything definite, so it floats and reads at random. Use a pull-up or pull-down.`)
    return Math.random() < 0.5 ? 0 : 1
  }
  const setOut = (pin: number, high: boolean, pwm?: number) => {
    pins[pin] = { mode: 'OUTPUT', high, pwm }
    emitPins()
  }

  const native = (name: string, fn: Native['fn']): Native => ({ t: 'native', name, fn })
  const spawn = (gen: Generator<Yield, unknown, unknown>, owner?: object) => threads.push({ gen, wake: 0, owner })
  const cancelOwned = (owner: object) => {
    for (let i = threads.length - 1; i >= 0; i--) if (threads[i].owner === owner) threads.splice(i, 1)
  }
  /** Call a Python value (function, native, bound method) from native code, as a new thread. */
  const spawnCall = (f: Value, line: number) => {
    spawn(
      (function* () {
        yield* callValue(f, [], {}, line)
      })(),
    )
  }

  // ----- gpiozero -----
  function outputDevice(cls: string, pin: number, pwmCapable: boolean): PyObj {
    let value = 0
    const self: PyObj = {
      t: 'obj',
      cls,
      get: (name, line) => {
        switch (name) {
          case 'on': return native('on', () => (cancelOwned(self), apply(1), null))
          case 'off': return native('off', () => (cancelOwned(self), apply(0), null))
          case 'toggle': return native('toggle', () => (cancelOwned(self), apply(value > 0 ? 0 : 1), null))
          case 'close': return native('close', () => (cancelOwned(self), apply(0), claimed.delete(pin), null))
          case 'blink':
          case 'beep':
            return native(name, (args, kw) => {
              const on = num(kw.on_time ?? args[0] ?? (name === 'beep' ? 1 : 1), line)
              const off = num(kw.off_time ?? args[1] ?? 1, line)
              const n = kw.n ?? args[2] ?? null
              cancelOwned(self)
              const times = n === null ? Infinity : num(n, line)
              const gen = (function* (): Generator<Yield, Value, unknown> {
                for (let i = 0; i < times; i++) {
                  apply(1)
                  yield { sleep: on * 1000 }
                  apply(0)
                  yield { sleep: off * 1000 }
                }
                return null
              })()
              const background = kw.background === undefined ? true : truthy(kw.background)
              if (background) {
                spawn(gen, self)
                return null
              }
              return gen
            })
          case 'pulse':
            if (!pwmCapable) return undefined
            return native('pulse', (args, kw) => {
              const fadeIn = num(kw.fade_in_time ?? args[0] ?? 1, line)
              const fadeOut = num(kw.fade_out_time ?? args[1] ?? 1, line)
              cancelOwned(self)
              spawn(
                (function* () {
                  for (;;) {
                    for (let i = 0; i <= 20; i++) {
                      apply(i / 20)
                      yield { sleep: (fadeIn * 1000) / 20 }
                    }
                    for (let i = 20; i >= 0; i--) {
                      apply(i / 20)
                      yield { sleep: (fadeOut * 1000) / 20 }
                    }
                  }
                })(),
                self,
              )
              return null
            })
          case 'value': return pwmCapable ? fl(value) : value
          case 'is_lit':
          case 'is_active': return value > 0
          case 'pin': return pin
        }
        return undefined
      },
      set: (name, v, line) => {
        if (name !== 'value') return false
        const n = num(v, line)
        if (n < 0 || n > 1) throw err(line, 'ValueError', `${cls}.value must be between 0 and 1, not ${pyStr(v)}.`)
        cancelOwned(self)
        apply(pwmCapable ? n : n >= 0.5 ? 1 : 0)
        return true
      },
    }
    const apply = (v: number) => {
      value = v
      if (pwmCapable && v > 0 && v < 1) setOut(pin, true, Math.round(v * 255))
      else setOut(pin, v > 0)
    }
    apply(0)
    return self
  }

  function button(pin: number, pullUp: boolean): PyObj {
    let whenPressed: Value = null
    let whenReleased: Value = null
    const pressed = () => {
      const v = readPin(pin, pullUp ? 'up' : 'down')
      return pullUp ? v === 0 : v === 1
    }
    const orTimeout = (test: () => boolean, args: Value[], kw: Record<string, Value>) => {
      const limit = kw.timeout ?? args[0] ?? null
      if (limit === null) return test
      const end = now() + num(limit, 0) * 1000
      return () => test() || now() >= end
    }
    let last = pressed()
    watchers.push(() => {
      const p = pressed()
      if (p !== last) {
        last = p
        const f = p ? whenPressed : whenReleased
        if (f !== null) spawnCall(f, 0)
      }
    })
    const self: PyObj = {
      t: 'obj',
      cls: 'Button',
      get: (name) => {
        switch (name) {
          case 'is_pressed':
          case 'is_active':
          case 'value': return name === 'value' ? (pressed() ? 1 : 0) : pressed()
          case 'wait_for_press':
          case 'wait_for_active':
            return native(name, function* (args, kw) {
              yield { until: orTimeout(pressed, args, kw) }
              return pressed()
            })
          case 'wait_for_release':
          case 'wait_for_inactive':
            return native(name, function* (args, kw) {
              yield { until: orTimeout(() => !pressed(), args, kw) }
              return !pressed()
            })
          case 'when_pressed': return whenPressed
          case 'when_released': return whenReleased
          case 'pin': return pin
        }
        return undefined
      },
      set: (name, v) => {
        if (name === 'when_pressed') whenPressed = v
        else if (name === 'when_released') whenReleased = v
        else return false
        return true
      },
    }
    return self
  }

  const gpiozero: Record<string, Value> = {
    LED: native('LED', (args, kw, line) => outputDevice('LED', checkPin(kw.pin ?? args[0], line, 'an LED'), false)),
    PWMLED: native('PWMLED', (args, kw, line) => outputDevice('PWMLED', checkPin(kw.pin ?? args[0], line, 'a PWMLED'), true)),
    Buzzer: native('Buzzer', (args, kw, line) => outputDevice('Buzzer', checkPin(kw.pin ?? args[0], line, 'a Buzzer'), false)),
    OutputDevice: native('OutputDevice', (args, kw, line) => outputDevice('OutputDevice', checkPin(kw.pin ?? args[0], line, 'an OutputDevice'), false)),
    Button: native('Button', (args, kw, line) => {
      const pin = checkPin(kw.pin ?? args[0], line, 'a Button')
      return button(pin, kw.pull_up === undefined ? true : truthy(kw.pull_up))
    }),
  }

  // ----- RPi.GPIO -----
  let gpioMode: 'BCM' | 'BOARD' | null = null
  const pulls = new Map<number, 'up' | 'down' | 'none'>()
  const gpioPin = (v: Value, line: number) => {
    const n = num(v, line)
    if (!gpioMode) throw err(line, 'RuntimeError', 'Call GPIO.setmode(GPIO.BCM) before using any pins.')
    if (gpioMode === 'BOARD') {
      const bcm = PHYSICAL_TO_BCM[n]
      if (bcm === undefined) throw err(line, 'ValueError', `Header pin ${n} isn’t a GPIO pin (it’s power, ground or doesn’t exist).`)
      return bcm
    }
    if (n < 0 || n > 27) throw err(line, 'ValueError', `GPIO${n} doesn’t exist. BCM numbers go from 0 to 27.`)
    return n
  }
  const GPIO_CONST: Record<string, Value> = { BCM: 'BCM', BOARD: 'BOARD', OUT: 'OUT', IN: 'IN', HIGH: 1, LOW: 0, PUD_UP: 'PUD_UP', PUD_DOWN: 'PUD_DOWN', PUD_OFF: 'PUD_OFF' }
  const gpioModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (name) => {
      if (name in GPIO_CONST) return GPIO_CONST[name]
      switch (name) {
        case 'setmode': return native('setmode', (args) => ((gpioMode = args[0] === 'BOARD' ? 'BOARD' : 'BCM'), null))
        case 'setwarnings': return native('setwarnings', () => null)
        case 'cleanup': return native('cleanup', () => {
          for (const k of Object.keys(pins)) delete pins[Number(k)]
          emitPins()
          return null
        })
        case 'setup':
          return native('setup', (args, kw, line) => {
            const pin = gpioPin(args[0], line)
            const dir = args[1]
            if (dir === 'OUT') setOut(pin, num(kw.initial ?? 0, line) > 0)
            else if (dir === 'IN') {
              const pud = kw.pull_up_down ?? args[2] ?? 'PUD_OFF'
              pulls.set(pin, pud === 'PUD_UP' ? 'up' : pud === 'PUD_DOWN' ? 'down' : 'none')
              delete pins[pin]
              emitPins()
            } else throw err(line, 'ValueError', 'GPIO.setup needs GPIO.OUT or GPIO.IN.')
            return null
          })
        case 'output':
          return native('output', (args, _kw, line) => {
            const pin = gpioPin(args[0], line)
            if (pins[pin]?.mode !== 'OUTPUT') throw err(line, 'RuntimeError', `GPIO${pin} hasn’t been set up as an output. Call GPIO.setup(${pin}, GPIO.OUT) first.`)
            setOut(pin, truthy(args[1]))
            return null
          })
        case 'input':
          return native('input', (args, _kw, line) => {
            const pin = gpioPin(args[0], line)
            if (pins[pin]?.mode === 'OUTPUT') return pins[pin].high ? 1 : 0
            if (!pulls.has(pin)) throw err(line, 'RuntimeError', `GPIO${pin} hasn’t been set up. Call GPIO.setup(${pin}, GPIO.IN, pull_up_down=GPIO.PUD_UP) first.`)
            return readPin(pin, pulls.get(pin)!)
          })
        case 'PWM':
          return native('PWM', (args, _kw, line) => {
            const pin = gpioPin(args[0], line)
            let duty = 0
            const pwmObj: PyObj = {
              t: 'obj',
              cls: 'PWM',
              get: (n) => {
                const setDuty = (v: Value, l: number) => {
                  duty = Math.max(0, Math.min(100, num(v, l)))
                  setOut(pin, duty > 0, duty > 0 && duty < 100 ? Math.round((duty / 100) * 255) : undefined)
                  return null
                }
                if (n === 'start' || n === 'ChangeDutyCycle') return native(n, (a, _k, l) => setDuty(a[0], l))
                if (n === 'stop') return native('stop', () => (setOut(pin, false), null))
                if (n === 'ChangeFrequency') return native(n, () => null)
                if (n === 'duty') return duty
                return undefined
              },
            }
            return pwmObj
          })
      }
      return undefined
    },
  }

  // ----- serial -----
  const serialModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (name) => {
      if (name !== 'Serial') return undefined
      return native('Serial', () => {
        const port: PyObj = {
          t: 'obj',
          cls: 'Serial',
          get: (n) => {
            if (n === 'readline')
              return native('readline', function* () {
                let line: string | null = null
                yield {
                  until: () => {
                    line = cb.readSerialLine?.() ?? null
                    return line !== null
                  },
                }
                return `${line}\n`
              })
            if (n === 'reset_input_buffer' || n === 'flush' || n === 'close') return native(n, () => null)
            if (n === 'write') return native('write', () => null)
            if (n === 'in_waiting') return 0
            return undefined
          },
        }
        return port
      })
    },
  }

  const timeModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (name) => {
      if (name === 'sleep') return BUILTINS.sleep
      if (name === 'time') return native('time', () => fl(now() / 1000))
      if (name === 'monotonic' || name === 'perf_counter') return native(name, () => fl(now() / 1000))
      if (name === 'strftime')
        return native('strftime', (a) => {
          const d = new Date()
          const p2 = (x: number) => String(x).padStart(2, '0')
          const map: Record<string, string> = { H: p2(d.getHours()), M: p2(d.getMinutes()), S: p2(d.getSeconds()), d: p2(d.getDate()), m: p2(d.getMonth() + 1), Y: String(d.getFullYear()), y: p2(d.getFullYear() % 100), '%': '%' }
          return pyStr(a[0] ?? '').replace(/%([HMSdmYy%])/g, (_, k: string) => map[k])
        })
      return undefined
    },
  }
  const pause = native('pause', function* () {
    yield { until: () => false }
    return null
  })
  const signalModule: PyObj = { t: 'obj', cls: 'module', get: (n) => (n === 'pause' ? pause : undefined) }
  const gpiozeroModule: PyObj = { t: 'obj', cls: 'module', get: (n) => gpiozero[n] }
  const randomModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (n) => {
      if (n === 'randint') return native('randint', (a, _k, l) => num(a[0], l) + Math.floor(Math.random() * (num(a[1], l) - num(a[0], l) + 1)))
      if (n === 'uniform') return native('uniform', (a, _k, l) => fl(num(a[0], l) + Math.random() * (num(a[1], l) - num(a[0], l))))
      if (n === 'random') return native('random', () => fl(Math.random()))
      if (n === 'choice') return native('choice', (a, _k, l) => {
        const xs = a[0]
        if (typeof xs !== 'object' || xs === null || xs.t !== 'list' || !xs.items.length) throw err(l, 'TypeError', 'random.choice needs a list with something in it.')
        return xs.items[Math.floor(Math.random() * xs.items.length)]
      })
      return undefined
    },
  }
  // ----- I2C: board, busio and a BME280 -----
  const i2cBus = (): PyObj => ({ t: 'obj', cls: 'I2C', get: (n) => (n === 'deinit' ? native('deinit', () => null) : undefined) })
  const boardModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (n) => {
      if (n === 'I2C') return native('I2C', () => i2cBus())
      if (n === 'SCL' || n === 'SDA') return n
      if (/^D\d+$/.test(n)) return n
      return undefined
    },
  }
  const busioModule: PyObj = { t: 'obj', cls: 'module', get: (n) => (n === 'I2C' ? native('I2C', () => i2cBus()) : undefined) }
  const hex = (n: number) => `0x${n.toString(16)}`
  const bmeClass = native('Adafruit_BME280_I2C', (args, kw, line) => {
    const bus = args[0]
    if (typeof bus !== 'object' || bus === null || bus.t !== 'obj' || bus.cls !== 'I2C') throw err(line, 'TypeError', 'Pass the I2C bus first: Adafruit_BME280_I2C(board.I2C(), address=0x76)')
    const address = toInt(kw.address ?? args[1] ?? 0x77, line)
    if (!(cb.i2c?.(address) ?? true)) {
      const hint = address === 0x77 && (cb.i2c?.(0x76) ?? false) ? ' The library looks at 0x77 by default, but this board is at 0x76: add address=0x76.' : ' Check SDA is on GPIO2 (pin 3), SCL on GPIO3 (pin 5), and VIN and GND are connected. Is I2C turned on in raspi-config?'
      throw err(line, 'ValueError', `No I2C device at address: ${hex(address)}.${hint}`)
    }
    let seaLevel = 1013.25
    const env = () => cb.readEnv?.() ?? DEFAULT_ENV
    return {
      t: 'obj',
      cls: 'Adafruit_BME280_I2C',
      get: (n) => {
        if (n === 'temperature') return fl(env().temperature)
        if (n === 'relative_humidity' || n === 'humidity') return fl(env().humidity)
        if (n === 'pressure') return fl(env().pressure / 100)
        if (n === 'altitude') return fl(44330 * (1 - (env().pressure / 100 / seaLevel) ** 0.1903))
        if (n === 'sea_level_pressure') return fl(seaLevel)
        return undefined
      },
      set: (n, v, l) => {
        if (n !== 'sea_level_pressure') return false
        seaLevel = num(v, l)
        return true
      },
    } satisfies PyObj
  })
  const bmeModule: PyObj = { t: 'obj', cls: 'module', get: (n) => (n === 'Adafruit_BME280_I2C' ? bmeClass : n === 'basic' ? bmeModule : undefined) }

  // ----- Flask -----
  let app: { routes: Map<string, Value> } | null = null
  const flaskModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (n) => {
      if (n === 'Flask') {
        return native('Flask', () => {
          const routes = new Map<string, Value>()
          const self = { routes }
          return {
            t: 'obj',
            cls: 'Flask',
            get: (m) => {
              if (m === 'route')
                return native('route', (a, _k, line) => {
                  const path = a[0]
                  if (typeof path !== 'string' || !path.startsWith('/')) throw err(line, 'ValueError', 'A route is a path that starts with /, like @app.route("/").')
                  return native('decorator', (f) => {
                    routes.set(path, f[0])
                    return f[0]
                  })
                })
              if (m === 'run')
                return native('run', function* (_a, kw, line) {
                  if (!routes.size) warn('noroutes', 'The app has no pages yet. Add one with @app.route("/") above a function.')
                  const port = kw.port !== undefined ? toInt(kw.port, line) : 5000
                  const host = kw.host !== undefined ? pyStr(kw.host) : '127.0.0.1'
                  cb.onOutput?.(` * Serving Flask app '__main__'\n * Running on http://${host === '0.0.0.0' ? 'raspberrypi.local' : host}:${port}\nPress CTRL+C to quit\n`)
                  if (host !== '0.0.0.0') warn('host', 'With the default host, only the Pi itself can open the page. Use app.run(host="0.0.0.0") so other devices on your network can see it.')
                  app = self
                  cb.onServing?.(true)
                  yield { until: () => false }
                  return null
                })
              return undefined
            },
          } satisfies PyObj
        })
      }
      if (n === 'jsonify') return native('jsonify', (a) => pyStr(a[0] ?? null))
      return undefined
    },
  }

  const statisticsModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (n) => (n === 'mean' ? native('mean', (a, _k, l) => {
      const xs = a[0]
      if (typeof xs !== 'object' || xs === null || xs.t !== 'list' || !xs.items.length) throw err(l, 'StatisticsError', 'mean() needs a list with at least one number in it.')
      const m = xs.items.reduce<number>((sum, x) => sum + num(x, l), 0) / xs.items.length
      return Number.isInteger(m) && !xs.items.some(isFloat) ? m : fl(m)
    }) : undefined),
  }
  const MATHS: Record<string, [inputs: number, run: (...x: number[]) => number]> = {
    sqrt: [1, Math.sqrt], sin: [1, Math.sin], cos: [1, Math.cos], tan: [1, Math.tan], atan2: [2, Math.atan2], hypot: [2, Math.hypot],
    radians: [1, x => x * Math.PI / 180], degrees: [1, x => x * 180 / Math.PI], floor: [1, Math.floor], ceil: [1, Math.ceil], log10: [1, Math.log10],
  }
  const mathModule: PyObj = {
    t: 'obj',
    cls: 'module',
    get: (n) => {
      if (n === 'pi') return fl(Math.PI)
      if (!Object.hasOwn(MATHS, n)) return undefined
      const [inputs, run] = MATHS[n]
      return native(n, (a, _k, l) => {
        if (a.length !== inputs) throw err(l, 'TypeError', `math.${n}() needs ${inputs === 1 ? 'one number' : 'two numbers'}, and got ${a.length}.`)
        const v = run(...a.map(x => num(x, l)))
        if (!Number.isFinite(v)) throw err(l, 'ValueError', `math.${n}() can’t work with that number.`)
        return n === 'floor' || n === 'ceil' ? v : fl(v)
      })
    },
  }
  const MODULES: Record<string, PyObj> = { math: mathModule, gpiozero: gpiozeroModule, time: timeModule, signal: signalModule, 'RPi.GPIO': gpioModule, serial: serialModule, random: randomModule, statistics: statisticsModule, board: boardModule, busio: busioModule, adafruit_bme280: bmeModule, 'adafruit_bme280.basic': bmeModule, flask: flaskModule }

  // ----- builtins -----
  const toInt = (v: Value, line: number): number => {
    if (typeof v === 'string') {
      const s = v.trim()
      if (!/^[-+]?\d+$/.test(s)) throw err(line, 'ValueError', `int() can’t turn "${v}" into a whole number.`)
      return parseInt(s, 10)
    }
    return Math.trunc(num(v, line))
  }
  const toFloat = (v: Value, line: number): number => {
    if (typeof v === 'string') {
      const s = v.trim()
      if (s === '' || isNaN(Number(s))) throw err(line, 'ValueError', `float() can’t turn "${v}" into a number.`)
      return Number(s)
    }
    return num(v, line)
  }
  /** min(a, b) or min(a_list): the values to compare. */
  const items = (args: Value[], fn: string, line: number, emptyOk = false): Value[] => {
    const one = args.length === 1 ? args[0] : null
    const xs = typeof one === 'object' && one !== null && one.t === 'list' ? one.items : args
    if (!xs.length && !emptyOk) throw err(line, 'ValueError', `${fn}() got an empty list.`)
    return xs
  }
  /** Everything a for loop would visit. */
  const iterate = (v: Value, line: number): Value[] => {
    if (typeof v === 'string') return [...v]
    if (typeof v === 'object' && v?.t === 'list') return v.items
    if (isDict(v)) return [...v.map.values()].map(([k]) => k)
    throw err(line, 'TypeError', `Can’t loop over ${typeName(v)}. Use range(), e.g. for i in range(10):`)
  }
  const sortValues = (xs: Value[], reverse: Value | undefined, line: number) => {
    const out = [...xs].sort((a, b) => (compare('<', a, b, line) ? -1 : compare('<', b, a, line) ? 1 : 0))
    return reverse !== undefined && truthy(reverse) ? out.reverse() : out
  }
  const exception = (type: string, message: string): PyObj => ({ t: 'obj', cls: 'exception', get: (n) => (n === 'message' ? message : n === 'type' ? type : undefined) })
  const BUILTINS: Record<string, Value> = {
    ...Object.fromEntries(['Exception', 'ValueError', 'TypeError', 'IndexError', 'KeyError', 'ZeroDivisionError', 'RuntimeError'].map((type) => [type, native(type, (args) => exception(type, args[0] === undefined ? '' : pyStr(args[0])))])),
    print: native('print', (args, kw) => {
      const sep = kw.sep !== undefined ? pyStr(kw.sep) : ' '
      const end = kw.end !== undefined ? pyStr(kw.end) : '\n'
      cb.onOutput?.(args.map((a) => pyStr(a)).join(sep) + end)
      return null
    }),
    sleep: native('sleep', function* (args, _kw, line) {
      const s = num(args[0] ?? 0, line)
      if (s < 0) throw err(line, 'ValueError', 'sleep() needs a positive number of seconds.')
      yield { sleep: s * 1000 }
      return null
    }),
    range: native('range', (args, _kw, line) => {
      const n = args.map((a) => toInt(a, line))
      const [start, stop, step] = n.length === 1 ? [0, n[0], 1] : [n[0], n[1], n[2] ?? 1]
      if (step === 0) throw err(line, 'ValueError', 'range() step can’t be 0.')
      const items: Value[] = []
      for (let i = start; step > 0 ? i < stop : i > stop; i += step) {
        items.push(i)
        if (items.length > 100000) throw err(line, 'ValueError', 'That range is too big for the simulator.')
      }
      return { t: 'list', items }
    }),
    len: native('len', (args, _kw, line) => {
      const v = args[0]
      if (typeof v === 'string') return v.length
      if (typeof v === 'object' && v !== null && v.t === 'list') return v.items.length
      if (isDict(v)) return v.map.size
      throw err(line, 'TypeError', `${typeName(v)} has no length.`)
    }),
    int: native('int', (args, _kw, line) => toInt(args[0] ?? 0, line)),
    float: native('float', (args, _kw, line) => fl(toFloat(args[0] ?? 0, line))),
    str: native('str', (args) => pyStr(args[0] ?? '')),
    bool: native('bool', (args) => truthy(args[0] ?? false)),
    abs: native('abs', (args, _kw, line) => (isFloat(args[0]) ? fl(Math.abs(args[0].v)) : Math.abs(num(args[0], line)))),
    round: native('round', (args, _kw, line) => {
      const v = num(args[0], line)
      if (args[1] === undefined) return roundHalfEven(v)
      const d = toInt(args[1], line)
      return fl(Math.round(v * 10 ** d) / 10 ** d)
    }),
    min: native('min', (args, _kw, line) => items(args, 'min', line).reduce((a, b) => (num(b, line) < num(a, line) ? b : a))),
    max: native('max', (args, _kw, line) => items(args, 'max', line).reduce((a, b) => (num(b, line) > num(a, line) ? b : a))),
    sum: native('sum', (args, _kw, line) => {
      const xs = items(args, 'sum', line, true)
      const total = xs.reduce<number>((t, x) => t + num(x, line), 0)
      return xs.some(isFloat) ? fl(total) : total
    }),
    __name__: '__main__',
    input: native('input', function* (args, _k, line) {
      if (!cb.readLine) throw err(line, 'RuntimeError', 'input() needs a keyboard on the Pi. The simulator can’t type for you here, so set the value in the code instead.')
      if (args[0] !== undefined) cb.onOutput?.(pyStr(args[0]))
      let typed: string | null = null
      yield { until: () => (typed = cb.readLine!()) !== null }
      return typed
    }),
    list: native('list', (args, _k, line) => list(args[0] === undefined ? [] : [...iterate(args[0], line)])),
    tuple: native('tuple', (args, _k, line) => list(args[0] === undefined ? [] : [...iterate(args[0], line)], true)),
    dict: native('dict', (args, kw, line) => {
      const d: PyDict = { t: 'dict', map: new Map(isDict(args[0]) ? args[0].map : []) }
      for (const [k, v] of Object.entries(kw)) d.map.set(keyOf(k, line), [k, v])
      return d
    }),
    sorted: native('sorted', (args, kw, line) => list(sortValues(iterate(args[0], line), kw.reverse, line))),
    reversed: native('reversed', (args, _k, line) => list([...iterate(args[0], line)].reverse())),
    enumerate: native('enumerate', (args, kw, line) => {
      const first = toInt(kw.start ?? args[1] ?? 0, line)
      return list(iterate(args[0], line).map((x, i) => list([first + i, x], true)))
    }),
    zip: native('zip', (args, _k, line) => {
      const all = args.map((a) => iterate(a, line))
      return list(Array.from({ length: Math.min(...all.map((a) => a.length)) }, (_, i) => list(all.map((a) => a[i]), true)))
    }),
    type: native('type', (args) => ({ t: 'obj', cls: 'exception', get: (n) => (n === 'message' ? `<class '${typeName(args[0])}'>` : n === '__name__' ? typeName(args[0]) : undefined) })),
    ord: native('ord', (args) => pyStr(args[0]).codePointAt(0) ?? 0),
    chr: native('chr', (args, _k, line) => String.fromCodePoint(toInt(args[0], line))),
  }

  // ----- evaluation -----
  const lookup = (scope: Scope | null, id: string, line: number): Value => {
    if (scope?.has(id)) return scope.get(id)!
    if (scope?.locals.has(id)) throw err(line, 'UnboundLocalError', globals.has(id)
      ? `This function changes ${id}, so Python treats ${id} as a new variable that has no value yet. Pass it in as an input, or add "global ${id}" at the top of the function.`
      : `${id} is used before it has a value.`)
    if (globals.has(id)) return globals.get(id)!
    if (id in BUILTINS) return BUILTINS[id]
    const known = [...(scope?.keys() ?? []), ...globals.keys(), ...Object.keys(BUILTINS)]
    const near = known.find((k) => k.toLowerCase() === id.toLowerCase())
    if (near) throw err(line, 'NameError', `name '${id}' is not defined. Did you mean "${near}"? Capital letters matter in Python.`)
    if (id in gpiozero) throw err(line, 'NameError', `name '${id}' is not defined. Add this line at the top: from gpiozero import ${id}`)
    if (id === 'sleep') throw err(line, 'NameError', "name 'sleep' is not defined. Add this line at the top: from time import sleep")
    if (id === 'GPIO') throw err(line, 'NameError', "name 'GPIO' is not defined. Add this line at the top: import RPi.GPIO as GPIO")
    throw err(line, 'NameError', `name '${id}' is not defined. Create it first, e.g. ${id} = 0`)
  }

  function formatValue(v: Value, spec: string, line: number): string {
    if (!spec) return pyStr(v)
    if (typeof v === 'string') return formatSpec(v, spec, false)
    if (typeof v === 'number' || typeof v === 'boolean' || isFloat(v)) {
      if (/d$/.test(spec) && isFloat(v)) throw err(line, 'ValueError', `Format code "d" is for whole numbers, but this is a float. Use :.0f, or int() first.`)
      return formatSpec(num(v, line), spec, isFloat(v))
    }
    return formatSpec(pyStr(v), spec, false)
  }

  function getAttr(obj: Value, name: string, line: number): Value {
    if (typeof obj === 'string') {
      const s = obj
      const m: Record<string, () => Value> = {
        strip: () => s.trim(),
        title: () => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()),
        capitalize: () => s.slice(0, 1).toUpperCase() + s.slice(1).toLowerCase(),
        isdigit: () => /^\d+$/.test(s),
        lower: () => s.toLowerCase(),
        upper: () => s.toUpperCase(),
        decode: () => s,
        encode: () => s,
      }
      if (m[name]) return native(name, () => m[name]())
      if (name === 'split')
        return native('split', (a) => ({ t: 'list', items: (a[0] === undefined ? s.trim().split(/\s+/).filter(Boolean) : s.split(pyStr(a[0]))) as Value[] }))
      if (name === 'join') return native(name, (a, _k, ln) => iterate(a[0], ln).map((x) => {
        if (typeof x !== 'string') throw err(ln, 'TypeError', `join() only joins text, but the list has a ${typeName(x)} in it. Use str() on each item first.`)
        return x
      }).join(s))
      if (name === 'count') return native(name, (a) => (a[0] === '' ? s.length + 1 : s.split(pyStr(a[0])).length - 1))
      if (name === 'find') return native(name, (a) => s.indexOf(pyStr(a[0])))
      if (name === 'startswith') return native(name, (a) => s.startsWith(pyStr(a[0])))
      if (name === 'endswith') return native(name, (a) => s.endsWith(pyStr(a[0])))
      if (name === 'replace') return native(name, (a) => s.split(pyStr(a[0])).join(pyStr(a[1])))
      if (name === 'format')
        return native('format', (a, _k, ln) => {
          let n = 0
          return s.replace(/\{\{|\}\}|\{(\d*)(?::([^}]*))?\}/g, (whole, idx: string | undefined, spec: string | undefined) => {
            if (whole === '{{') return '{'
            if (whole === '}}') return '}'
            const v = a[idx ? Number(idx) : n++]
            if (v === undefined) throw err(ln, 'IndexError', 'format() has more {} than values.')
            return formatValue(v, spec ?? '', ln)
          })
        })
    }
    if (typeof obj === 'object' && obj !== null && obj.t === 'list') {
      const l = obj
      const where = (v: Value, ln: number) => {
        const i = l.items.findIndex((x) => eq(x, v))
        if (i < 0) throw err(ln, 'ValueError', `${pyStr(v, true)} is not in the list.`)
        return i
      }
      if (name === 'index') return native(name, (a, _k, ln) => where(a[0], ln))
      if (name === 'count') return native(name, (a) => l.items.filter((x) => eq(x, a[0])).length)
      if (l.tuple) throw err(line, 'AttributeError', `A tuple can’t be changed, so it has no "${name}". Use a list with square brackets instead.`)
      if (name === 'insert') return native(name, (a, _k, ln) => (l.items.splice(toInt(a[0], ln), 0, a[1]), null))
      if (name === 'remove') return native(name, (a, _k, ln) => (l.items.splice(where(a[0], ln), 1), null))
      if (name === 'extend') return native(name, (a, _k, ln) => (l.items.push(...iterate(a[0], ln)), null))
      if (name === 'clear') return native(name, () => ((l.items.length = 0), null))
      if (name === 'reverse') return native(name, () => (l.items.reverse(), null))
      if (name === 'sort') return native(name, (_a, kw, ln) => ((l.items = sortValues(l.items, kw.reverse, ln)), null))
      if (name === 'append') return native('append', (a) => (l.items.push(a[0]), null))
      if (name === 'pop') return native('pop', (a, _k, ln) => {
        if (!l.items.length) throw err(ln, 'IndexError', 'pop from an empty list.')
        const i = a[0] === undefined ? l.items.length - 1 : toInt(a[0], ln)
        const j = i < 0 ? l.items.length + i : i
        if (j < 0 || j >= l.items.length) throw err(ln, 'IndexError', `There is no item ${i} to remove. The list has ${l.items.length}.`)
        return l.items.splice(j, 1)[0]
      })
    }
    if (isDict(obj)) {
      const pairs = () => [...obj.map.values()]
      if (name === 'keys') return native(name, () => list(pairs().map(([k]) => k)))
      if (name === 'values') return native(name, () => list(pairs().map(([, v]) => v)))
      if (name === 'items') return native(name, () => list(pairs().map(([k, v]) => list([k, v], true))))
      if (name === 'get') return native(name, (a, _k, ln) => obj.map.get(keyOf(a[0], ln))?.[1] ?? a[1] ?? null)
      if (name === 'pop') return native(name, (a, _k, ln) => {
        const key = keyOf(a[0], ln)
        const hit = obj.map.get(key)
        if (!hit && a[1] === undefined) throw err(ln, 'KeyError', `There is no ${pyStr(a[0], true)} in the dictionary.`)
        obj.map.delete(key)
        return hit ? hit[1] : a[1]
      })
    }
    if (typeof obj === 'object' && obj !== null && obj.t === 'obj') {
      const v = obj.get(name, line)
      if (v !== undefined) return v
      throw err(line, 'AttributeError', `${obj.cls === 'module' ? 'This module' : `A ${obj.cls}`} has no "${name}".${/[A-Z]/.test(name) && obj.cls !== 'module' ? ' Check the capital letters.' : ''}`)
    }
    throw err(line, 'AttributeError', `${typeName(obj)} has no "${name}".`)
  }

  function binop(op: string, a: Value, b: Value, line: number): Value {
    if (op === '+' && typeof a === 'string' && typeof b === 'string') return a + b
    if (op === '+' && (typeof a === 'string' || typeof b === 'string')) throw err(line, 'TypeError', `Can’t add text and a number. Use str() on the number, e.g. "Temp: " + str(temp), or print them with a comma between.`)
    if (op === '*' && typeof a === 'string') return a.repeat(Math.max(0, num(b, line)))
    if (op === '+' && typeof a === 'object' && a?.t === 'list' && typeof b === 'object' && b?.t === 'list') return { t: 'list', items: [...a.items, ...b.items] }
    const x = num(a, line)
    const y = num(b, line)
    const f = isFloat(a) || isFloat(b)
    switch (op) {
      case '+': return f ? fl(x + y) : x + y
      case '-': return f ? fl(x - y) : x - y
      case '*': return f ? fl(x * y) : x * y
      case '/':
        if (y === 0) throw err(line, 'ZeroDivisionError', 'division by zero.')
        return fl(x / y)
      case '//':
        if (y === 0) throw err(line, 'ZeroDivisionError', 'division by zero.')
        return f ? fl(Math.floor(x / y)) : Math.floor(x / y)
      case '%':
        if (y === 0) throw err(line, 'ZeroDivisionError', 'division by zero.')
        return f ? fl(((x % y) + y) % y) : ((x % y) + y) % y
      case '**': return f || y < 0 ? fl(x ** y) : x ** y
    }
    throw err(line, 'SyntaxError', `Unknown operator ${op}.`)
  }

  function compare(op: string, a: Value, b: Value, line: number): boolean {
    switch (op) {
      case '==': return eq(a, b)
      case '!=': return !eq(a, b)
      case 'is': return a === b || (a === null && b === null)
      case 'is not': return !(a === b || (a === null && b === null))
      case 'in':
      case 'not in': {
        let r: boolean
        if (typeof b === 'string') r = b.includes(pyStr(a))
        else if (typeof b === 'object' && b?.t === 'list') r = b.items.some((x) => eq(x, a))
        else if (isDict(b)) r = b.map.has(keyOf(a, line))
        else throw err(line, 'TypeError', `Can’t look inside ${typeName(b)}.`)
        return op === 'in' ? r : !r
      }
    }
    if (typeof a === 'string' && typeof b === 'string') {
      return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b
    }
    if ((typeof a === 'string') !== (typeof b === 'string')) throw err(line, 'TypeError', `Can’t compare text with a number. ${pyStr(typeof a === 'string' ? a : b, true)} is text, so turn it into a number with int() or float() first.`)
    const x = num(a, line)
    const y = num(b, line)
    return op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y
  }

  function* ev(e: Expr, scope: Scope | null): Generator<Yield, Value, unknown> {
    switch (e.k) {
      case 'num': return e.f ? fl(e.v) : e.v
      case 'str': return e.v
      case 'const': return e.v
      case 'name': return lookup(scope, e.id, e.line)
      case 'list': {
        const items: Value[] = []
        for (const x of e.items) items.push(yield* ev(x, scope))
        return list(items, e.tuple)
      }
      case 'dict': {
        const d: PyDict = { t: 'dict', map: new Map() }
        for (const [k, v] of e.pairs) {
          const key = yield* ev(k, scope)
          d.map.set(keyOf(key, e.line), [key, yield* ev(v, scope)])
        }
        return d
      }
      case 'comp': {
        const items: Value[] = []
        // The loop variable belongs to the list, not to the code around it.
        const inner = new Scope(scope ?? { locals: new Set(), globals: new Set() })
        scope?.forEach((v, k) => inner.set(k, v))
        for (const v of iterate(yield* ev(e.iter, scope), e.line)) {
          unpack(e.names, v, e.line, (n, x) => inner.set(n, x))
          if (!e.cond || truthy(yield* ev(e.cond, inner))) items.push(yield* ev(e.e, inner))
        }
        return list(items)
      }
      case 'ternary': return yield* ev(truthy(yield* ev(e.cond, scope)) ? e.a : e.b, scope)
      case 'slice': return null
      case 'lambda': {
        const params: PyFunc['params'] = []
        for (const p of e.params) params.push({ name: p.name, def: p.def && (yield* ev(p.def, scope)) })
        return { t: 'func', name: 'lambda', params, body: e.body, locals: new Set(params.map((p) => p.name)), globals: new Set() }
      }
      case 'attr': return getAttr(yield* ev(e.obj, scope), e.name, e.line)
      case 'index': {
        const o = yield* ev(e.obj, scope)
        if (e.idx.k === 'slice') {
          const at = (x: Expr | null) => (x ? ev(x, scope) : null)
          const [a, b, c] = [at(e.idx.from), at(e.idx.to), at(e.idx.step)]
          const from = a ? toInt(yield* a, e.line) : undefined
          const to = b ? toInt(yield* b, e.line) : undefined
          const step = c ? toInt(yield* c, e.line) : 1
          const xs = typeof o === 'string' ? [...o] : typeof o === 'object' && o?.t === 'list' ? o.items : null
          if (!xs) throw err(e.line, 'TypeError', `Can’t take a slice of ${typeName(o)}.`)
          if (step !== 1 && !(step === -1 && from === undefined && to === undefined)) throw err(e.line, 'ValueError', 'The simulator only knows slices like [1:4] and [::-1].')
          const part = step === -1 ? [...xs].reverse() : xs.slice(from, to)
          return typeof o === 'string' ? part.join('') : list(part, (o as PyList).tuple)
        }
        if (isDict(o)) {
          const key = yield* ev(e.idx, scope)
          const hit = o.map.get(keyOf(key, e.line))
          if (!hit) throw err(e.line, 'KeyError', `There is no ${pyStr(key, true)} in the dictionary. It has: ${[...o.map.values()].map(([k]) => pyStr(k, true)).join(', ') || 'nothing yet'}.`)
          return hit[1]
        }
        const i = toInt(yield* ev(e.idx, scope), e.line)
        const seq = typeof o === 'string' ? o.split('') : typeof o === 'object' && o?.t === 'list' ? o.items : null
        if (!seq) throw err(e.line, 'TypeError', `Can’t use [ ] on ${typeName(o)}.`)
        const j = i < 0 ? seq.length + i : i
        if (j < 0 || j >= seq.length) throw err(e.line, 'IndexError', `Index ${i} is out of range (there are ${seq.length} items).`)
        return seq[j]
      }
      case 'call': {
        const f = yield* ev(e.fn, scope)
        const args: Value[] = []
        for (const a of e.args) args.push(yield* ev(a, scope))
        const kw: Record<string, Value> = {}
        for (const [k, v] of Object.entries(e.kw)) kw[k] = yield* ev(v, scope)
        return yield* callValue(f, args, kw, e.line)
      }
      case 'un': {
        const v = yield* ev(e.e, scope)
        if (e.op === 'not') return !truthy(v)
        if (e.op === '-') return isFloat(v) ? fl(-v.v) : -num(v, e.line)
        return v
      }
      case 'bin': return binop(e.op, yield* ev(e.a, scope), yield* ev(e.b, scope), e.line)
      case 'cmp': {
        let left = yield* ev(e.items[0], scope)
        for (let i = 0; i < e.ops.length; i++) {
          const right = yield* ev(e.items[i + 1], scope)
          if (!compare(e.ops[i], left, right, e.line)) return false
          left = right
        }
        return true
      }
      case 'fstr': {
        let out = ''
        for (const part of e.parts) out += typeof part === 'string' ? part : formatValue(yield* ev(part.e, scope), part.spec, e.line)
        return out
      }
      case 'bool': {
        const a = yield* ev(e.a, scope)
        if (e.op === 'and') return truthy(a) ? yield* ev(e.b, scope) : a
        return truthy(a) ? a : yield* ev(e.b, scope)
      }
    }
  }

  let depth = 0
  function unpack(names: string[], v: Value, line: number, set: (name: string, v: Value) => void) {
    if (names.length === 1) return set(names[0], v)
    const parts = iterate(v, line)
    if (parts.length !== names.length) throw err(line, 'ValueError', `There are ${names.length} names on the left but ${parts.length} value${parts.length === 1 ? '' : 's'} to put in them.`)
    names.forEach((n, i) => set(n, parts[i]))
  }
  const store = (scope: Scope | null, name: string, v: Value) => {
    if (scope && !scope.globals.has(name)) scope.set(name, v)
    else globals.set(name, v)
  }

  function* callValue(f: Value, args: Value[], kw: Record<string, Value>, line: number): Generator<Yield, Value, unknown> {
    if (typeof f === 'object' && f !== null && f.t === 'native') {
      const r = f.fn(args, kw, line)
      if (r && typeof r === 'object' && 'next' in r && typeof (r as Generator).next === 'function') return yield* r as Generator<Yield, Value, unknown>
      return r as Value
    }
    if (typeof f === 'object' && f !== null && f.t === 'func') {
      const unknown = Object.keys(kw).find((k) => !f.params.some((p) => p.name === k))
      if (unknown) throw err(line, 'TypeError', `${f.name}() has no input called ${unknown}.`)
      const local = new Scope(f)
      f.params.forEach((p, i) => {
        if (args[i] !== undefined) local.set(p.name, args[i])
        else if (kw[p.name] !== undefined) local.set(p.name, kw[p.name])
        else if (p.def !== undefined) local.set(p.name, p.def)
        else {
          const n = f.params.length
          throw err(line, 'TypeError', `${f.name}() needs ${n} input${n === 1 ? '' : 's'} but got ${args.length + Object.keys(kw).length}. ${p.name} is missing.`)
        }
      })
      if (args.length > f.params.length) throw err(line, 'TypeError', `${f.name}() takes ${f.params.length} input${f.params.length === 1 ? '' : 's'} but got ${args.length}.`)
      if (++depth > 200) throw err(line, 'RecursionError', `${f.name}() keeps calling itself and never stops.`)
      try {
        yield* exec(f.body, local)
      } catch (s) {
        if (s instanceof ReturnSignal) return s.v
        throw s
      } finally {
        depth--
      }
      return null
    }
    throw err(line, 'TypeError', `${pyStr(f, true)} can’t be called like a function. Did you add () where it isn’t needed?`)
  }

  function* assign(t: Target, v: Value, scope: Scope | null): Generator<Yield, void, unknown> {
    if (t.k === 'name') {
      store(scope, t.id, v)
      return
    }
    if (t.k === 'many') {
      const parts = iterate(v, t.line)
      if (parts.length !== t.items.length) throw err(t.line, 'ValueError', `There are ${t.items.length} names on the left but ${parts.length} value${parts.length === 1 ? '' : 's'} on the right.`)
      for (let i = 0; i < parts.length; i++) yield* assign(t.items[i], parts[i], scope)
      return
    }
    const obj = yield* ev(t.obj, scope)
    if (t.k === 'attr') {
      if (typeof obj === 'object' && obj !== null && obj.t === 'obj' && obj.set?.(t.name, v, t.line)) return
      throw err(t.line, 'AttributeError', `Can’t set "${t.name}" on ${typeName(obj)}.`)
    }
    if (isDict(obj)) {
      const key = yield* ev(t.idx, scope)
      obj.map.set(keyOf(key, t.line), [key, v])
      return
    }
    if (typeof obj === 'object' && obj?.t === 'list') {
      if (obj.tuple) throw err(t.line, 'TypeError', 'A tuple can’t be changed. Use a list with square brackets instead.')
      const i = toInt(yield* ev(t.idx, scope), t.line)
      const j = i < 0 ? obj.items.length + i : i
      if (j < 0 || j >= obj.items.length) throw err(t.line, 'IndexError', `Index ${i} is out of range.`)
      obj.items[j] = v
      return
    }
    throw err(t.line, 'TypeError', `Can’t use [ ] = on ${typeName(obj)}.`)
  }

  function* exec(list: Stmt[], scope: Scope | null): Generator<Yield, void, unknown> {
    for (const s of list) {
      yield { line: s.line }
      switch (s.k) {
        case 'expr':
          yield* ev(s.e, scope)
          break
        case 'assign':
          yield* assign(s.target, yield* ev(s.e, scope), scope)
          break
        case 'aug': {
          if (s.target.k === 'many') throw err(s.line, 'SyntaxError', `${s.op}= works on one variable at a time.`)
          const cur = yield* ev(s.target, scope)
          yield* assign(s.target, binop(s.op, cur, yield* ev(s.e, scope), s.line), scope)
          break
        }
        case 'if': {
          let done = false
          for (const t of s.tests) {
            if (truthy(yield* ev(t.cond, scope))) {
              yield* exec(t.body, scope)
              done = true
              break
            }
          }
          if (!done && s.else) yield* exec(s.else, scope)
          break
        }
        case 'while':
          while (truthy(yield* ev(s.cond, scope))) {
            try {
              yield* exec(s.body, scope)
            } catch (sig) {
              if (sig instanceof BreakSignal) break
              if (!(sig instanceof ContinueSignal)) throw sig
            }
            yield { line: s.line }
          }
          break
        case 'for': {
          for (const v of [...iterate(yield* ev(s.iter, scope), s.line)]) {
            unpack(s.names, v, s.line, (n, x) => store(scope, n, x))
            try {
              yield* exec(s.body, scope)
            } catch (sig) {
              if (sig instanceof BreakSignal) break
              if (!(sig instanceof ContinueSignal)) throw sig
            }
            yield { line: s.line }
          }
          break
        }
        case 'def': {
          const params: PyFunc['params'] = []
          for (const p of s.params) params.push({ name: p.name, def: p.def && (yield* ev(p.def, scope)) })
          const names = namesIn(s.body)
          s.params.forEach((p) => names.locals.add(p.name))
          let fn: Value = { t: 'func', name: s.name, params, body: s.body, ...names }
          for (const d of [...(s.decorators ?? [])].reverse()) fn = yield* callValue(yield* ev(d, scope), [fn], {}, s.line)
          store(scope, s.name, fn)
          break
        }
        case 'return':
          throw new ReturnSignal(s.e ? yield* ev(s.e, scope) : null)
        case 'break':
          throw new BreakSignal()
        case 'continue':
          throw new ContinueSignal()
        case 'pass':
        case 'global':
          break
        case 'raise': {
          let x = s.e ? yield* ev(s.e, scope) : null
          if (typeof x === 'object' && x?.t === 'native') x = yield* callValue(x, [], {}, s.line)
          if (typeof x !== 'object' || x?.t !== 'obj' || x.cls !== 'exception') throw err(s.line, 'TypeError', 'raise needs an error, like: raise ValueError("Too hot")')
          throw err(s.line, String(x.get('type', s.line)), pyStr(x))
        }
        case 'assert':
          if (!truthy(yield* ev(s.e, scope))) throw err(s.line, 'AssertionError', s.message ? pyStr(yield* ev(s.message, scope)) : 'This check is not true.')
          break
        case 'try':
          try {
            yield* exec(s.body, scope)
          } catch (x) {
            if (!(x instanceof PyRuntimeError)) throw x
            const h = s.handlers.find((hh) => hh.type === null || hh.type === x.type || hh.type === 'Exception')
            if (!h) throw x
            if (h.as) store(scope, h.as, exception(x.type, x.message))
            yield* exec(h.body, scope)
          } finally {
            if (s.fin) yield* exec(s.fin, scope)
          }
          break
        case 'import':
          for (const n of s.names) {
            if (n.mod === 'RPi.GPIO') {
              if (n.as === 'RPi') globals.set('RPi', { t: 'obj', cls: 'module', get: (x) => (x === 'GPIO' ? gpioModule : undefined) })
              else globals.set(n.as, gpioModule)
              continue
            }
            const m = MODULES[n.mod]
            if (!m) throw err(s.line, 'ModuleNotFoundError', `The simulator doesn’t have the "${n.mod}" module. It knows gpiozero, RPi.GPIO, time, signal, serial, math, random, statistics, board, busio, adafruit_bme280 and flask.`)
            globals.set(n.as, m)
          }
          break
        case 'from': {
          const m = MODULES[s.mod]
          if (!m) throw err(s.line, 'ModuleNotFoundError', `The simulator doesn’t have the "${s.mod}" module. It knows gpiozero, RPi.GPIO, time, signal, serial, math, random, statistics, board, busio, adafruit_bme280 and flask.`)
          for (const n of s.names) {
            if (n === '*') {
              if (s.mod === 'gpiozero') for (const [k, v] of Object.entries(gpiozero)) globals.set(k, v)
              continue
            }
            const v = m.get(n, s.line)
            if (v === undefined) throw err(s.line, 'ImportError', `"${s.mod}" has no "${n}". Check the spelling and capital letters.`)
            globals.set(s.as?.[n] ?? n, v)
          }
          break
        }
      }
    }
  }

  // ----- scheduler -----
  spawn(exec(program, null))
  const main = threads[0]

  const tick = () => {
    if (stopped) return
    try {
      for (const w of watchers) w()
      const t = now()
      for (const th of [...threads]) {
        if (!threads.includes(th)) continue
        if (th.wake > t) continue
        if (th.until && !th.until()) continue
        th.until = undefined
        let budget = cb.slice ?? 3000
        for (;;) {
          const r = th.gen.next()
          if (r.done) {
            threads.splice(threads.indexOf(th), 1)
            break
          }
          const y = r.value
          if ('line' in y) {
            if (th === main) cb.onLine?.(y.line)
            if (--budget <= 0) {
              warn('busy', 'This loop runs without any sleep(), so on a real Pi it would use a whole CPU core. Add a short sleep(0.1) inside it.')
              break
            }
          } else if ('sleep' in y) {
            th.wake = t + y.sleep
            break
          } else {
            th.until = y.until
            if (!y.until()) break
            th.until = undefined
          }
        }
      }
      // Like real Python, the script (and its background blinking) ends when the main code does.
      if (!threads.includes(main)) {
        if (watchers.length || threads.length) cb.onWarning?.('The script reached its last line and stopped, so buttons and blinking stopped too. Add pause() at the end (from signal import pause) to keep it running.')
        stopped = true
        cb.onDone?.()
        return
      }
      timer = clock.later(tick, 10)
    } catch (e) {
      stopped = true
      if (e instanceof PyRuntimeError) cb.onError?.({ line: e.line, message: `${e.type}: ${e.message}` })
      else if (e instanceof BreakSignal || e instanceof ContinueSignal) cb.onError?.({ line: 0, message: '"break" and "continue" only work inside a loop.' })
      else if (e instanceof ReturnSignal) cb.onError?.({ line: 0, message: '"return" only works inside a function (def).' })
      else throw e
    }
  }
  tick()

  const request = (path: string): Promise<WebResponse> | null => {
    if (!app || stopped) return null
    const routes = app.routes
    return new Promise<WebResponse>((resolve) => {
      const log = (status: number) => {
        const d = new Date()
        const p2 = (x: number) => String(x).padStart(2, '0')
        cb.onOutput?.(`192.168.1.20 - - [${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}] "GET ${path} HTTP/1.1" ${status} -\n`)
      }
      const fn = routes.get(path)
      if (!fn) {
        log(404)
        resolve({ status: 404, body: '<h1>Not Found</h1><p>The requested URL was not found on the server.</p>' })
        return
      }
      spawn(
        (function* () {
          try {
            const v = yield* callValue(fn, [], {}, 0)
            log(200)
            resolve({ status: 200, body: pyStr(v) })
          } catch (e) {
            if (!(e instanceof PyRuntimeError)) throw e
            cb.onOutput?.(`Error on request: ${e.type}: ${e.message} (line ${e.line})\n`)
            log(500)
            resolve({ status: 500, body: `<h1>Internal Server Error</h1><p>${e.type}: ${e.message.replace(/</g, '&lt;')}</p>` })
          }
        })(),
      )
    })
  }

  return {
    stop: () => {
      stopped = true
      if (timer !== undefined) clock.cancel(timer)
      if (app) cb.onServing?.(false)
    },
    request,
  }
}
