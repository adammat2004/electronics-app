import { useState } from 'react'

/** Persist only the knobs and settings, never rendered frames or scope samples. */
export function useExperiment<T extends object>(id: string, initial: T) {
  const key = 'spark-lab-experiment-v1:' + id
  const [values, setValues] = useState<T>(() => {
    try {
      return { ...initial, ...JSON.parse(localStorage.getItem(key) ?? '{}') }
    } catch {
      return initial
    }
  })
  const change = (patch: Partial<T>) => {
    const next = { ...values, ...patch }
    setValues(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* Memory only. */ }
  }
  return [values, change, () => change(initial)] as const
}
