import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '../components/AnalogCircuits'
import { appendSerial } from './serial'
import type { Project } from '../content/projects'
import { START_LOOK, circuitInputs } from './inputs'
import type { OledView } from './oled'
import { ROVER_START, driveRover, rangeAhead } from './rover'
import { pinObserver, type Evidence, type Observation } from './observe'
import { parsePython, runPython, type PyRunner, type Stmt } from './python'
import { parseSketch, runProgram, type LcdView, type PinState, type Program } from './sketch'

export function useSimulation(project: Project, code: string, sim: boolean) {
  const { id, lang, board, rover: hasRover } = project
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
  const [look, setLookState] = useState<Look>(START_LOOK)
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
    let robot = ROVER_START
    const observe = pinObserver(id, record)
    let moved = Date.now()
    // Small steps, so a slow frame can't jump the robot through a wall.
    const move = () => {
      const now = Date.now()
      for (let left = Math.min(.5, (now - moved) / 1000); left > 0; left -= .02) robot = driveRover(robot, current, Math.min(.02, left))
      moved = now
    }
    const onPins = (v: Record<number, PinState>) => {
      if (hasRover) move() // up to now it drove with the old pin levels
      current = v
      observe(v, pressedRef.current, lookRef.current.temp)
      setPins(v)
    }
    const inputs = circuitInputs(project, {
      look: () => lookRef.current, pressed: () => pressedRef.current, now: Date.now,
      range: hasRover ? () => rangeAhead(robot) : undefined,
      noise: () => (Math.random() - 0.5) * 0.1,
    })
    const onError = (e: { line: number; message: string }) => {
      setRunError(e)
      setRunning(false)
      setServing(false)
    }
    const output = (t: string) => setSerial(s => appendSerial(s, t))
    const common = { ...inputs, onPins, onLine: setLine, onWarning: setWarning, onError }
    runner.current = python
      ? runPython(parsed.program as Stmt[], { ...common, onServing: setServing, onOutput: output, onDone: () => { setRunning(false); setFinished(true); setLine(null) } })
      : runProgram(parsed.program as Program, { ...common, board, onServing: setServing, onOled: setOled, onLcd: (_name, v) => setLcd(v), onSerial: output })
    if (!hasRover) return
    let near = false
    let turnedFrom = 0
    let shown = robot
    roverTimer.current = setInterval(() => {
      move()
      if (robot === shown) return
      shown = robot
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
    return response.then(page => {
      if (manual && current === runner.current && page.status === 200) record('refresh')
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
