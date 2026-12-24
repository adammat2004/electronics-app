/** Where the interpreters get the time from, so a program can also run instantly. */
export interface Clock {
  now: () => number
  later: (fn: () => void, ms: number) => number
  cancel: (id: number) => void
}

export const REAL_TIME: Clock = {
  now: () => Date.now(),
  later: (fn, ms) => setTimeout(fn, ms) as unknown as number,
  cancel: (id) => clearTimeout(id),
}

/** A clock that jumps straight to the next thing due. Call run() to let `ms` of its time pass. */
export function fastClock() {
  let t = 0
  let next = 1
  const queue = new Map<number, { at: number; fn: () => void }>()
  return {
    now: () => t,
    later: (fn: () => void, ms: number) => {
      queue.set(next, { at: t + Math.max(0, ms), fn })
      return next++
    },
    cancel: (id: number) => { queue.delete(id) },
    run(ms: number, until: () => boolean = () => false) {
      const end = t + ms
      while (!until()) {
        let first: [number, { at: number; fn: () => void }] | null = null
        for (const item of queue) if (!first || item[1].at < first[1].at) first = item
        if (!first || first[1].at > end) {
          t = end
          break
        }
        queue.delete(first[0])
        t = first[1].at
        first[1].fn()
      }
    },
  }
}
