// Simple models of analog sensors, giving the 0–1023 reading an Uno would see.

/** A potentiometer wiper between 5V and GND: position 0–1. */
export const potReading = (pos: number) => Math.round(Math.max(0, Math.min(1, pos)) * 1023)

/** Light level 0–1 on a log scale from about 0.1 lux (dark room) to 1000 lux (bright daylight indoors). */
export const lux = (light: number) => 10 ** (light * 4 - 1)

/** Resistance of a typical 5 mm photoresistor (GL5528-like) at a light level 0–1. */
export const ldrOhms = (light: number) => 70000 * lux(light) ** -0.7

/** Reading from a divider: `top` between 5V and the pin, `bottom` between the pin and GND. */
export const dividerReading = (top: number, bottom: number) => Math.round((1023 * bottom) / (top + bottom))

/** Night-light divider: photoresistor on top, 10 kΩ to GND. Brighter light → higher reading. */
export const lightReading = (light: number) => dividerReading(ldrOhms(light), 10000)

/** TMP36: 0.5 V at 0 °C, plus 10 mV per °C. */
export const tmp36Volts = (c: number) => 0.5 + 0.01 * c
export const tmp36Reading = (c: number) => Math.round((tmp36Volts(c) / 5) * 1023)

export function describeLightLevel(light: number) {
  const l = lux(light)
  if (l < 1) return 'pitch dark'
  if (l < 10) return 'dark room'
  if (l < 80) return 'dim room'
  if (l < 400) return 'lit room'
  return 'bright daylight'
}

export function formatOhms(r: number) {
  if (r >= 1e6) return `${(r / 1e6).toFixed(1)} MΩ`
  if (r >= 1000) return `${(r / 1000).toFixed(r >= 10000 ? 0 : 1)} kΩ`
  return `${Math.round(r)} Ω`
}

/** HC-SR04: microseconds for a ping to reach something and come back, at 343 m/s. */
export const echoMicros = (cm: number) => cm * 2 / 0.0343

/** The 12-bit reading an ESP32 gives for a TMP36 (its ADC tops out near 3.3 V). */
export const esp32Tmp36Reading = (c: number) => Math.round(tmp36Volts(c) / 3.3 * 4095)
