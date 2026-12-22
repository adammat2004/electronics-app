import { useEffect, useRef, useState } from 'react'
import { judge, type CodeTest, type Lang, type Verdict } from './coding'
import { useCodeRun } from './useCodeRun'

/** Runs code and marks it: one button does both, and the result waits until there is something to see. */
export function useMarkedRun(lang: Lang, code: string, tests: CodeTest[], onPass: () => void) {
  const sim = useCodeRun(lang)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [pending, setPending] = useState<Verdict | null>(null)
  const passed = useRef(onPass)
  useEffect(() => { passed.current = onPass })
  const reveal = pending && (sim.ended || !!sim.error)
  useEffect(() => {
    if (!pending || (sim.waiting && !reveal)) return
    const t = setTimeout(() => {
      setPending(null)
      setVerdict(pending)
      if (pending.ok) passed.current()
    }, reveal ? 150 : lang === 'python' ? 4000 : 900)
    return () => clearTimeout(t)
  }, [pending, reveal, sim.waiting, lang])
  const reset = () => {
    sim.clear()
    setVerdict(null)
    setPending(null)
  }
  const run = () => {
    setVerdict(null)
    sim.run(code)
    setPending(judge(lang, code, tests))
  }
  return { ...sim, run, reset, verdict }
}

export type MarkedRun = ReturnType<typeof useMarkedRun>
