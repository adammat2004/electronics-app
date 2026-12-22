/** A rail-to-rail op-amp on a single 5 V supply. */
export const RAIL = 5
export const clamp = (v: number, lo = 0, hi = RAIL) => Math.min(hi, Math.max(lo, v))
export const gainOf = (rf: number, rg: number) => 1 + rf / rg

/** Compare a signal with a threshold. `gap` is the distance between the switch-on and switch-off levels. */
export function compare(signal: number[], threshold: number, gap: number) {
  let on = false, switches = 0
  const out = signal.map(v => {
    const next = on ? v > threshold - gap / 2 : v > threshold + gap / 2
    if (next !== on) switches++
    on = next
    return on
  })
  return { out, switches }
}

// ---------- Clap switch ----------

export interface ClapSettings {
  /** Resting voltage at the op-amp's input. */
  bias: number
  /** Feedback resistor in kΩ. The other resistor is 1 kΩ. */
  rf: number
  threshold: number
  envelope: boolean
  gap: number
}

export const CLAP_SECONDS = .4
const RATE = 20_000
export const SPEECH_AT = .04
export const CLAP_AT = .2

/** What the microphone hears, in volts: talking, then one clap. */
function sound(t: number) {
  const hum = .0004 * Math.sin(2 * Math.PI * 50 * t)
  const speech = t > SPEECH_AT && t < .14 ? .005 * Math.sin(2 * Math.PI * 220 * t) * Math.sin(Math.PI * (t - SPEECH_AT) / .1) : 0
  const since = t - CLAP_AT
  const clap = since > 0 ? .02 * Math.exp(-since / .03) * Math.sin(2 * Math.PI * 900 * since) : 0
  return hum + speech + clap
}

export function clapSwitch({ bias, rf, threshold, envelope, gap }: ClapSettings) {
  const gain = gainOf(rf, 1)
  const amp: number[] = [], detected: number[] = []
  let env = 0, clipped = false, top = 0
  const leak = Math.exp(-1 / RATE / .012)
  for (let i = 0; i <= CLAP_SECONDS * RATE; i++) {
    // A capacitor in series with the 1 kΩ resistor means that only the sound is amplified, not the bias.
    const ideal = bias + sound(i / RATE) * gain
    const v = clamp(ideal)
    if (ideal !== v) clipped = true
    top = Math.max(top, v)
    amp.push(v)
    env = Math.max(v, env * leak)
    detected.push(envelope ? env : v)
  }
  const { out } = compare(detected, threshold, gap)
  const speechEnd = CLAP_AT * RATE
  const rises = (from: number, to: number) => {
    let n = 0
    for (let i = Math.max(1, from); i < to; i++) if (out[i] && !out[i - 1]) n++
    return n
  }
  const thin = <T,>(list: T[]) => list.filter((_, i) => i % 5 === 0)
  return {
    gain, clipped, swing: top - bias,
    speechPulses: rises(0, speechEnd), clapPulses: rises(speechEnd, out.length),
    amp: thin(amp), detected: thin(detected), out: thin(out), dt: 5 / RATE,
  }
}
