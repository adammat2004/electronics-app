import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '../components/AnalogCircuits'
import { appendSerial } from './serial'
import type { Project } from '../content/projects'
import { lightReading, potReading, tmp36Reading } from './analog'
import { pinObserver, type Evidence, type Observation } from './observe'
import { parsePython, runPython, type PyRunner, type Stmt } from './python'
import { parseSketch, runProgram, type LcdView, type PinState, type Program } from './sketch'

export function useSimulation(project: Project, code: string, sim: boolean) {
  const { id, lang, buttonPin, analog, env } = project
  const python = lang === 'python'
  const [pressed, setPressedState] = useState(false)
  const pressedRef = useRef(false)
  const setPressed = (v: boolean) => {
    pressedRef.current = v
    setPressedState(v)
  }
  const [running, setRunning] = useState(false)
  /** The last run reached the end of the script by itself (Python only). */
  const [finished, setFinished] = useState(false)
  const [pins, setPins] = useState<Record<number, PinState>>({})
  const [line, setLine] = useState<number | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [runError, setRunError] = useState<{ line: number; message: string } | null>(null)
  const [inputChanged, setInputChanged] = useState(false)
  const [look, setLookState] = useState<Look>({ pot: 0.5, light: 0.7, temp: 21, humidity: 48, pressure: 1013 })
  const [lcd, setLcd] = useState<LcdView | null>(null)
  const lookRef = useRef(look)
  const setLook = (v: Look) => {
    if (running) setInputChanged(true)
    lookRef.current = v
    setLookState(v)
  }
  const [serial, setSerial] = useState('')
  const parsed = useMemo(() => python ? parsePython(code) : parseSketch(code), [code, python])
  const runner = useRef<{ stop: () => void; request?: PyRunner['request'] } | null>(null)
  const [serving, setServing] = useState(false)
  const [evidence, setEvidence] = useState<Evidence>({})
  const record = useCallback((key: Observation) => {
    setEvidence(seen => seen[key] ? seen : { ...seen, [key]: true })
  }, [])

  const stop = useCallback(() => {
    runner.current?.stop()
    runner.current = null
    setRunning(false)
    setFinished(false)
    setLine(null)
    setPins({})
    setLcd(null)
    setServing(false)
    setPressed(false)
    setRunError(null)
    setWarning(null)
  }, [])

  const run = () => {
    stop()
    if (!parsed.ok) return
    setRunning(true)
    setSerial('')
    setEvidence({})
    setInputChanged(false)
    const observe = pinObserver(id, record)
    const onPins = (v: Record<number, PinState>) => {
      observe(v, pressedRef.current, lookRef.current.temp)
      setPins(v)
    }
    const readAnalog = (pin: number) => {
      const c = analog?.find(a => a.pin === pin)
      if (!c) return null
      const l = lookRef.current
      return c.kind === 'pot' ? potReading(l.pot) : c.kind === 'light' ? lightReading(l.light) : tmp36Reading(l.temp)
    }
    const readInput = (pin: number) => buttonPin === pin && pressedRef.current ? 0 : null
    const readEnv = () => {
      const l = lookRef.current
      const jitter = () => (Math.random() - 0.5) * 0.1
      return { temperature: l.temp + 0.3 + jitter(), humidity: l.humidity + jitter() * 4, pressure: l.pressure * 100 + jitter() * 30 }
    }
    const i2c = (addr: number) => !!env && (addr === 0x76 || (!python && addr === 0x27))
    const onError = (e: { line: number; message: string }) => {
      setRunError(e)
      setRunning(false)
      setServing(false)
    }
    const output = (t: string) => setSerial(s => appendSerial(s, t))
    const common = { readInput, i2c, readEnv, onPins, onLine: setLine, onWarning: setWarning, onError }
    runner.current = python
      ? runPython(parsed.program as Stmt[], { ...common, onServing: setServing, onOutput: output, onDone: () => { setRunning(false); setFinished(true); setLine(null) } })
      : runProgram(parsed.program as Program, { ...common, readAnalog, onLcd: (_name, v) => setLcd(v), onSerial: output })
  }

  const requestPage = useCallback((path: string, manual: boolean) => {
    const current = runner.current
    const response = current?.request?.(path)
    if (!response) return null
    const temp = lookRef.current.temp
    return response.then(page => {
      if (current === runner.current && page.status === 200) {
        if (manual) record('refresh')
        if (path === '/hot') {
          if (temp > 25 && page.body.trim() === 'Yes') record('hotPage')
          if (temp < 25 && page.body.trim() === 'No') record('coldPage')
        }
      }
      return page
    })
  }, [record])

  useEffect(() => () => runner.current?.stop(), [])
  useEffect(() => {
    // Switching to the hardware guide disconnects the simulated board.
    // oxlint-disable-next-line react/set-state-in-effect
    if (!sim) stop()
  }, [sim, stop])

  const brightness = (pin: number) => {
    if (!sim) return 1
    const s = pins[pin]
    if (!running || !s) return 0
    if (s.pwm !== undefined) return s.pwm / 255
    if (s.dim) return 0.35
    if (!s.high) return 0
    return s.mode === 'OUTPUT' ? 1 : 0.35
  }
  const pinNames = (n: number) => python ? `GPIO${n}` : n >= 14 ? `A${n - 14}` : `D${n}`
  const pinSummary = Object.entries(pins)
    .filter(([, s]) => s.mode === 'OUTPUT' || s.servo !== undefined)
    .slice(0, 4)
    .map(([n, s]) => `${pinNames(Number(n))} ${s.servo !== undefined ? s.servo + '°' : s.pwm !== undefined ? 'PWM ' + s.pwm : s.high ? 'HIGH' : 'LOW'}`)
    .join(' · ')
  return {
    pressed, setPressed, running, finished, pins, line, warning, runError, look, setLook, lcd,
    serial, setSerial, python, parsed, serving, run, stop, requestPage, brightness, pinSummary,
    measurements: { evidence, inputChanged, serial, lcdText: lcd?.connected ? lcd.lines.join(' ') : '' },
  }
}
