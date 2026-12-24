/** Alternating current: grids, coils, impedance and tuned circuits. SI units unless a name says otherwise. */

export const rms = (peak: number) => peak / Math.SQRT2
export const inductive = (f: number, L: number) => 2 * Math.PI * f * L
export const capacitive = (f: number, C: number) => 1 / (2 * Math.PI * f * C)
export const resonant = (L: number, C: number) => 1 / (2 * Math.PI * Math.sqrt(L * C))
/** Size of the impedance of a resistor, coil and capacitor in series. */
export const seriesZ = (f: number, R: number, L: number, C: number) => Math.hypot(R, inductive(f, L) - capacitive(f, C))

// ---------- Power grid ----------

export interface GridSettings {
  supply: 'ac' | 'dc'
  /** Line voltage ÷ generator voltage. 1 means no transformer. */
  up: number
  /** Line voltage ÷ house voltage. 1 means no transformer. */
  down: number
  /** Power put into the line, in kW. */
  kW: number
  /** Resistance of the whole cable run, there and back. */
  ohms: number
}
export const GENERATOR_V = 1000

export function grid({ supply, up, down, kW, ohms }: GridSettings) {
  // A transformer passes on nothing from a steady current.
  if (supply === 'dc' && (up !== 1 || down !== 1)) return { lineV: up === 1 ? GENERATOR_V : 0, amps: 0, lossKW: 0, lossPct: 0, houseV: 0, blocked: true }
  const lineV = GENERATOR_V * up
  const amps = kW * 1000 / lineV
  const lossKW = amps * amps * ohms / 1000
  return { lineV, amps, lossKW, lossPct: lossKW / kW * 100, houseV: (lineV - amps * ohms) / down, blocked: false }
}

// ---------- Coil and switch ----------

/** Current in a coil of `L` henries and `R` ohms, `t` seconds after `V` volts is connected. */
export const coilCurrent = (V: number, R: number, L: number, t: number) => V / R * (1 - Math.exp(-t * R / L))

// ---------- Radio tuner ----------

export interface TunerSettings { uH: number; pF: number; ohms: number }

export function tuner({ uH, pF, ohms }: TunerSettings) {
  const L = uH * 1e-6
  const f0 = resonant(L, pF * 1e-12)
  const Q = inductive(f0, L) / ohms
  /** Strength of a signal at `f` hertz compared with one exactly in tune. */
  const response = (f: number) => 1 / Math.hypot(1, Q * (f / f0 - f0 / f))
  return { f0, Q, bandwidth: f0 / Q, response }
}

/** An AM signal through a diode and a capacitor with a 10 kΩ load. The carrier is slowed down to 40 kHz so that it can be drawn. */
export function detect(diode: boolean, nF: number) {
  const dt = 1e-6, seconds = .003
  const tau = nF * 1e-9 * 10_000
  const points: { t: number; radio: number; audio: number; out: number }[] = []
  let v = 0, wobble = 0, average = 0, n = 0
  for (let i = 0; i <= seconds / dt; i++) {
    const t = i * dt
    const audio = 1 + .6 * Math.sin(2 * Math.PI * 1000 * t)
    const radio = audio * Math.sin(2 * Math.PI * 40_000 * t)
    if (!diode) v = radio
    else if (nF) v = Math.max(radio, v * Math.exp(-dt / tau), 0)
    else v = Math.max(radio, 0)
    // Skip the first cycle while the capacitor charges.
    if (t >= .001) { wobble += Math.abs(v - audio); average += audio; n++ }
    if (i % 3 === 0) points.push({ t, radio, audio, out: v })
  }
  return { points, error: n ? wobble / average : 1 }
}
