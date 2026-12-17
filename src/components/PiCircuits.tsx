import PiScene, { piScene } from './hardware/PiScene'
import { Led, PushButton, Resistor, Wire } from './hardware/Parts'
import { describeLight, type Brightness } from './BlinkCircuit'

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
