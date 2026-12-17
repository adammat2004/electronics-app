import type { ReactNode } from 'react'
import ArduinoUno from './ArduinoUno'
import Breadboard from './Breadboard'
import { Wire } from './Parts'
import { BB_H, BB_W, RAIL_HOLES, UNO_H, add, bbHole, bbRail, railHoleX, unoPin, type BbRow, type Point, type RailId } from './geometry'

export const UNO = { x: 40, y: 100 }
export const BB = { x: 430, y: 72 }
const W = BB.x + BB_W + 16
const H = Math.max(UNO.y + UNO_H, BB.y + BB_H) + 16
/** Where parts that sit on the desk (servos, motors) go, below the breadboard. */
export const DESK_Y = BB.y + BB_H + 70
export const DESK_H = 140
/** A 16×2 LCD is big (80 × 36 mm), so scenes with one get a deeper desk. */
export const LCD_DESK_H = 250
/** Centre of an LCD lying on the deep desk. */
export const LCD_Y = H + LCD_DESK_H / 2 + 6

export const scene = {
  pin: (id: string): Point => add(UNO, unoPin(id)),
  hole: (row: BbRow, col: number): Point => add(BB, bbHole(row, col)),
  /** The ground-rail hole nearest a terminal column, for short jumpers. */
  groundNear: (col: number): Point => scene.railNear('top-', col),
  /** The hole of a rail nearest a terminal column. */
  railNear: (rail: RailId, col: number): Point => {
    const x = bbHole('a', col).x
    let best = 1
    for (let n = 1; n <= RAIL_HOLES; n++) if (Math.abs(railHoleX(n) - x) < Math.abs(railHoleX(best) - x)) best = n
    return add(BB, bbRail(rail, best))
  },
  rail: (rail: RailId, n: number): Point => add(BB, bbRail(rail, n)),
}

/** Arduino Uno next to a breadboard, with GND already wired to the top − rail. */
export default function Scene({ label, ledL, children, desk = false }: { label: string; ledL: boolean; children: ReactNode; desk?: boolean | 'lcd' }) {
  const h = H + (desk === 'lcd' ? LCD_DESK_H : desk ? DESK_H : 0)
  return (
    <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label} style={{ width: '100%', height: 'auto', background: '#EDEBE4', borderRadius: 10, display: 'block' }}>
      <defs>
        <pattern id="desk" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#ECEAE3" />
          <path d="M0 24 L24 0" stroke="#E4E1D8" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={h} fill="url(#desk)" />
      <ArduinoUno x={UNO.x} y={UNO.y} ledL={ledL} />
      <Breadboard x={BB.x} y={BB.y} />
      {children}
      <Wire from={scene.pin('GND_TOP')} to={add(BB, bbRail('top-', 1))} color="#2B2D31" sag={-62} title="Black wire: GND to the ground (−) rail" />
    </svg>
  )
}
