export type Rectifier = 'none' | 'half' | 'bridge'
export type Regulator = 'none' | 'linear' | 'buck'
export interface SupplySettings {
  rectifier: Rectifier
  /** Smoothing capacitor in µF. */
  capacitance: number
  regulator: Regulator
  /** Load current in mA. */
  load: number
}

export const AC_RMS = 9
export const AC_PEAK = AC_RMS * Math.SQRT2
const HZ = 50
const DIODE = .7
const DT = 5e-5
/** Resistance of the transformer and diodes. */
const SOURCE_OHMS = .5
export const BUCK_EFFICIENCY = .9
/** A bare TO-220 package warms by roughly 50 °C per watt. */
const CELSIUS_PER_WATT = 50

export interface SupplySample { t: number; ac: number; raw: number; out: number }

/** 9 V RMS, 50 Hz in. Steps through time until steady, then returns two cycles. */
export function supply({ rectifier, capacitance, regulator, load }: SupplySettings) {
  const amps = load / 1000
  const farads = capacitance * 1e-6
  const samples: SupplySample[] = []
  const settle = Math.round(.2 / DT)
  const total = settle + Math.round(.04 / DT)
  let v = 0
  let heat = 0
  for (let k = 0; k <= total; k++) {
    const t = k * DT
    const ac = AC_PEAK * Math.sin(2 * Math.PI * HZ * t)
    const rectified = rectifier === 'none' ? ac : rectifier === 'half' ? Math.max(0, ac - DIODE) : Math.max(0, Math.abs(ac) - 2 * DIODE)
    const draw = v <= .5 ? 0 : regulator === 'buck' ? Math.min(2, amps * 5 / (BUCK_EFFICIENCY * v)) : amps
    if (rectifier === 'none' || !farads) v = rectified
    else {
      const discharged = v - DT * draw / farads
      const charging = (v + DT / farads * (rectified / SOURCE_OHMS - draw)) / (1 + DT / (SOURCE_OHMS * farads))
      v = Math.max(0, discharged, charging)
    }
    // A 7805 needs about 2 V of headroom. A buck converter needs less.
    const out = rectifier === 'none' || regulator === 'none' ? v : Math.max(0, Math.min(5, v - (regulator === 'linear' ? 2 : 1)))
    if (k >= settle) {
      samples.push({ t: (k - settle) * DT, ac, raw: v, out })
      if (rectifier !== 'none') heat += regulator === 'linear' ? (v - out) * amps : regulator === 'buck' ? out * amps * (1 / BUCK_EFFICIENCY - 1) : 0
    }
  }
  const range = (key: 'raw' | 'out') => {
    const values = samples.map(s => s[key])
    return { min: Math.min(...values), max: Math.max(...values), average: values.reduce((a, b) => a + b, 0) / values.length }
  }
  const raw = range('raw')
  const out = range('out')
  heat /= samples.length
  return { samples, raw, out, ripple: raw.max - raw.min, outRipple: out.max - out.min, heat, chip: 25 + heat * CELSIUS_PER_WATT }
}

/** A Zener shunt regulator: series resistor, then the Zener and the load side by side. */
export function zenerRegulator({ input, zener, series, load }: { input: number; zener: number; series: number; load: number }) {
  const unregulated = input * load / (series + load)
  const holding = unregulated > zener
  const output = holding ? zener : unregulated
  const loadCurrent = output / load * 1000
  const total = (input - output) / series * 1000
  const zenerCurrent = holding ? total - loadCurrent : 0
  return { output, holding, loadCurrent, zenerCurrent, power: zenerCurrent * output }
}

/** DC version for the regulator lesson. Load in mA, heat in watts. */
export function regulate(kind: 'linear' | 'buck', input: number, load: number) {
  const amps = load / 1000
  const output = Math.max(0, Math.min(5, input - (kind === 'linear' ? 2 : 1)))
  const inputAmps = kind === 'linear' ? amps : output * amps / (BUCK_EFFICIENCY * input)
  const heat = input * inputAmps - output * amps
  return { output, inputMilliamps: inputAmps * 1000, heat, efficiency: output * amps / (input * inputAmps), chip: 25 + heat * CELSIUS_PER_WATT }
}
