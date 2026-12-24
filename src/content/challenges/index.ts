import { ARDUINO_CHALLENGES } from './arduino'
import { KIT_CHALLENGES } from './kit'
import { PI_CHALLENGES } from './pi'
import type { ProjectChallenges } from './types'

export type { Challenge } from './types'

export const CHALLENGES: Record<string, ProjectChallenges> = { ...ARDUINO_CHALLENGES, ...PI_CHALLENGES, ...KIT_CHALLENGES }
