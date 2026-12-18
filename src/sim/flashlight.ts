export interface LightSettings {
  closed: boolean
  reversed: boolean
  resistance: number
  parallel: boolean
}

/** Two 1.5 V cells and identical red LEDs. Fixed forward-drop teaching model. */
export function flashlight({ closed, reversed, resistance, parallel }: LightSettings) {
  const branch = closed && !reversed ? (3 - 2) * 1000 / resistance : 0
  return { branch, total: parallel ? branch * 2 : branch, brightness: Math.min(1, branch / 6) }
}
