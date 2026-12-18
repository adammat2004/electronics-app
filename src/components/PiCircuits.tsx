import { describeLight } from './hardware/light'
import PiScene from './hardware/PiScene'
import { piScene } from './hardware/piLayout'
import { Bme280, Led, Piezo, PushButton, Resistor, Wire } from './hardware/Parts'
import type { PinState } from '../sim/sketch'
import type { Brightness } from './BlinkCircuit'

/** LED on GPIO17 (header pin 11) through a 330 Ω resistor, plus a button from GPIO2 (pin 3) to ground. */
export function PiButtonCircuit({ brightness, pressed, onPress }: { brightness: Brightness; pressed: boolean; onPress?: (down: boolean) => void }) {
  const b = brightness(17)
  return (
    <PiScene label={`Raspberry Pi with an LED on GPIO17 through a 330 ohm resistor, and a push button from GPIO2 to ground. The button is ${pressed ? 'pressed' : 'not pressed'} and the LED is ${describeLight(b)}.`} act={b > 0.02}>
      <Resistor from={piScene.hole('c', 3)} to={piScene.hole('c', 7)} ohms={330} />
      <Led anode={piScene.hole('e', 7)} cathode={piScene.hole('e', 8)} brightness={b} />
      <Wire from={piScene.hole('a', 8)} to={piScene.railNear('top-', 8)} color="#2B2D31" sag={-8} title="Black wire: LED to the ground rail" />
      <PushButton topLeft={piScene.hole('e', 14)} topRight={piScene.hole('e', 16)} bottomLeft={piScene.hole('f', 14)} bottomRight={piScene.hole('f', 16)} pressed={pressed} onPress={onPress} />
      <Wire from={piScene.hole('a', 16)} to={piScene.railNear('top-', 16)} color="#2B2D31" sag={-8} title="Black wire: button to the ground rail" />
      <Wire from={piScene.pin('GPIO17')} to={piScene.hole('a', 3)} color="#E5484D" sag={-70} title="Red wire: GPIO17 (pin 11) to column 3" />
      <Wire from={piScene.pin('GPIO2')} to={piScene.hole('a', 14)} color="#2F6FD0" sag={-100} title="Blue wire: GPIO2 (pin 3) to column 14" />
    </PiScene>
  )
}

/** A BME280 on the Pi's I2C pins: 3V3 (pin 1), GND, SDA = GPIO2 (pin 3), SCL = GPIO3 (pin 5). */
export function PiWeatherCircuit({ serving }: { serving?: boolean }) {
  return (
    <PiScene label={`Raspberry Pi with a BME280 sensor: VIN to 3.3V, GND to ground, SDA to GPIO2 and SCL to GPIO3.${serving ? ' The web server is running.' : ''}`} act={!!serving}>
      <Bme280 vin={piScene.hole('e', 10)} gnd={piScene.hole('e', 11)} scl={piScene.hole('e', 12)} sda={piScene.hole('e', 13)} />
      <Wire from={piScene.hole('a', 11)} to={piScene.railNear('top-', 11)} color="#2B2D31" sag={-8} title="Black wire: BME280 GND to the ground rail" />
      <Wire from={piScene.pin('P1')} to={piScene.hole('a', 10)} color="#E5484D" sag={-60} title="Red wire: 3.3V (pin 1) to VIN" />
      <Wire from={piScene.pin('GPIO3')} to={piScene.hole('a', 12)} color="#F0B90B" sag={-80} title="Yellow wire: GPIO3 / SCL (pin 5) to SCL" />
      <Wire from={piScene.pin('GPIO2')} to={piScene.hole('a', 13)} color="#2F6FD0" sag={-100} title="Blue wire: GPIO2 / SDA (pin 3) to SDA" />
    </PiScene>
  )
}

/** The button and LED circuit plus an active buzzer on GPIO27 (header pin 13). */
export function PiAlarmCircuit({ brightness, pressed, onPress, pins }: { brightness: Brightness; pressed: boolean; onPress?: (down: boolean) => void; pins?: Record<number, PinState> }) {
  const sounding = !!pins?.[27]?.high
  return (
      <PiScene label={`Raspberry Pi door alarm: LED on GPIO17 is ${describeLight(brightness(17))}, the door button on GPIO2 is ${pressed ? 'pressed (door open)' : 'released (door shut)'}, and the buzzer on GPIO27 is ${sounding ? 'beeping' : 'silent'}.`} act={brightness(17) > 0.02}>
        <Resistor from={piScene.hole('c', 3)} to={piScene.hole('c', 7)} ohms={330} />
        <Led anode={piScene.hole('e', 7)} cathode={piScene.hole('e', 8)} brightness={brightness(17)} />
        <Wire from={piScene.hole('a', 8)} to={piScene.railNear('top-', 8)} color="#2B2D31" sag={-8} title="Black wire: LED to the ground rail" />
        <PushButton topLeft={piScene.hole('e', 14)} topRight={piScene.hole('e', 16)} bottomLeft={piScene.hole('f', 14)} bottomRight={piScene.hole('f', 16)} pressed={pressed} onPress={onPress} />
        <Wire from={piScene.hole('a', 16)} to={piScene.railNear('top-', 16)} color="#2B2D31" sag={-8} title="Black wire: button to the ground rail" />
        <Piezo plus={piScene.hole('h', 21)} minus={piScene.hole('h', 24)} sounding={sounding} />
        <Wire from={piScene.hole('f', 24)} to={piScene.railNear('top-', 25)} color="#2B2D31" sag={-30} title="Black wire: buzzer − leg to the ground rail" />
        <Wire from={piScene.pin('GPIO17')} to={piScene.hole('a', 3)} color="#E5484D" sag={-70} title="Red wire: GPIO17 (pin 11) to column 3" />
        <Wire from={piScene.pin('GPIO2')} to={piScene.hole('a', 14)} color="#2F6FD0" sag={-100} title="Blue wire: GPIO2 (pin 3) to column 14" />
        <Wire from={piScene.pin('GPIO27')} to={piScene.hole('f', 21)} color="#F08A24" sag={-130} title="Orange wire: GPIO27 (pin 13) to the buzzer + leg" />
      </PiScene>
  )
}
