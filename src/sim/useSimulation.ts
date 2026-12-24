import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '../components/AnalogCircuits'
import { appendSerial } from './serial'
import type { Project } from '../content/projects'
import { echoMicros, esp32Tmp36Reading, lightReading, potReading, tmp36Reading } from './analog'
import type { OledView } from './oled'
import { ROVER_START, driveRover, rangeAhead, wheels } from './rover'
import { pinObserver, type Evidence, type Observation } from './observe'
import { parsePython, runPython, type PyRunner, type Stmt } from './python'
import { parseSketch, runProgram, type LcdView, type PinState, type Program } from './sketch'

export function useSimulation(project: Project, code: string, sim: boolean) {
  const { id, lang, buttonPin, analog, env, board, sonar, motionPin, oled: hasOled, rover: hasRover } = project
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
  const [look, setLookState] = useState<Look>({ pot: 0.5, light: 0.7, temp: 21, humidity: 48, pressure: 1013, distance: 90, motion: false })
  const [oled, setOled] = useState<OledView | null>(null)
  const [rover, setRover] = useState(ROVER_START)
  const roverTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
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
    clearInterval(roverTimer.current)
    setOled(null)
    setRover(ROVER_START)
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
    let current: Record<number, PinState> = {}
    let motionUntil = 0
    let robot = ROVER_START
    const observe = pinObserver(id, record)
    const onPins = (v: Record<number, PinState>) => {
      current = v
      observe(v, pressedRef.current, lookRef.current.temp, lookRef.current)
      setPins(v)
    }
    const readAnalog = (pin: number) => {
      const c = analog?.find(a => a.pin === pin)
      if (!c) return null
      const l = lookRef.current
      return c.kind === 'pot' ? potReading(l.pot) : c.kind === 'light' ? lightReading(l.light) : board === 'esp32' ? esp32Tmp36Reading(l.temp) : tmp36Reading(l.temp)
    }
    const readInput = (pin: number) => {
      if (pin === motionPin) {
        // A PIR module holds its output HIGH for a few seconds after the last movement.
        if (lookRef.current.motion) motionUntil = Date.now() + 2500
        return Date.now() < motionUntil ? 1 : 0
      }
      return buttonPin === pin && pressedRef.current ? 0 : null
    }
    const readPulse = (pin: number, fired: ReadonlySet<number>) =>
      sonar && pin === sonar.echo && fired.has(sonar.trig) ? echoMicros(hasRover ? rangeAhead(robot) : lookRef.current.distance) : null
    const readEnv = () => {
      const l = lookRef.current
      const jitter = () => (Math.random() - 0.5) * 0.1
      return { temperature: l.temp + 0.3 + jitter(), humidity: l.humidity + jitter() * 4, pressure: l.pressure * 100 + jitter() * 30 }
    }
    const i2c = (addr: number) => !!env && (addr === 0x76 || (!python && addr === 0x27)) || (!!hasOled && addr === 0x3c)
    const onError = (e: { line: number; message: string }) => {
      setRunError(e)
      setRunning(false)
      setServing(false)
    }
    const output = (t: string) => setSerial(s => appendSerial(s, t))
    const common = { readInput, i2c, readEnv, onPins, onLine: setLine, onWarning: setWarning, onError }
    runner.current = python
      ? runPython(parsed.program as Stmt[], { ...common, onServing: setServing, onOutput: output, onDone: () => { setRunning(false); setFinished(true); setLine(null) } })
      : runProgram(parsed.program as Program, { ...common, board, readAnalog, readPulse, onServing: setServing, onOled: setOled, onLcd: (_name, v) => setLcd(v), onSerial: output })
    if (!hasRover) return
    let near = false
    let turnedFrom = 0
    let last = Date.now()
    roverTimer.current = setInterval(() => {
      const now = Date.now()
      const before = robot
      // Small steps, so a slow frame can't jump the robot through a wall.
      for (let left = Math.min(.5, (now - last) / 1000); left > 0; left -= .02) robot = driveRover(robot, current, Math.min(.02, left))
      last = now
      if (robot === before) return
      const { left, right } = wheels(current)
      if (left < 0 && right < 0) record('backed')
      const range = rangeAhead(robot)
      if (robot.stuck) near = false
      else if (range < 32 && !near) {
        near = true
        turnedFrom = robot.heading
      } else if (near && range > 45 && Math.abs(robot.heading - turnedFrom) > .6) {
        near = false
        record('avoided')
      }
      setRover(robot)
    }, 40)
  }

  const requestPage = useCallback((path: string, manual: boolean) => {
    const current = runner.current
    const response = current?.request?.(path)
    if (!response) return null
    const temp = lookRef.current.temp
    return response.then(page => {
      if (current === runner.current && page.status === 200) {
        if (manual) record('refresh')
        if (path === '/temp' && /-?\d+\.\d/.test(page.body)) record('tempPage')
        if (path === '/hot') {
          if (temp > 25 && page.body.trim() === 'Yes') record('hotPage')
          if (temp < 25 && page.body.trim() === 'No') record('coldPage')
        }
      }
      return page
    })
  }, [record])

  useEffect(() => () => {
    runner.current?.stop()
    clearInterval(roverTimer.current)
  }, [])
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
  const pinNames = (n: number) => python || board === 'esp32' ? `GPIO${n}` : n >= 14 ? `A${n - 14}` : `D${n}`
  const pinSummary = Object.entries(pins)
    .filter(([, s]) => s.mode === 'OUTPUT' || s.servo !== undefined)
    .slice(0, 4)
    .map(([n, s]) => `${pinNames(Number(n))} ${s.servo !== undefined ? s.servo + '°' : s.pwm !== undefined ? 'PWM ' + s.pwm : s.high ? 'HIGH' : 'LOW'}`)
    .join(' · ')
  return {
    pressed, setPressed, running, finished, pins, line, warning, runError, look, setLook, lcd, oled, rover,
    serial, setSerial, python, parsed, serving, run, stop, requestPage, brightness, pinSummary,
    measurements: { evidence, inputChanged, serial, lcdText: lcd?.connected ? lcd.lines.join(' ') : oled?.text ?? '' },
  }
}
