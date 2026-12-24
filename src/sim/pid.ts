/** Feedback control: a motor-driven arm that has to hold itself up, and a heated box. */

export interface Gains { p: number; i: number; d: number }

export interface ArmOptions {
  target?: number
  seconds?: number
  /** Hang an extra weight on the arm at this time. */
  loadAt?: number
}

const G = 9.81
const LENGTH = .25   // m
const MASS = .2      // kg at the tip
const EXTRA = .1     // kg
const FRICTION = .03 // N·m per rad/s
const MAX_TORQUE = 2 // N·m
export const ARM_DT = .002

/** An arm lifted by a motor from hanging down to `target` degrees above straight down. P is in thousandths of a N·m per degree. */
export function simulateArm({ p, i, d }: Gains, { target = 90, seconds = 5, loadAt }: ArmOptions = {}) {
  let angle = 0, speed = 0, sum = 0
  const points: { t: number; angle: number }[] = []
  let peak = 0
  for (let n = 0; n <= seconds / ARM_DT; n++) {
    const t = n * ARM_DT
    const mass = MASS + (loadAt !== undefined && t >= loadAt ? EXTRA : 0)
    const error = target - angle
    const wanted = (p * error + i * sum - d * speed) / 1000
    const torque = Math.max(-MAX_TORQUE, Math.min(MAX_TORQUE, wanted))
    // Stop the sum growing while the motor is already flat out.
    if (wanted === torque) sum += error * ARM_DT
    const rad = angle * Math.PI / 180
    const accel = (torque - mass * G * LENGTH * Math.sin(rad) - FRICTION * speed * Math.PI / 180) / (mass * LENGTH * LENGTH)
    speed += accel * 180 / Math.PI * ARM_DT
    angle += speed * ARM_DT
    if (loadAt === undefined || t < loadAt) peak = Math.max(peak, angle)
    if (n % 5 === 0) points.push({ t, angle })
  }
  const tail = points.filter(x => x.t > seconds - .6)
  const average = tail.reduce((s, x) => s + x.angle, 0) / tail.length
  const swing = Math.max(...tail.map(x => x.angle)) - Math.min(...tail.map(x => x.angle))
  const band = target * .05
  const late = points.findLast(x => (loadAt === undefined || x.t < loadAt) && Math.abs(x.angle - target) > band)
  return {
    points, target,
    final: average, error: target - average, swing,
    overshoot: Math.max(0, (peak - target) / target * 100),
    settled: late ? late.t : 0,
  }
}

export type HeatMode = 'off' | 'onoff' | 'p' | 'pi'

/** A small box with a heater. Room 20 °C, full power would reach 80 °C. The sensor lags behind the air. */
export function simulateHeater(mode: HeatMode, p: number, target = 50, minutes = 40) {
  const dt = 1
  let air = 20, sensor = 20, sum = 0, on = true, switches = 0
  const points: { t: number; temp: number; power: number }[] = []
  for (let s = 0; s <= minutes * 60; s += dt) {
    const error = target - sensor
    let power = 0
    if (mode === 'onoff') {
      const next: boolean = on ? error > -.5 : error > .5
      if (next !== on) switches++
      on = next
      power = on ? 1 : 0
    } else if (mode !== 'off') {
      const wanted = p / 100 * error + (mode === 'pi' ? sum : 0)
      power = Math.max(0, Math.min(1, wanted))
      if (mode === 'pi' && wanted === power) sum += error * dt * .00012
    }
    air += (20 + 60 * power - air) / 300 * dt
    sensor += (air - sensor) / 25 * dt
    if (s % 6 === 0) points.push({ t: s / 60, temp: air, power })
  }
  const tail = points.filter(x => x.t > minutes - 8)
  const average = tail.reduce((n, x) => n + x.temp, 0) / tail.length
  return { points, average, swing: Math.max(...tail.map(x => x.temp)) - Math.min(...tail.map(x => x.temp)), switches }
}
