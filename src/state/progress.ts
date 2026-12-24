import { useEffect, useSyncExternalStore } from 'react'

export type LearnMode = 'sim' | 'build'

export interface Progress {
  mode: LearnMode
  done: Record<string, boolean>
  projectStep: Record<string, number>
  quiz: Record<string, Record<number, number>>
  sketches: Record<string, string>
  passed: Record<string, Record<number, boolean>>
  /** Steps of a lesson that have been read. */
  read?: Record<string, Record<number, boolean>>
  saved: Record<string, boolean>
  useOwnCircuit?: Record<string, boolean>
  lastProject?: string
  /** The learning path being followed. */
  track?: string
  name?: string
}

const KEY = 'spark-lab-progress-v1'
const EMPTY: Progress = { mode: 'sim', done: {}, projectStep: {}, quiz: {}, sketches: {}, passed: {}, saved: {} }

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const saved: Progress = { ...EMPTY, ...JSON.parse(raw) }
    // Preserve completed steps from saves made before individual checks existed.
    const passed = { ...saved.passed }
    for (const [id, step] of Object.entries(saved.projectStep)) {
      if (!passed[id] && step > 0) passed[id] = Object.fromEntries(Array.from({ length: Math.min(100, step) }, (_, i) => [i, true]))
    }
    return { ...saved, passed }
  } catch {
    return EMPTY
  }
}

const listeners = new Set<() => void>()
let current = load()
const snapshot = () => current
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function update(fn: (p: Progress) => Progress) {
  const next = fn(current)
  if (next === current) return
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage full or disabled: keep progress in memory only.
  }
  listeners.forEach(l => l())
}

export function useProgress() {
  return [useSyncExternalStore(subscribe, snapshot), update] as const
}

export function useProjectProgress(id: string) {
  const state = useProgress()
  useEffect(() => {
    update(p => p.done[id] || (p.lastProject === id && id in p.projectStep) ? p : {
      ...p, lastProject: id, projectStep: { ...p.projectStep, [id]: p.projectStep[id] ?? 0 },
    })
  }, [id])
  return state
}
