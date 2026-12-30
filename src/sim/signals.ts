import { random } from './ml'

/** Models behind the sampling, filter, audio and radio lessons. */

/** The frequency that samples taken at `rate` appear to show. */
export const aliasOf = (frequency: number, rate: number) => Math.abs(frequency - rate * Math.round(frequency / rate))

export type FilterKind = 'none' | 'mean' | 'smooth' | 'median'

/** Filter readings as a sketch would: one at a time, using only what has already arrived. */
export function applyFilter(values: number[], kind: FilterKind, n: number) {
  let kept = values[0]
  return values.map((v, i) => {
    if (kind === 'none' || n < 2) return v
    // A moving average of n readings and a smoothing factor of 2 / (n + 1) lag by the same amount.
    if (kind === 'smooth') return kept += (v - kept) * 2 / (n + 1)
    const last = values.slice(Math.max(0, i - n + 1), i + 1)
    if (kind === 'mean') return last.reduce((a, b) => a + b) / last.length
    return last.toSorted((a, b) => a - b)[Math.floor(last.length / 2)]
  })
}

/** Water in a tank, read 10 times a second: steady at 40 cm, then stepping up to 60 at 10 s. */
export function tankReadings(spikes: boolean) {
  const { normal } = random(4)
  return Array.from({ length: 200 }, (_, i) => (i < 100 ? 40 : 60) + normal() * 3 + (spikes && [23, 57, 58, 81, 131, 170].includes(i) ? 45 : 0))
}

/** How well a filter copes: the wobble left while the level is steady, and the time to notice a step. */
export function judgeFilter(filtered: number[]) {
  const steady = filtered.slice(40, 100), middle = steady.reduce((a, b) => a + b) / steady.length
  const wobble = Math.sqrt(steady.reduce((s, v) => s + (v - middle) ** 2, 0) / steady.length)
  const crossed = filtered.findIndex((v, i) => i >= 100 && v >= 50 && filtered.slice(i, i + 3).every(w => w >= 50))
  return { wobble, delay: crossed < 0 ? 10 : (crossed - 100) / 10, worst: Math.max(...steady.map(v => Math.abs(v - 40))) }
}

/** A bridge amplifier can swing its speaker to within a volt of the supply, both ways. Voltages are peaks. */
export function audio(input: number, gain: number, supply: number, ohms: number) {
  const limit = supply - 1, wanted = input * gain, peak = Math.min(limit, wanted)
  return { limit, wanted, peak, clipped: wanted > limit, watts: peak ** 2 / 2 / ohms, amps: peak / ohms }
}

/** Loudness in dB for a speaker rated in dB from 1 W at 1 m. */
export const loudness = (rating: number, watts: number, metres: number) => rating + 10 * Math.log10(Math.max(1e-6, watts)) - 20 * Math.log10(metres)

export type Modulation = 'ask' | 'fsk' | 'psk'
export const MESSAGE = [1, 0, 1, 1, 0, 0, 1, 0]
const POINTS = 40, CYCLES = 4

/** Send MESSAGE over the air and read it back. `strength` is how much of the signal survives the trip. */
export function sendBits(kind: Modulation, strength: number, noise: number) {
  const { normal } = random(9)
  const wave = (bit: number, t: number) => kind === 'ask' ? bit * Math.sin(2 * Math.PI * CYCLES * t)
    : kind === 'fsk' ? Math.sin(2 * Math.PI * (bit ? 6 : 3) * t) : Math.sin(2 * Math.PI * CYCLES * t) * (bit ? 1 : -1)
  const sent: number[] = [], got: number[] = []
  const read = MESSAGE.map(bit => {
    const part = Array.from({ length: POINTS }, (_, i) => wave(bit, i / POINTS))
    const heard = part.map(v => v * strength + normal() * noise)
    sent.push(...part)
    got.push(...heard)
    const match = (cycles: number) => heard.reduce((s, v, i) => s + v * Math.sin(2 * Math.PI * cycles * i / POINTS), 0) / (POINTS / 2)
    // The ASK receiver decides at half of full strength. It has no way to know that the signal has faded.
    return kind === 'ask' ? +(match(CYCLES) > .5) : kind === 'fsk' ? +(Math.abs(match(6)) > Math.abs(match(3))) : +(match(CYCLES) > 0)
  })
  return { sent, got, read, wrong: read.filter((b, i) => b !== MESSAGE[i]).length }
}

/** Points sent and received when each symbol carries `bits` bits, on a grid of 2^bits positions. */
export function constellation(bits: 2 | 4 | 6 | 8, noise: number, count = 200) {
  const side = 2 ** (bits / 2), { next, normal } = random(bits)
  const level = (i: number) => (2 * i - (side - 1)) / (side - 1)
  const nearest = (v: number) => Math.max(0, Math.min(side - 1, Math.round((v * (side - 1) + side - 1) / 2)))
  const grid = Array.from({ length: side * side }, (_, i) => [level(i % side), level(Math.floor(i / side))] as const)
  const points = Array.from({ length: count }, () => {
    const a = Math.floor(next() * side), b = Math.floor(next() * side)
    const x = level(a) + normal() * noise, y = level(b) + normal() * noise
    return { x, y, ok: nearest(x) === a && nearest(y) === b }
  })
  return { grid, points, wrong: points.filter(p => !p.ok).length }
}

/** Radio waves travel 300 metres in a microsecond. */
export const wavelength = (mhz: number) => 299.8 / mhz
/** A quarter-wave wire, in millimetres. The wave is a little slower along a wire, so cut it 5% shorter. */
export const quarterWave = (mhz: number) => wavelength(mhz) * 1000 / 4 * .95
/** Share of the power an antenna of this length takes from the radio, from 0 to 1. A simplified resonance curve. */
export const antennaMatch = (mm: number, mhz: number) => {
  const waves = mm / quarterWave(mhz), odd = Math.max(1, 2 * Math.round((waves - 1) / 2) + 1)
  return 1 / (1 + ((waves - odd) / .16) ** 2)
}
/** Loss in dB between two antennas with nothing in the way. */
export const pathLoss = (km: number, mhz: number) => 32.44 + 20 * Math.log10(km) + 20 * Math.log10(mhz)
/** Radius in metres of the first Fresnel zone, halfway along the path. */
export const fresnel = (km: number, mhz: number) => 8.66 * Math.sqrt(km / (mhz / 1000))
