import { describeLight } from './hardware/light'
import Scene from './hardware/Scene'
import { scene } from './hardware/unoLayout'
import { Photoresistor, Potentiometer, Resistor, Tmp36, Wire } from './hardware/Parts'
import { LedOn, type Brightness } from './BlinkCircuit'

export interface Look {
  pot: number
  light: number
  temp: number
  /** % relative humidity, for a BME280 */
  humidity: number
  /** air pressure in hPa, for a BME280 */
  pressure: number
  /** cm to the nearest object, for an ultrasonic sensor */
  distance: number
  /** Someone is moving in front of a PIR sensor. */
  motion: boolean
}

/** 5V and GND from the Uno's bottom header to the bottom power rails. */
export function BottomPower() {
  return (
    <>
      <Wire from={scene.pin('5V')} to={scene.rail('bottom+', 1)} color="#E5484D" sag={-20} title="Red wire: 5V to the bottom + rail" />
      <Wire from={scene.pin('GND')} to={scene.rail('bottom-', 2)} color="#2B2D31" sag={-14} title="Black wire: GND to the bottom − rail" />
    </>
  )
}

export function DimmerCircuit({ brightness, look }: { brightness: Brightness; look: Look }) {
  const b = brightness(9)
  return (
    <Scene label={`A potentiometer between 5V and GND with its middle leg on A0, and an LED on pin 9. The knob is at ${Math.round(look.pot * 100)}% and the LED is ${describeLight(b)}.`} ledL={false}>
      <LedOn pin={9} col={14} brightness={b} />
      <BottomPower />
      <Wire from={scene.hole('j', 3)} to={scene.railNear('bottom-', 3)} color="#2B2D31" sag={-6} title="Black wire: left leg to GND" />
      <Wire from={scene.hole('j', 5)} to={scene.railNear('bottom+', 6)} color="#E5484D" sag={-6} title="Red wire: right leg to 5V" />
      <Potentiometer a={scene.hole('f', 3)} w={scene.hole('f', 4)} b={scene.hole('f', 5)} value={look.pot} />
      <Wire from={scene.pin('A0')} to={scene.hole('j', 4)} color="#F0B90B" sag={-30} title="Yellow wire: middle leg to A0" />
    </Scene>
  )
}

export function NightLightCircuit({ brightness, look }: { brightness: Brightness; look: Look }) {
  const b = brightness(9)
  return (
    <Scene label={`A light sensor and 10 kilohm resistor form a divider into A0, with an LED on pin 9. The light level is ${Math.round(look.light * 100)}% and the LED is ${describeLight(b)}.`} ledL={false}>
      <LedOn pin={9} col={14} brightness={b} />
      <BottomPower />
      <Wire from={scene.hole('j', 3)} to={scene.railNear('bottom+', 3)} color="#E5484D" sag={-6} title="Red wire: light sensor to 5V" />
      <Resistor from={scene.hole('h', 4)} to={scene.hole('h', 8)} ohms={10000} />
      <Wire from={scene.hole('j', 8)} to={scene.railNear('bottom-', 9)} color="#2B2D31" sag={-6} title="Black wire: 10 kΩ resistor to GND" />
      <Photoresistor a={scene.hole('f', 3)} b={scene.hole('f', 4)} light={look.light} />
      <Wire from={scene.pin('A0')} to={scene.hole('j', 4)} color="#F0B90B" sag={-30} title="Yellow wire: middle of the divider to A0" />
    </Scene>
  )
}

export function ThermometerCircuit({ brightness, look }: { brightness: Brightness; look: Look }) {
  const b = brightness(13)
  return (
    <Scene label={`A TMP36 temperature sensor with +V on 5V, Vout on A0 and GND on GND, and an LED on pin 13. The room is ${look.temp} degrees and the LED is ${describeLight(b)}.`} ledL={b > 0.02}>
      <LedOn pin={13} col={14} brightness={b} />
      <BottomPower />
      <Wire from={scene.hole('j', 4)} to={scene.railNear('bottom+', 4)} color="#E5484D" sag={-6} title="Red wire: +V to 5V" />
      <Wire from={scene.hole('j', 6)} to={scene.railNear('bottom-', 7)} color="#2B2D31" sag={-6} title="Black wire: GND leg to GND" />
      <Tmp36 vs={scene.hole('f', 4)} out={scene.hole('f', 5)} gnd={scene.hole('f', 6)} />
      <Wire from={scene.pin('A0')} to={scene.hole('j', 5)} color="#F0B90B" sag={-30} title="Yellow wire: Vout to A0" />
    </Scene>
  )
}
