/**
 * A pretend Raspberry Pi command line: enough of Linux to move about, read
 * files, run a logging script, manage its service and query its database.
 */
export interface Pi {
  cwd: string
  files: Record<string, string>
  dirs: string[]
  /** Units systemd has read. */
  service: { loaded: boolean; active: boolean; enabled: boolean }
  boots: number
  /** Every command that worked, for checking tasks. */
  ran: string[]
}

export interface Reply { pi: Pi; out: string; clear?: boolean }

const HOME = '/home/pi'
const UNIT = '/etc/systemd/system/greenhouse.service'

export const READINGS: [time: string, temp: number, humidity: number][] = [
  ['06:00', 14.2, 81], ['08:00', 17.9, 74], ['10:00', 24.6, 62], ['12:00', 31.3, 49], ['14:00', 34.8, 41], ['16:00', 32.1, 45], ['18:00', 26.4, 55], ['20:00', 20.7, 66],
]

const LOGGER = `import sqlite3, time
from sensor import read

db = sqlite3.connect("data/readings.db")
while True:
    temp, humidity = read()
    db.execute("INSERT INTO readings VALUES (time('now'), ?, ?)", (temp, humidity))
    db.commit()
    print(f"saved {temp} C, {humidity} %")
    time.sleep(300)`

const SERVICE = `[Unit]
Description=Greenhouse logger

[Service]
User=pi
WorkingDirectory=/home/pi/greenhouse
ExecStart=/usr/bin/python3 /home/pi/greenhouse/logger.py
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target`

export function newPi(): Pi {
  return {
    cwd: HOME,
    dirs: ['/', '/home', HOME, `${HOME}/logs`, `${HOME}/greenhouse`, '/etc', '/etc/systemd', '/etc/systemd/system', '/tmp'],
    files: {
      [`${HOME}/notes.txt`]: 'The greenhouse sensor is on GPIO4.\nOld readings are in the logs folder.',
      [`${HOME}/logs/monday.log`]: '08:00 OK 17.9\n10:00 OK 24.6\n12:00 ERROR sensor not found\n14:00 OK 34.8',
      [`${HOME}/logs/tuesday.log`]: '08:00 OK 16.2\n10:00 ERROR sensor not found\n12:00 ERROR sensor not found\n14:00 OK 30.1',
      [`${HOME}/greenhouse/logger.py`]: LOGGER,
      [`${HOME}/greenhouse/greenhouse.service`]: SERVICE,
      '/etc/hostname': 'greenhouse',
    },
    service: { loaded: false, active: false, enabled: false },
    boots: 1,
    ran: [],
  }
}

/** Turn a path as typed into a full one. */
export function resolve(cwd: string, path: string) {
  const full = path === '~' || path.startsWith('~/') ? HOME + path.slice(1) : path.startsWith('/') ? path : `${cwd}/${path}`
  const parts: string[] = []
  for (const p of full.split('/')) {
    if (p === '..') parts.pop()
    else if (p && p !== '.') parts.push(p)
  }
  return '/' + parts.join('/')
}

const parent = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/'
const base = (path: string) => path.slice(path.lastIndexOf('/') + 1)
export const shortPath = (path: string) => path === HOME ? '~' : path.startsWith(HOME + '/') ? '~' + path.slice(HOME.length) : path

/** Split a line into words, keeping quoted text together. */
function words(line: string) {
  return [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(m => m[1] ?? m[2] ?? m[3])
}

/** Cut at a symbol, but not inside quotes. */
function splitOn(line: string, symbol: '|' | '>') {
  const parts = ['']
  let quote = ''
  for (const c of line) {
    if (quote ? c === quote : c === '"' || c === "'") quote = quote ? '' : c
    if (c === symbol && !quote) parts.push('')
    else parts[parts.length - 1] += c
  }
  return parts
}

class Failure extends Error {}
const fail = (message: string): never => { throw new Failure(message) }

/** SELECT with one table, an optional condition, and MAX, MIN, AVG or COUNT. */
export function query(sql: string): string {
  const m = /^\s*select\s+(.+?)\s+from\s+readings(?:\s+where\s+(time|temp|humidity)\s*(<=|>=|!=|=|<|>)\s*'?([\d.:]+)'?)?(?:\s+order\s+by\s+(time|temp|humidity)(\s+desc|\s+asc)?)?(?:\s+limit\s+(\d+))?\s*;?\s*$/i.exec(sql)
  if (!m) return fail('Error: in prepare, that query isn’t one this simulator understands.\nTry: SELECT time, temp FROM readings WHERE temp > 20;')
  const [, what, where, op, value, order, dir, limit] = m
  const col = (name: string) => ({ time: 0, temp: 1, humidity: 2 })[name.toLowerCase()] ?? fail(`Error: in prepare, no such column: ${name}`)
  let rows = READINGS.filter(r => {
    if (!where) return true
    const a = r[col(where)], b = where.toLowerCase() === 'time' ? value : Number(value)
    return op === '=' ? a === b : op === '!=' ? a !== b : op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b
  })
  const fn = /^(max|min|avg|count)\s*\(\s*(\*|\w+)\s*\)$/i.exec(what.trim())
  if (fn) {
    const f = fn[1].toLowerCase()
    if (f === 'count') return String(rows.length)
    if (!rows.length) return ''
    const v = rows.map(r => Number(r[col(fn[2])]))
    return String(f === 'max' ? Math.max(...v) : f === 'min' ? Math.min(...v) : +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2))
  }
  if (order) rows = [...rows].sort((a, b) => (a[col(order)] < b[col(order)] ? -1 : 1) * (/desc/i.test(dir ?? '') ? -1 : 1))
  if (limit) rows = rows.slice(0, Number(limit))
  const cols = what.trim() === '*' ? [0, 1, 2] : what.split(',').map(c => col(c.trim()))
  return rows.map(r => cols.map(c => r[c]).join('|')).join('\n')
}

function command(pi: Pi, args: string[], input: string | null, root: boolean): { pi: Pi; out: string; clear?: boolean } {
  const [name, ...rest] = args
  const flags = rest.filter(a => a.startsWith('-')), paths = rest.filter(a => !a.startsWith('-'))
  const at = (p: string) => resolve(pi.cwd, p)
  const isDir = (p: string) => pi.dirs.includes(p)
  const read = (p: string) => isDir(at(p)) ? fail(`${name}: ${p}: Is a directory`) : pi.files[at(p)] ?? fail(`${name}: ${p}: No such file or directory`)
  const source = (list = paths) => list.length ? list.map(read).join('\n') : input ?? fail(`${name}: missing file name`)
  const writable = (p: string) => { if (!root && !p.startsWith(HOME) && !p.startsWith('/tmp')) fail(`${name}: cannot write '${p}': Permission denied`) }
  const lines = (s: string) => s === '' ? [] : s.split('\n')
  const count = () => {
    const i = rest.findIndex(a => a === '-n')
    const n = i >= 0 ? Number(rest[i + 1]) : Number(/^-n?(\d+)$/.exec(flags[0] ?? '')?.[1] ?? 10)
    return { n, list: i >= 0 ? paths.filter(p => p !== rest[i + 1]) : paths }
  }
  switch (name) {
    case 'help': return { pi, out: 'pwd  ls  cd  cat  echo  mkdir  touch  cp  mv  rm  head  tail  grep  wc\npython3  sudo  systemctl  journalctl  sqlite3  reboot  df  hostname  whoami  clear' }
    case 'clear': return { pi, out: '', clear: true }
    case 'pwd': return { pi, out: pi.cwd }
    case 'whoami': return { pi, out: root ? 'root' : 'pi' }
    case 'hostname': return { pi, out: flags.includes('-I') ? '192.168.1.42' : 'greenhouse' }
    case 'df': return { pi, out: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/mmcblk0p2   29G  4.1G   24G  15% /' }
    case 'echo': return { pi, out: rest.join(' ') }
    case 'ls': {
      const dir = at(paths[0] ?? '.')
      if (pi.files[dir] !== undefined) return { pi, out: paths[0] }
      if (!isDir(dir)) fail(`ls: cannot access '${paths[0]}': No such file or directory`)
      const inside = [...pi.dirs.filter(d => d !== '/' && parent(d) === dir).map(d => base(d) + '/'), ...Object.keys(pi.files).filter(f => parent(f) === dir).map(base)].sort()
      const long = flags.some(f => f.includes('l'))
      return { pi, out: long ? inside.map(n => `${n.endsWith('/') ? 'drwxr-xr-x' : '-rw-r--r--'}  pi  ${String(n.endsWith('/') ? 4096 : pi.files[(dir === '/' ? '' : dir) + '/' + n].length).padStart(5)}  ${n}`).join('\n') : inside.join('  ') }
    }
    case 'cd': {
      const dir = at(paths[0] ?? '~')
      if (!isDir(dir)) fail(`bash: cd: ${paths[0]}: ${pi.files[dir] !== undefined ? 'Not a directory' : 'No such file or directory'}`)
      return { pi: { ...pi, cwd: dir }, out: '' }
    }
    case 'cat': return { pi, out: source() }
    case 'head': { const { n, list } = count(); return { pi, out: lines(source(list)).slice(0, n).join('\n') } }
    case 'tail': { const { n, list } = count(); return { pi, out: lines(source(list)).slice(-n).join('\n') } }
    case 'wc': return { pi, out: String(lines(source()).length) }
    case 'grep': {
      const [pattern, ...list] = paths
      if (!pattern) fail('Usage: grep PATTERN FILE')
      const text = lines(source(list.flatMap(p => p.endsWith('*') || p.endsWith('*.log') ? Object.keys(pi.files).filter(f => parent(f) === parent(at(p))) : [p])))
      const same = (l: string) => flags.includes('-i') ? l.toLowerCase().includes(pattern.toLowerCase()) : l.includes(pattern)
      const found = text.filter(same)
      return { pi, out: flags.includes('-c') ? String(found.length) : found.join('\n') }
    }
    case 'mkdir': {
      if (!paths.length) fail('mkdir: missing operand')
      const made = paths.map(at)
      made.forEach((d, i) => {
        writable(d)
        if (isDir(d) && !flags.includes('-p')) fail(`mkdir: cannot create directory '${paths[i]}': File exists`)
        if (!isDir(parent(d))) fail(`mkdir: cannot create directory '${paths[i]}': No such file or directory`)
      })
      return { pi: { ...pi, dirs: [...new Set([...pi.dirs, ...made])] }, out: '' }
    }
    case 'touch': {
      const f = at(paths[0] ?? fail('touch: missing file operand'))
      writable(f)
      return { pi: { ...pi, files: { ...pi.files, [f]: pi.files[f] ?? '' } }, out: '' }
    }
    case 'cp':
    case 'mv': {
      if (paths.length < 2) fail(`${name}: missing destination`)
      const text = read(paths[0]), from = at(paths[0])
      const to = isDir(at(paths[1])) ? resolve(at(paths[1]), base(from)) : at(paths[1])
      writable(to)
      if (!isDir(parent(to))) fail(`${name}: cannot create '${paths[1]}': No such file or directory`)
      const files = { ...pi.files, [to]: text }
      if (name === 'mv' && to !== from) delete files[from]
      return { pi: { ...pi, files }, out: '' }
    }
    case 'rm': {
      const p = at(paths[0] ?? fail('rm: missing operand'))
      writable(p)
      if (isDir(p)) {
        if (!flags.some(f => /r/i.test(f))) fail(`rm: cannot remove '${paths[0]}': Is a directory`)
        if (p === HOME || !p.startsWith(HOME)) fail(`rm: this simulator won’t delete '${p}'`)
        const inside = (x: string) => x === p || x.startsWith(p + '/')
        return { pi: { ...pi, dirs: pi.dirs.filter(d => !inside(d)), files: Object.fromEntries(Object.entries(pi.files).filter(([f]) => !inside(f))), cwd: inside(pi.cwd) ? HOME : pi.cwd }, out: '' }
      }
      read(paths[0])
      const files = { ...pi.files }
      delete files[p]
      return { pi: { ...pi, files }, out: '' }
    }
    case 'python3': {
      if (!paths[0]) fail('This simulator only runs script files. Try: python3 logger.py')
      const file = at(paths[0])
      if (pi.files[file] === undefined) fail(`python3: can't open file '${file}': [Errno 2] No such file or directory`)
      if (base(file) !== 'logger.py') return { pi, out: '' }
      if (!isDir(`${pi.cwd}/data`)) fail('Traceback (most recent call last):\n  File "logger.py", line 4, in <module>\n    db = sqlite3.connect("data/readings.db")\nsqlite3.OperationalError: unable to open database file')
      return { pi: { ...pi, files: { ...pi.files, [`${pi.cwd}/data/readings.db`]: '(database)' } }, out: 'saved 20.7 C, 66 %\nsaved 20.5 C, 67 %\n^C  (stopped for you after two readings)' }
    }
    case 'systemctl': {
      const now = flags.includes('--now')
      const [verb, unitName = ''] = paths
      const s = pi.service
      if (verb === 'status') {
        if (!s.loaded) fail('Unit greenhouse.service could not be found.')
        return { pi, out: `${s.active ? '●' : '○'} greenhouse.service - Greenhouse logger\n   Loaded: loaded (${UNIT}; ${s.enabled ? 'enabled' : 'disabled'})\n   Active: ${s.active ? 'active (running)' : 'inactive (dead)'}` }
      }
      if (!root) fail('Failed to do that: Interactive authentication required.\nChanging services needs sudo.')
      if (verb === 'daemon-reload') return { pi: { ...pi, service: { ...s, loaded: UNIT in pi.files } }, out: '' }
      if (!['start', 'stop', 'restart', 'enable', 'disable'].includes(verb)) fail(`Unknown command verb ${verb ?? ''}.`)
      if (unitName.replace('.service', '') !== 'greenhouse' || !(UNIT in pi.files)) fail(`Unit ${unitName || '(no name)'}${unitName.endsWith('.service') ? '' : '.service'} not found.`)
      const next = { ...s, loaded: true }
      const start = verb === 'start' || verb === 'restart' || now && verb === 'enable'
      if (start && !isDir(`${HOME}/greenhouse/data`)) fail('Job for greenhouse.service failed. See "journalctl -u greenhouse".')
      if (start) next.active = true
      if (verb === 'stop' || now && verb === 'disable') next.active = false
      if (verb === 'enable') next.enabled = true
      if (verb === 'disable') next.enabled = false
      return { pi: { ...pi, service: next }, out: verb === 'enable' ? `Created symlink /etc/systemd/system/multi-user.target.wants/greenhouse.service -> ${UNIT}.` : '' }
    }
    case 'journalctl': return { pi, out: pi.service.active ? 'greenhouse python3[612]: saved 20.7 C, 66 %\ngreenhouse python3[612]: saved 20.5 C, 67 %' : '-- No entries --' }
    case 'sqlite3': {
      const file = at(paths[0] ?? fail('This simulator needs a database and a query. Try: sqlite3 data/readings.db "SELECT * FROM readings"'))
      if (pi.files[file] !== '(database)') fail(`Error: unable to open database "${paths[0]}"`)
      if (!paths[1]) fail('Put the query in quotes after the file name, such as "SELECT * FROM readings"')
      return { pi, out: query(paths[1]) }
    }
    case 'reboot': {
      if (!root) fail('Failed to reboot: Interactive authentication required. Try sudo.')
      return { pi: { ...pi, cwd: HOME, boots: pi.boots + 1, service: { ...pi.service, active: pi.service.enabled } }, out: 'Connection to greenhouse.local closed.\n(30 seconds later you connect again)' }
    }
    case 'nano': return fail('This simulator has no editor. The files you need are already written.')
    default: return fail(`bash: ${name}: command not found`)
  }
}

export function run(pi: Pi, line: string): Reply {
  const text = line.trim()
  if (!text) return { pi, out: '' }
  try {
    const [left, ...targets] = splitOn(text, '>')
    let state = pi, out: string | null = null, clear = false
    for (const part of splitOn(left, '|')) {
      let args = words(part)
      const root = args[0] === 'sudo'
      if (root) args = args.slice(1)
      if (!args.length) fail('bash: syntax error near unexpected token')
      const result = command(state, args, out, root)
      state = result.pi
      out = result.out
      clear ||= !!result.clear
    }
    if (targets.length) {
      const append = targets.length === 2 && !targets[0].trim()
      const file = resolve(state.cwd, words(targets[targets.length - 1])[0] ?? fail('bash: syntax error near unexpected token `newline\''))
      if (!file.startsWith(HOME) && !file.startsWith('/tmp')) fail(`bash: ${file}: Permission denied`)
      state = { ...state, files: { ...state.files, [file]: append && state.files[file] ? `${state.files[file]}\n${out}` : out! } }
      out = ''
    }
    return { pi: { ...state, ran: [...state.ran.slice(-60), text] }, out: out ?? '', clear }
  } catch (e) {
    if (e instanceof Failure) return { pi, out: e.message }
    throw e
  }
}
