import type { ReactNode } from 'react'
import Breadboard from './Breadboard'
import RaspberryPi from './RaspberryPi'
import { Wire } from './Parts'
import { BB_H, BB_W, PI_H, RAIL_HOLES, add, bbHole, bbRail, piPin, railHoleX, type BbRow, type Point, type RailId } from './geometry'

export const PI = { x: 30, y: 120 }
export const PI_BB = { x: 500, y: 72 }
const W = PI_BB.x + BB_W + 16
const H = Math.max(PI.y + PI_H, PI_BB.y + BB_H) + 16

export const piScene = {
  pin: (id: string): Point => add(PI, piPin(id)),
  hole: (row: BbRow, col: number): Point => add(PI_BB, bbHole(row, col)),
  railNear: (rail: RailId, col: number): Point => {
    const x = bbHole('a', col).x
    let best = 1
    for (let n = 1; n <= RAIL_HOLES; n++) if (Math.abs(railHoleX(n) - x) < Math.abs(railHoleX(best) - x)) best = n
    return add(PI_BB, bbRail(rail, best))
  },
}

/** Raspberry Pi next to a breadboard, with a GND pin already wired to the top − rail. */
export default function PiScene({ label, act, children }: { label: string; act: boolean; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ width: '100%', height: 'auto', background: '#EDEBE4', borderRadius: 10, display: 'block' }}>
      <rect width={W} height={H} fill="#ECEAE3" />
      <RaspberryPi x={PI.x} y={PI.y} act={act} />
      <Breadboard x={PI_BB.x} y={PI_BB.y} />
      {children}
      <Wire from={piScene.pin('P6')} to={add(PI_BB, bbRail('top-', 1))} color="#2B2D31" sag={-60} title="Black wire: GND (pin 6) to the ground (−) rail" />
    </svg>
  )
}
