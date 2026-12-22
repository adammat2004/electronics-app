/** A 555 timer running as an oscillator. `ra` and `rb` in ohms, `c` in farads. */
export interface Timer555 {
  ra: number
  rb: number
  c: number
  /** A diode across RB makes the capacitor charge through RA alone. */
  diode?: boolean
}

const LN2 = Math.log(2)

export function timer555({ ra, rb, c, diode = false }: Timer555) {
  const high = LN2 * (diode ? ra : ra + rb) * c
  const low = LN2 * rb * c
  const period = high + low
  return { high, low, period, hz: 1 / period, bpm: 60 / period, duty: high / period }
}

/** Capacitor and output voltage over `seconds`, starting as the capacitor passes a third of the supply. */
export function trace555(t: Timer555, seconds: number, supply = 9, samples = 480) {
  const { high, low, period } = timer555(t)
  return Array.from({ length: samples + 1 }, (_, i) => {
    const time = i / samples * seconds
    const at = time % period
    const on = at < high
    const cap = on ? supply * (1 - 2 / 3 * Math.exp(-at / high * LN2)) : supply * 2 / 3 * Math.exp(-(at - high) / low * LN2)
    return { t: time, cap, out: on ? supply - 1.5 : 0 }
  })
}
