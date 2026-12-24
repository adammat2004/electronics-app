import { random } from './ml'

/** Models behind the wheel encoder, motion sensor, drone and GPS lessons. */

export const TICKS_PER_TURN = 360, WHEEL_MM = 65, TRACK = .15
/** Metres rolled for one encoder tick. */
export const TICK_M = Math.PI * WHEEL_MM / 1000 / TICKS_PER_TURN

export interface Drive {
  /** Correct the steering from the difference in ticks. 0 leaves the wheels alone. */
  p: number
  i: number
  /** Metres to drive before stopping. */
  goal: number
  /** Metres before the goal at which it starts to slow down. */
  ramp: number
  /** How strong the left motor is compared with the right. */
  weak?: number
  /** A rug under the left wheel, from 0.8 to 1.4 m, takes away a third of its speed. */
  rug?: boolean
}

/** Drive a two-wheeled robot. It checks its encoders 20 times a second and its motors take a moment to respond. */
export function drive({ p, i, goal, ramp, weak = .88, rug = false }: Drive) {
  const dt = .01
  let x = 0, y = 0, heading = 0, left = 0, right = 0, vl = 0, vr = 0, ul = 0, ur = 0, sum = 0, t = 0, stopped = false
  const points: [number, number][] = [[0, 0]], turns: number[] = [0]
  for (let n = 0; t < 14; n++, t = n * dt) {
    if (n % 5 === 0) {
      const ticks = [Math.floor(left / TICK_M), Math.floor(right / TICK_M)]
      const done = (ticks[0] + ticks[1]) / 2 * TICK_M, behind = ticks[0] - ticks[1]
      stopped ||= done >= goal
      sum += behind * .05
      const base = stopped ? 0 : ramp > 0 ? Math.max(.15, Math.min(1, (goal - done) / ramp)) : 1
      const turn = stopped ? 0 : (p * behind + i * sum) / 100
      ul = Math.max(0, Math.min(1.3, base * .75 - turn))
      ur = Math.max(0, Math.min(1.3, base * .75 + turn))
    }
    const grip = rug && x > .8 && x < 1.4 ? .67 : 1
    vl += (ul * weak * grip * .6 - vl) * dt / .18
    vr += (ur * .6 - vr) * dt / .18
    left += vl * dt
    right += vr * dt
    heading += (vr - vl) / TRACK * dt
    x += (vl + vr) / 2 * Math.cos(heading) * dt
    y += (vl + vr) / 2 * Math.sin(heading) * dt
    if (n % 4 === 0) { points.push([x, y]); turns.push(heading) }
    if (stopped && vl + vr < .002) break
  }
  // How far the nose swings from side to side once it has settled into its run.
  const run = turns.slice(Math.floor(turns.length * .3), Math.floor(turns.length * .75))
  return { points, side: y, along: x, heading: heading * 180 / Math.PI, seconds: t, weave: (Math.max(...run) - Math.min(...run)) * 180 / Math.PI }
}

/** Two tilt sensors on something that rocks: the gyro drifts, the accelerometer shakes. `trust` is the gyro’s share. */
export function blendTilt(trust: number, seconds = 20) {
  const { normal } = random(5), dt = .02
  let gyroOnly = 0, blended = 0
  const points = Array.from({ length: seconds / dt }, (_, k) => {
    const t = k * dt, real = 20 * Math.sin(t * .9) * (t > 3 ? 1 : 0), before = 20 * Math.sin((t - dt) * .9) * (t - dt > 3 ? 1 : 0)
    const gyro = (real - before) / dt + 1.5 + normal() * 2
    const accel = real + normal() * 7
    gyroOnly += gyro * dt
    blended = trust * (blended + gyro * dt) + (1 - trust) * accel
    return { t, real, gyro: gyroOnly, accel, blended }
  })
  const late = points.filter(q => q.t > 8), error = late.map(q => q.blended - q.real)
  const bias = error.reduce((a, b) => a + b) / error.length
  return { points, off: Math.sqrt(error.reduce((s, e) => s + e * e, 0) / error.length), bias: Math.abs(bias), shake: Math.sqrt(error.reduce((s, e) => s + (e - bias) ** 2, 0) / error.length) }
}

export interface Hover { p: number; d: number; trust: number; gust?: boolean; start?: number }
/** A drone’s tilt, corrected 200 times a second from a blended gyro and accelerometer. Its motors take 40 ms to respond. */
export function hover({ p, d, trust, gust = false, start = 0 }: Hover, seconds = 10) {
  const dt = .005, inertia = .006, { normal } = random(8)
  let angle = start, rate = 0, push = 0, estimate = start
  const points: [number, number][] = []
  for (let k = 0; k * dt < seconds; k++) {
    const t = k * dt
    const gyro = rate + 1.2 + normal() * 1.5, accel = angle + normal() * 15
    estimate = trust * (estimate + gyro * dt) + (1 - trust) * accel
    const wanted = Math.max(-.35, Math.min(.35, -(p * estimate + d * gyro) / 1000))
    push += (wanted - push) * dt / .04
    const wind = gust && t > 4 && t < 4.4 ? .06 : 0
    rate += (push + wind - rate * .00001) / inertia * 180 / Math.PI * dt
    angle += rate * dt
    if (Math.abs(angle) > 90) { points.push([t, Math.sign(angle) * 90]); return { points, crashed: true, lean: 90, wobble: 90, worst: 90, settles: seconds } }
    if (k % 4 === 0) points.push([t, angle])
  }
  const tail = points.filter(q => q[0] > seconds - 2.5).map(q => q[1]), lean = tail.reduce((a, b) => a + b) / tail.length
  const from = gust ? 4 : 0, outside = points.findLast(q => q[0] >= from && Math.abs(q[1]) > 5)
  return { points, crashed: false, lean: Math.abs(lean), wobble: Math.max(...tail) - Math.min(...tail), worst: Math.max(...points.filter(q => q[0] >= from).map(q => Math.abs(q[1]))), settles: outside ? outside[0] - from : 0 }
}

/** Which way each motor must change, in the order front left, front right, back left, back right. */
export const MIX = {
  roll: [1, -1, 1, -1],
  pitch: [-1, -1, 1, 1],
  yaw: [-1, 1, 1, -1],
}

/** Satellites on a simplified flat map, in thousands of kilometres, and the place to find. */
export const SATELLITES = [[3, 11], [17, 13], [24, 4]] as const
export const PLACE = [9, 5] as const
export const distanceTo = ([x, y]: readonly [number, number], n: number) => Math.hypot(x - SATELLITES[n][0], y - SATELLITES[n][1])
