/** Ideal RC network, optionally isolated from its 10 kΩ load by a unity-gain buffer. */
export interface FilterSettings {
  resistance: number // Ω
  capacitance: number // nF
  load: boolean
  buffer: boolean
}

export function response({ resistance, capacitance, load, buffer }: FilterSettings) {
  const dcGain = load && !buffer ? 10000 / (10000 + resistance) : 1
  // Looking back from C, the source resistance and any unbuffered load are in parallel.
  const tau = resistance * dcGain * capacitance * 1e-9
  const cutoff = tau === 0 ? Infinity : 1 / (2 * Math.PI * tau)
  const tone = (hz: number) => ({
    magnitude: dcGain / Math.hypot(1, hz / cutoff),
    phase: -Math.atan(hz / cutoff),
  })
  return { dcGain, cutoff, tone, signal: tone(10), noise: tone(500) }
}

export function sample(model: ReturnType<typeof response>, time: number) {
  const slow = 2 * Math.PI * 10 * time
  const fast = 2 * Math.PI * 500 * time
  return {
    input: 2.5 + 0.8 * Math.sin(slow) + 0.35 * Math.sin(fast),
    output: 2.5 * model.dcGain + 0.8 * model.signal.magnitude * Math.sin(slow + model.signal.phase)
      + 0.35 * model.noise.magnitude * Math.sin(fast + model.noise.phase),
  }
}
