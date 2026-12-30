/** Small models behind the embedded lessons and projects. Times are in milliseconds unless they say otherwise. */

/** The line level over one serial frame: start bit, eight data bits (smallest first), stop bit. One unit is one bit. */
export function uartFrame(byte: number): [number, number][] {
  return [[0, 1], [1, 0], ...Array.from({ length: 8 }, (_, i) => [i + 2, byte >> i & 1] as [number, number]), [10, 1]]
}

/** What a receiver makes of a frame when its clock runs at `ratio` times the sender's. It looks at the middle of each bit it expects. */
export function uartRead(byte: number, ratio: number) {
  const frame = uartFrame(byte)
  const level = (t: number) => frame.findLast(([from]) => from <= t)?.[1] ?? 1
  const at = Array.from({ length: 9 }, (_, i) => 1 + (i + 1.5) / ratio)
  return { byte: at.slice(0, 8).reduce((sum, t, i) => sum + (level(t) << i), 0), framed: level(at[8]) === 1, at }
}

/** Average current in mA for a board that wakes regularly. */
export const averageCurrent = (awakeMA: number, awakeS: number, everyS: number, sleepMA: number) =>
  (awakeMA * Math.min(awakeS, everyS) + sleepMA * Math.max(0, everyS - awakeS)) / everyS

export interface Job {
  name: string
  every: number
  run: number
  /** The latest a job may finish after it becomes due. */
  deadline: number
  /** A larger number wins the processor. */
  priority?: number
  offset?: number
  /** How long, from the start of the job, it holds the shared bus. */
  bus?: number
}

/** Run jobs on one processor, millisecond by millisecond: in a simple loop, or as tasks where the highest priority always goes first. */
export function schedule(jobs: Job[], mode: 'loop' | 'tasks', end: number, inherit = true) {
  const state = jobs.map(j => ({ due: [] as number[], left: 0, held: false, worst: 0, blocks: [] as { from: number; to: number }[], priority: j.priority ?? 0 }))
  let current = -1, turn = 0, owner = -1
  for (let t = 0; t < end; t++) {
    jobs.forEach((j, i) => { if (t >= (j.offset ?? 0) && (t - (j.offset ?? 0)) % j.every === 0) state[i].due.push(t) })
    const waiting = (i: number) => state[i].due.length > 0
    const needsBus = (i: number) => (jobs[i].bus ?? 0) > 0 && jobs[i].run - state[i].left < jobs[i].bus!
    for (let i = 0; i < jobs.length; i++) if (waiting(i) && !state[i].left) state[i].left = jobs[i].run
    if (mode === 'loop') {
      if (current < 0) for (let n = 0; n < jobs.length; n++) {
        const i = (turn + n) % jobs.length
        if (waiting(i)) { current = i; turn = i + 1; break }
      }
    } else {
      const blocked = (i: number) => needsBus(i) && owner >= 0 && owner !== i
      const rank = (i: number) => Math.max(jobs[i].priority ?? 0, inherit && i === owner ? Math.max(0, ...jobs.map((j, k) => waiting(k) && blocked(k) ? j.priority ?? 0 : 0)) : 0)
      current = -1
      for (let i = 0; i < jobs.length; i++) if (waiting(i) && !blocked(i) && (current < 0 || rank(i) > rank(current))) current = i
    }
    if (current < 0) continue
    const s = state[current]
    if (needsBus(current)) owner = current
    const last = s.blocks.at(-1)
    if (last?.to === t) last.to++
    else s.blocks.push({ from: t, to: t + 1 })
    s.left--
    if (owner === current && !needsBus(current)) owner = -1
    if (!s.left) {
      s.worst = Math.max(s.worst, t + 1 - s.due.shift()!)
      current = -1
    }
  }
  const load = jobs.reduce((sum, j) => sum + j.run / j.every, 0)
  return { load, jobs: jobs.map((j, i) => {
    const worst = Math.max(state[i].worst, state[i].due.length ? end - state[i].due[0] : 0)
    return { name: j.name, blocks: state[i].blocks, worst, late: worst > j.deadline }
  }) }
}

/** A lookup table's output. The first input is the leftmost column, so it counts most. */
export const lut = (table: number[], inputs: number[]) => table[inputs.reduce((n, bit) => n * 2 + bit, 0)]

export interface Chip { s1: number[]; s0: number[]; red: number[]; amber: number[]; green: number[]; memory: number[] }

/** Step the traffic light chip through its clock ticks. `pressed` says when somebody holds the button. */
export function runChip(chip: Chip, ticks: number, { button, remember, pressed }: { button: boolean; remember: boolean; pressed: (tick: number) => boolean }) {
  let s1 = 0, s0 = 0, saved = 0
  return Array.from({ length: ticks }, (_, t) => {
    const b = pressed(t) ? 1 : 0, now = [s1, s0]
    const red = lut(chip.red, now), out = { state: s1 * 2 + s0, red, amber: lut(chip.amber, now), green: lut(chip.green, now), button: b, saved }
    const call = !button ? 1 : remember ? saved : b
    const next = [lut(chip.s1, [call, s1, s0]), lut(chip.s0, [call, s1, s0]), lut(chip.memory, [b, saved, red])]
    ;[s1, s0, saved] = next
    return out
  })
}

/** Nodes send their 11-bit IDs together. A 0 beats a 1 on the wire, and whoever loses stops talking. */
export function arbitrate(ids: (number | null)[]) {
  const lost: number[] = ids.map(id => id === null ? -1 : 11)
  const bus: number[] = []
  for (let bit = 0; bit < 11; bit++) {
    const sent = ids.map((id, i) => id === null || lost[i] < bit ? 1 : id >> (10 - bit) & 1)
    const level = Math.min(...sent)
    bus.push(level)
    ids.forEach((id, i) => { if (id !== null && lost[i] === 11 && sent[i] > level) lost[i] = bit })
  }
  return { bus, lost, winners: ids.flatMap((id, i) => id !== null && lost[i] === 11 ? [i] : []) }
}

/** Bits on the wire for a CAN message, with its header and an allowance for stuffed bits. */
export const canBits = (bytes: number) => Math.round((47 + bytes * 8) * 1.1)

export interface Car { speed: number; revs: number; brake: boolean; door: boolean; lights: boolean }
export const CAR_IDS = { brake: 0x0a4, revs: 0x1a0, speed: 0x224, lights: 0x2f0, doors: 0x3d8 }

/** What each computer in the car is sending. `tick` moves the counters that some messages carry. */
export function carMessages(car: Car, tick: number) {
  const word = (v: number) => [v >> 8 & 255, v & 255]
  const kmh = Math.round(car.speed * 100), rpm = Math.round(car.revs * 4)
  return [
    { id: CAR_IDS.brake, every: 10, bytes: [car.brake ? 0x41 : 0x40, tick & 15] },
    { id: CAR_IDS.revs, every: 10, bytes: [0x20, ...word(rpm), tick * 3 & 255] },
    { id: CAR_IDS.speed, every: 20, bytes: [0x00, 0x5a, ...word(kmh), 0x00, tick & 255] },
    { id: CAR_IDS.lights, every: 100, bytes: [car.lights ? 0x12 : 0x10, 0x00] },
    { id: CAR_IDS.doors, every: 200, bytes: [car.door ? 0x01 : 0x00, 0x7f, 0x00] },
  ]
}
export const hex = (v: number, digits = 2) => v.toString(16).toUpperCase().padStart(digits, '0')
