import { describe, expect, it } from 'vitest'
import { BUILD_CHALLENGES } from './builds'
import { WIRING, matches } from './wiring'
import { checkBuild, LEGS_TO_CLICK, placementProblem, type Placed } from '../sim/build'
import { unoPin } from '../components/hardware/geometry'

describe('placement guides', () => {
  for (const challenge of BUILD_CHALLENGES) {
    it(`${challenge.title} can be built with the suggested holes and passes the electrical check`, () => {
      const parts: Placed[] = []
      const guide = WIRING[challenge.id]
      for (const target of guide) {
        expect(guide.find(t => !parts.some(p => matches(p,t)))).toBe(target)
        const clicks = target.legs.slice(0, LEGS_TO_CLICK[target.kind])
        clicks.forEach((point,i) => {
          if (point.startsWith('uno:')) expect(unoPin(point.slice(4))).toBeDefined()
          expect(placementProblem(target.kind, clicks.slice(0,i), point, parts)).toBeNull()
        })
        parts.push({ ...target, id: String(parts.length) })
      }
      const result = checkBuild(parts, challenge)
      expect(result.messages).toEqual([])
      expect(result.ok).toBe(true)
    })
  }
})
