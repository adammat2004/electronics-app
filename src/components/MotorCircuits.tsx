import Scene, { DESK_Y, scene } from './hardware/Scene'
import { DcMotor, Diode, Potentiometer, Resistor, Servo, Tmp36, Transistor, Wire } from './hardware/Parts'
import { BottomPower, type Look } from './AnalogCircuits'
import type { Brightness } from './BlinkCircuit'
import type { PinState } from '../sim/sketch'

/** Potentiometer on A0 and a micro servo on pin 9, both powered from the bottom rails. */
export function ServoDialCircuit({ look, pins }: { look: Look; pins?: Record<number, PinState> }) {
  const angle = pins?.[9]?.servo ?? 90
  return (
    <Scene desk label={`A potentiometer on A0 and a servo on pin 9. The knob is at ${Math.round(look.pot * 100)}% and the servo is at ${Math.round(angle)} degrees.`} ledL={false}>
      <BottomPower />
      <Wire from={scene.hole('j', 3)} to={scene.railNear('bottom-', 3)} color="#2B2D31" sag={-6} title="Black wire: pot to GND" />
      <Wire from={scene.hole('j', 5)} to={scene.railNear('bottom+', 6)} color="#E5484D" sag={-6} title="Red wire: pot to 5V" />
      <Potentiometer a={scene.hole('f', 3)} w={scene.hole('f', 4)} b={scene.hole('f', 5)} value={look.pot} />
      <Wire from={scene.pin('A0')} to={scene.hole('j', 4)} color="#F0B90B" sag={-30} title="Yellow wire: pot middle leg to A0" />
      <Wire from={scene.hole('f', 20)} to={scene.railNear('bottom-', 19)} color="#2B2D31" sag={-10} title="Black wire: servo GND to the − rail" />
      <Wire from={scene.hole('f', 21)} to={scene.railNear('bottom+', 23)} color="#E5484D" sag={-14} title="Red wire: servo power to the + rail" />
      <Wire from={scene.pin('D9')} to={scene.hole('g', 22)} color="#F08A24" sag={-60} title="Orange wire: pin 9 to the servo signal" />
      <Servo gnd={scene.hole('j', 20)} vcc={scene.hole('j', 21)} sig={scene.hole('j', 22)} body={{ x: scene.hole('a', 21).x, y: DESK_Y }} angle={angle} />
    </Scene>
  )
}

/** TMP36 on A0; pin 9 switches a DC motor through an NPN transistor, with a diode across the motor. */
export function FanCircuit({ brightness, look }: { brightness: Brightness; look: Look }) {
  const speed = brightness(9)
  return (
    <Scene desk label={`A TMP36 on A0 and a fan motor switched by a transistor from pin 9. The room is ${look.temp} degrees and the fan is ${speed > 0.05 ? `spinning at ${Math.round(speed * 100)}%` : 'off'}.`} ledL={false}>
      <BottomPower />
      <Wire from={scene.hole('j', 3)} to={scene.railNear('bottom+', 3)} color="#E5484D" sag={-6} title="Red wire: TMP36 +V to 5V" />
      <Wire from={scene.hole('j', 5)} to={scene.railNear('bottom-', 6)} color="#2B2D31" sag={-6} title="Black wire: TMP36 GND" />
      <Tmp36 vs={scene.hole('f', 3)} out={scene.hole('f', 4)} gnd={scene.hole('f', 5)} />
      <Wire from={scene.pin('A0')} to={scene.hole('j', 4)} color="#F0B90B" sag={-30} title="Yellow wire: TMP36 Vout to A0" />
      <Resistor from={scene.hole('h', 9)} to={scene.hole('h', 13)} ohms={1000} />
      <Wire from={scene.pin('D9')} to={scene.hole('g', 9)} color="#2F6FD0" sag={-60} title="Blue wire: pin 9 to the 1 kΩ base resistor" />
      <Wire from={scene.hole('j', 12)} to={scene.railNear('bottom-', 12)} color="#2B2D31" sag={-6} title="Black wire: emitter to GND" />
      <Diode anode={scene.hole('h', 14)} cathode={scene.hole('h', 18)} />
      <Wire from={scene.hole('j', 18)} to={scene.railNear('bottom+', 19)} color="#E5484D" sag={-6} title="Red wire: motor and diode to 5V" />
      <Transistor e={scene.hole('f', 12)} b={scene.hole('f', 13)} c={scene.hole('f', 14)} />
      <DcMotor a={scene.hole('i', 18)} b={scene.hole('i', 14)} body={{ x: scene.hole('a', 17).x, y: DESK_Y }} speed={speed} />
    </Scene>
  )
}
