import type { PinState } from './sketch'

/** A two-wheeled robot seen from above. Distances in cm, heading in radians clockwise from east. */
export interface RoverState {
  x: number
  y: number
  heading: number
  /** Touching something. */
  stuck: boolean
}

export const ARENA = { w: 240, h: 150 }
export const BOXES = [
  { x: 92, y: 0, w: 26, h: 56, label: 'sofa' },
  { x: 150, y: 92, w: 34, h: 30, label: 'box' },
  { x: 34, y: 104, w: 28, h: 20, label: 'bag' },
]
export const ROVER_R = 10
export const ROVER_START: RoverState = { x: 28, y: 74, heading: 0, stuck: false }
const TRACK = 13
/** cm/s with the PWM at 255. */
const TOP_SPEED = 42

/** Which pins the TB6612 driver's two channels are wired to. */
const LEFT = { pwm: 5, in1: 7, in2: 8 }
const RIGHT = { pwm: 6, in1: 9, in2: 10 }

function wheel(pins: Record<number, PinState>, m: typeof LEFT) {
  const a = !!pins[m.in1]?.high, b = !!pins[m.in2]?.high
  const p = pins[m.pwm]
  const power = p?.pwm !== undefined ? p.pwm / 255 : p?.high ? 1 : 0
  // Below about 20% the motors only hum.
  return a === b || power < .2 ? 0 : (a ? 1 : -1) * power
}
/** Wheel speeds from −1 to 1. */
export const wheels = (pins: Record<number, PinState>) => ({ left: wheel(pins, LEFT), right: wheel(pins, RIGHT) })

function blocked(x: number, y: number) {
  if (x < ROVER_R || y < ROVER_R || x > ARENA.w - ROVER_R || y > ARENA.h - ROVER_R) return true
  return BOXES.some(b => Math.hypot(x - Math.max(b.x, Math.min(x, b.x + b.w)), y - Math.max(b.y, Math.min(y, b.y + b.h))) < ROVER_R)
}

export function driveRover(s: RoverState, pins: Record<number, PinState>, seconds: number): RoverState {
  const { left, right } = wheels(pins)
  if (!left && !right) return s
  const v = (left + right) / 2 * TOP_SPEED
  const heading = s.heading + (left - right) * TOP_SPEED / TRACK * seconds
  const x = s.x + Math.cos(heading) * v * seconds
  const y = s.y + Math.sin(heading) * v * seconds
  if (!blocked(x, y)) return { x, y, heading, stuck: false }
  // Whatever it touches pushes it back out: a graze slides along, a head-on hit stops it.
  const out = pushOut(x, y)
  return { ...(blocked(out.x, out.y) ? { x: s.x, y: s.y } : out), heading, stuck: true }
}

function pushOut(x: number, y: number) {
  const clear = ROVER_R + .01
  for (const b of BOXES) {
    const nx = Math.max(b.x, Math.min(x, b.x + b.w)), ny = Math.max(b.y, Math.min(y, b.y + b.h))
    const d = Math.hypot(x - nx, y - ny)
    if (!d || d >= clear) continue
    x = nx + (x - nx) / d * clear
    y = ny + (y - ny) / d * clear
  }
  return { x: Math.max(clear, Math.min(ARENA.w - clear, x)), y: Math.max(clear, Math.min(ARENA.h - clear, y)) }
}

const inside = (x: number, y: number) => x > 0 && y > 0 && x < ARENA.w && y < ARENA.h
  && !BOXES.some(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)

/** What the ultrasonic sensor on the front sees: the nearest thing in a 15° cone. */
export function rangeAhead({ x, y, heading }: RoverState) {
  let best = 400
  for (const off of [-.13, -.065, 0, .065, .13]) {
    const dx = Math.cos(heading + off), dy = Math.sin(heading + off)
    let d = ROVER_R
    while (d < best + ROVER_R && inside(x + dx * d, y + dy * d)) d += .5
    best = Math.min(best, d - ROVER_R)
  }
  return Math.max(2, best)
}
