import Scene, { scene } from './hardware/Scene'
import { Led, Resistor, Wire } from './hardware/Parts'

/** Brightness of the LED on each pin, 0 (off) to 1 (full). */
export type Brightness = (pin: number) => number

export function describeLight(b: number) {
  return b >= 0.95 ? 'lit' : b > 0.02 ? `lit at ${Math.round(b * 100)}% brightness` : 'off'
}

const WIRE_COLORS: Record<number, string> = { 13: '#E5484D', 12: '#E5484D', 11: '#F08A24', 10: '#3A9A47', 9: '#E5484D' }

/**
 * One LED circuit on the breadboard: pin → wire to column `col` → 220 Ω
 * resistor to `col + 4` → LED (long leg `col + 4`, short leg `col + 5`) →
 * jumper to the ground rail.
 */
export function LedOn({ pin, col, color = '#FF3B30', brightness }: { pin: number; col: number; color?: string; brightness: number }) {
  return (
    <>
      <Resistor from={scene.hole('c', col)} to={scene.hole('c', col + 4)} ohms={220} />
      <Led anode={scene.hole('e', col + 4)} cathode={scene.hole('e', col + 5)} color={color} brightness={brightness} />
      <Wire from={scene.pin(`D${pin}`)} to={scene.hole('a', col)} color={WIRE_COLORS[pin] ?? '#E5484D'} sag={-40 - (13 - pin) * 14} title={`Wire: pin ${pin} to breadboard column ${col}`} />
      <Wire from={scene.hole('a', col + 5)} to={scene.groundNear(col + 5)} color="#2B2D31" sag={-8} title={`Black wire: column ${col + 5} to the ground (−) rail`} />
    </>
  )
}

/** Arduino Uno pin 13 → 220 Ω resistor → LED → GND, wired on a half-size breadboard. */
export default function BlinkCircuit({ brightness }: { brightness: Brightness }) {
  const b = brightness(13)
  return (
    <Scene label={`Arduino Uno pin 13 wired through a 220 ohm resistor to an LED on a breadboard, then back to ground. The LED is ${describeLight(b)}.`} ledL={b > 0.02}>
      <LedOn pin={13} col={2} brightness={b} />
    </Scene>
  )
}

/** LED on PWM pin 9, for fading. */
export function FaderCircuit({ brightness }: { brightness: Brightness }) {
  const b = brightness(9)
  return (
    <Scene label={`Arduino Uno pin 9 wired through a 220 ohm resistor to an LED. The LED is ${describeLight(b)}.`} ledL={false}>
      <LedOn pin={9} col={2} brightness={b} />
    </Scene>
  )
}

/** Red, yellow and green LEDs on pins 12, 11 and 10. */
export function TrafficCircuit({ brightness }: { brightness: Brightness }) {
  const r = brightness(12)
  const y = brightness(11)
  const g = brightness(10)
  return (
    <Scene label={`Traffic light: red LED on pin 12 is ${describeLight(r)}, amber on pin 11 is ${describeLight(y)}, green on pin 10 is ${describeLight(g)}.`} ledL={false}>
      <LedOn pin={12} col={2} color="#FF3B30" brightness={r} />
      <LedOn pin={11} col={9} color="#FFC21A" brightness={y} />
      <LedOn pin={10} col={16} color="#2BD46A" brightness={g} />
    </Scene>
  )
}
