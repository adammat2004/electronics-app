import ArduinoUno from './hardware/ArduinoUno'
import Breadboard from './hardware/Breadboard'
import { Led, Resistor, Wire } from './hardware/Parts'
import { BB_H, BB_W, RAIL_HOLES, add, bbHole, bbRail, railHoleX, unoPin, UNO_H } from './hardware/geometry'

export type LedState = 'on' | 'off' | 'dim'

const UNO = { x: 40, y: 100 }
const BB = { x: 430, y: 72 }
const W = BB.x + BB_W + 16
const H = Math.max(UNO.y + UNO_H, BB.y + BB_H) + 16

/** Arduino Uno pin 13 → 220 Ω resistor → LED → GND, wired on a half-size breadboard. */
export default function BlinkCircuit({ led }: { led: LedState }) {
  const brightness = led === 'on' ? 1 : led === 'dim' ? 0.35 : 0
  const pin13 = add(UNO, unoPin('D13'))
  const gnd = add(UNO, unoPin('GND_TOP'))
  const hole = (r: Parameters<typeof bbHole>[0], c: number) => add(BB, bbHole(r, c))
  // The rail hole nearest a terminal column, for short jumpers.
  const railNear = (col: number) => {
    const x = bbHole('a', col).x
    let best = 1
    for (let n = 1; n <= RAIL_HOLES; n++) if (Math.abs(railHoleX(n) - x) < Math.abs(railHoleX(best) - x)) best = n
    return add(BB, bbRail('top-', best))
  }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Arduino Uno pin 13 wired through a 220 ohm resistor to an LED on a breadboard, then back to ground. The LED is ${led === 'on' ? 'lit' : led === 'dim' ? 'dimly lit' : 'off'}.`}
      style={{ width: '100%', height: 'auto', background: '#EDEBE4', borderRadius: 10, display: 'block' }}
    >
      <defs>
        <pattern id="desk" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#ECEAE3" />
          <path d="M0 24 L24 0" stroke="#E4E1D8" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#desk)" />
      <ArduinoUno x={UNO.x} y={UNO.y} ledL={led !== 'off'} />
      <Breadboard x={BB.x} y={BB.y} />
      <Resistor from={hole('c', 2)} to={hole('c', 6)} ohms={220} />
      <Led anode={hole('e', 6)} cathode={hole('e', 7)} brightness={brightness} />
      <Wire from={pin13} to={hole('a', 2)} color="#E5484D" sag={-40} title="Red wire: pin 13 to breadboard column 2" />
      <Wire from={hole('a', 7)} to={railNear(7)} color="#2B2D31" sag={-8} title="Black wire: column 7 to the ground (−) rail" />
      <Wire from={gnd} to={add(BB, bbRail('top-', 1))} color="#2B2D31" sag={-62} title="Black wire: GND to the ground (−) rail" />
    </svg>
  )
}
