import { useCallback, useEffect, useRef, useState } from 'react'
import type { Lang } from './coding'
import { parsePython, runPython } from './python'
import { appendSerial } from './serial'
import { parseSketch, runProgram, type PinState } from './sketch'

/** Runs a lesson's code at real speed, with a terminal the learner can type into. */
export function useCodeRun(lang: Lang) {
  const [running, setRunning] = useState(false)
  const [ended, setEnded] = useState(false)
  const [out, setOut] = useState('')
  const [lit, setLit] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [warning, setWarning] = useState<string | null>(null)
  const [error, setError] = useState<{ line: number; message: string } | null>(null)
  const runner = useRef<{ stop: () => void } | null>(null)
  const typed = useRef<string[]>([])
  const asked = useRef(false)

  const stop = useCallback(() => {
    runner.current?.stop()
    runner.current = null
    asked.current = false
    setRunning(false)
    setWaiting(false)
    setLit(false)
  }, [])
  useEffect(() => () => runner.current?.stop(), [])

  const clear = useCallback(() => {
    stop()
    setOut('')
    setError(null)
    setWarning(null)
    setEnded(false)
  }, [stop])

  const run = (code: string) => {
    clear()
    const parsed = lang === 'python' ? parsePython(code) : parseSketch(code)
    if (!parsed.ok) return setError(parsed.error)
    typed.current = []
    setRunning(true)
    const print = (text: string) => setOut(s => appendSerial(s, text))
    const over = () => {
      stop()
      setEnded(true)
    }
    const common = {
      onPins: (pins: Record<number, PinState>) => setLit(!!pins[13]?.high),
      onError: (e: { line: number; message: string }) => { setError(e.line ? e : { ...e, line: 1 }); over() },
      onWarning: setWarning,
    }
    const started = parsed.program instanceof Array
      ? runPython(parsed.program, {
          ...common, onOutput: print, onDone: over,
          readLine: () => {
            const line = typed.current.shift() ?? null
            if (asked.current !== (line === null)) {
              asked.current = line === null
              setWaiting(line === null)
            }
            return line
          },
        })
      : runProgram(parsed.program, { ...common, onSerial: print })
    // A short program finishes before runPython even returns.
    runner.current = started
  }

  const type = (line: string) => {
    typed.current.push(line)
    setOut(s => appendSerial(s, `${line}\n`))
  }
  return { running, ended, out, lit, waiting, warning, error, run, stop, clear, type }
}
