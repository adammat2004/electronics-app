import type { ReactNode } from 'react'
import Breadboard from './Breadboard'
import RaspberryPi from './RaspberryPi'
import { Wire } from './Parts'
import { add, bbRail } from './geometry'
import { PI, PI_BB, piScene, W, H } from './piLayout'

/** Raspberry Pi next to a breadboard, with a GND pin already wired to the top − rail. */
export default function PiScene({ label, act, children }: { label: string; act: boolean; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ width: '100%', height: 'auto', borderRadius: 10, display: 'block' }}>
      <RaspberryPi x={PI.x} y={PI.y} act={act} />
      <Breadboard x={PI_BB.x} y={PI_BB.y} />
      {children}
      <Wire from={piScene.pin('P6')} to={add(PI_BB, bbRail('top-', 1))} color="#2B2D31" sag={-60} title="Black wire: GND (pin 6) to the ground (−) rail" />
    </svg>
  )
}
