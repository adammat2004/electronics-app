import Scene, { scene } from './hardware/Scene'
import { Led, Resistor, Wire } from './hardware/Parts'

export type LedState = 'on' | 'off' | 'dim'

export function ledBrightness(led: LedState) {
  return led === 'on' ? 1 : led === 'dim' ? 0.35 : 0
}

/** The LED half of every early project: pin 13 → 220 Ω → LED → ground rail. */
export function LedOnPin13({ led }: { led: LedState }) {
  return (
    <>
      <Resistor from={scene.hole('c', 2)} to={scene.hole('c', 6)} ohms={220} />
      <Led anode={scene.hole('e', 6)} cathode={scene.hole('e', 7)} brightness={ledBrightness(led)} />
      <Wire from={scene.pin('D13')} to={scene.hole('a', 2)} color="#E5484D" sag={-40} title="Red wire: pin 13 to breadboard column 2" />
      <Wire from={scene.hole('a', 7)} to={scene.groundNear(7)} color="#2B2D31" sag={-8} title="Black wire: column 7 to the ground (−) rail" />
    </>
  )
}

/** Arduino Uno pin 13 → 220 Ω resistor → LED → GND, wired on a half-size breadboard. */
export default function BlinkCircuit({ led }: { led: LedState }) {
  const state = led === 'on' ? 'lit' : led === 'dim' ? 'dimly lit' : 'off'
  return (
    <Scene label={`Arduino Uno pin 13 wired through a 220 ohm resistor to an LED on a breadboard, then back to ground. The LED is ${state}.`} ledL={led !== 'off'}>
      <LedOnPin13 led={led} />
    </Scene>
  )
}
