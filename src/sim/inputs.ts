import type { Look } from '../components/AnalogCircuits'
import type { Project } from '../content/projects'
import { echoMicros, esp32Tmp36Reading, lightReading, potReading, tmp36Reading } from './analog'

/** The parts of a project that feed signals into the board. */
export type Wiring = Pick<Project, 'lang' | 'buttonPin' | 'analog' | 'env' | 'board' | 'sonar' | 'motionPin' | 'oled' | 'rover'>

export const START_LOOK: Look = { pot: 0.5, light: 0.7, temp: 21, humidity: 48, pressure: 1013, distance: 90, motion: false }

/** What the circuit around the board puts on its pins, given where the sliders and button are now. */
export function circuitInputs({ lang, buttonPin, analog, env, board, sonar, motionPin, oled }: Wiring, source: {
  look: () => Look
  pressed: () => boolean
  now: () => number
  /** Distance to the nearest thing, when it isn't set by a slider. */
  range?: () => number
  /** Real sensors wobble a little. */
  noise?: () => number
}) {
  const { look, pressed, now, range, noise = () => 0 } = source
  let motionUntil = 0
  return {
    readAnalog: (pin: number) => {
      const c = analog?.find(a => a.pin === pin)
      if (!c) return null
      const l = look()
      return c.kind === 'pot' ? potReading(l.pot) : c.kind === 'light' ? lightReading(l.light) : board === 'esp32' ? esp32Tmp36Reading(l.temp) : tmp36Reading(l.temp)
    },
    readInput: (pin: number): 0 | 1 | null => {
      if (pin === motionPin) {
        // A PIR module holds its output HIGH for a few seconds after the last movement.
        if (look().motion) motionUntil = now() + 2500
        return now() < motionUntil ? 1 : 0
      }
      return buttonPin === pin && pressed() ? 0 : null
    },
    readPulse: (pin: number, fired: ReadonlySet<number>) =>
      sonar && pin === sonar.echo && fired.has(sonar.trig) ? echoMicros(range ? range() : look().distance) : null,
    readEnv: () => {
      const l = look()
      return { temperature: l.temp + noise(), humidity: l.humidity + noise() * 4, pressure: l.pressure * 100 + noise() * 30 }
    },
    i2c: (addr: number) => !!env && (addr === 0x76 || (lang !== 'python' && addr === 0x27)) || (!!oled && addr === 0x3c),
  }
}
