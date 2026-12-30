/** Models behind the solar and electrical noise lessons. */

/** A small panel sold as “12 V, 20 W”. */
export const PANEL = { isc: 1.2, voc: 21.6, watts: 20 }
const KNEE = 1.35

/** Current from the panel at a voltage. `sun` is 1 for full midday sun. */
export function panelCurrent(volts: number, sun: number) {
  const dark = PANEL.isc / (Math.exp(PANEL.voc / KNEE) - 1)
  return Math.max(0, PANEL.isc * sun - dark * (Math.exp(volts / KNEE) - 1))
}

/** The voltage and power where the panel gives the most. */
export function bestPoint(sun: number) {
  let volts = 0, watts = 0
  for (let v = 0; v <= PANEL.voc; v += .05) if (v * panelCurrent(v, sun) > watts) [volts, watts] = [v, v * panelCurrent(v, sun)]
  return { volts, watts }
}

/** Where a resistor across the panel settles: the voltage at which both take the same current. */
export function withLoad(ohms: number, sun: number) {
  let lo = 0, hi = PANEL.voc
  for (let n = 0; n < 40; n++) {
    const v = (lo + hi) / 2
    if (panelCurrent(v, sun) > v / ohms) lo = v
    else hi = v
  }
  return { volts: lo, amps: lo / ohms, watts: lo * lo / ohms }
}

/** Hours of full sun that reach a panel at 35° each December day, about 53° north. A dark week sits in the middle. */
export const DECEMBER = [1.6, 1.1, .5, 1.8, 2.1, .7, .4, 1.2, 1.9, 1.1, .6, 1.5, .2, .1, .2, .1, .3, 1.0, 1.6, .8, .5, 1.7, 2.0, .9, .4, 1.3, .7, 1.1, 1.8, .6, 1.4]
/** The low winter sun suits a steep panel. Compared with 35°. */
export const TILT: Record<number, number> = { 0: .5, 35: 1, 65: 1.2, 90: 1.1 }

export interface Station { panel: number; tilt: number; mppt: boolean; shade: boolean; usable: number; load: number }

/** Follow the battery through December. Energies are in watt-hours. */
export function december({ panel, tilt, mppt, shade, usable, load }: Station) {
  const each = (sun: number) => panel * sun * TILT[tilt] * (mppt ? .8 : .6) * (shade ? .65 : 1)
  let charge = usable, off = 0, lowest = usable
  const days = DECEMBER.map(sun => {
    charge = Math.min(usable, charge + each(sun) - load)
    if (charge < 0) { off++; charge = 0 }
    lowest = Math.min(lowest, charge)
    return charge
  })
  return { days, off, lowest, harvest: DECEMBER.reduce((s, sun) => s + each(sun), 0) / 31 }
}

export interface Quiet { ground: 'shared' | 'star'; motorCap: boolean; supply: 'none' | 'small' | 'both'; cable: 'loose' | 'apart' | 'twisted'; shield: 'none' | 'one' | 'both'; filter: boolean; gate: number }

/** Noise on a sensor reading, in millivolts, from each source in a board that also drives a 2 A motor. */
export function boardNoise(q: Quiet) {
  const cable = q.cable === 'loose' ? 60 : q.cable === 'apart' ? 20 : 6
  const parts = {
    ground: q.ground === 'shared' ? 80 : 1,
    sparks: q.motorCap ? 5 : 55,
    supply: q.supply === 'none' ? 90 : q.supply === 'small' ? 35 : 3,
    cable: q.shield === 'one' ? cable / 3 : q.shield === 'both' ? cable / 3 + 15 : cable,
  }
  // The filter at the pin takes out fast noise. It can do nothing about a ground that has moved.
  const left = q.filter ? { ...parts, sparks: parts.sparks / 5, supply: parts.supply / 3, cable: parts.cable / 3 } : parts
  return { parts: left, total: Math.hypot(...Object.values(left)) }
}

/** A gate resistor slows the motor’s MOSFET: less radio interference, more heat. 12 V, 2 A, 20 kHz. */
export function switching(gate: number) {
  const ns = 2 * gate + 10
  return { ns, watts: 12 * 2 * ns * 1e-9 * 20000 + .08, over: 16 - 20 * Math.log10(ns / 30) }
}

/** Voltage picked up by a loop of wire beside another that carries a changing current. Area in cm², distance in cm. */
export const pickup = (area: number, cm: number, twisted: boolean) => area / cm * 1.6 * (twisted ? .04 : 1)
