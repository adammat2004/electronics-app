import { useCallback, useEffect, useState } from 'react'

export type LearnMode = 'sim' | 'build'

export interface Progress {
  mode: LearnMode
  done: Record<string, boolean> // item id -> completed
  projectStep: Record<string, number> // project id -> current step index
  quiz: Record<string, Record<number, number>> // lesson id -> question -> picked option
  sketches: Record<string, string> // project id -> user's edited code
  passed: Record<string, Record<number, boolean>> // project id -> step index -> task passed
}

const KEY = 'spark-lab-progress-v1'
const EMPTY: Progress = { mode: 'sim', done: {}, projectStep: {}, quiz: {}, sketches: {}, passed: {} }

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch {
    return EMPTY
  }
}

const listeners = new Set<(p: Progress) => void>()
let current: Progress = typeof localStorage === 'undefined' ? EMPTY : load()

function save(next: Progress) {
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage full or disabled: keep progress in memory only.
  }
  listeners.forEach((l) => l(next))
}

/** Shared progress saved in the browser. Every component sees the same state. */
export function useProgress() {
  const [p, setP] = useState(current)
  useEffect(() => {
    listeners.add(setP)
    return () => {
      listeners.delete(setP)
    }
  }, [])
  const update = useCallback((fn: (p: Progress) => Progress) => save(fn(current)), [])
  return [p, update] as const
}

export function resetProgress() {
  save(EMPTY)
}
