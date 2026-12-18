import { BB_H, BB_W, RAIL_HOLES, UNO_H, add, bbHole, bbRail, railHoleX, unoPin, type BbRow, type Point, type RailId } from './geometry'

export const UNO = { x: 40, y: 100 }
export const BB = { x: 430, y: 72 }
export const W = BB.x + BB_W + 16
export const H = Math.max(UNO.y + UNO_H, BB.y + BB_H) + 16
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
