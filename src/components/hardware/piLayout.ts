import { BB_H, BB_W, PI_H, RAIL_HOLES, add, bbHole, bbRail, piPin, railHoleX, type BbRow, type Point, type RailId } from './geometry'

export const PI = { x: 30, y: 120 }
export const PI_BB = { x: 500, y: 72 }
export const W = PI_BB.x + BB_W + 16
export const H = Math.max(PI.y + PI_H, PI_BB.y + BB_H) + 16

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
