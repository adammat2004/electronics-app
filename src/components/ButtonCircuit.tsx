import Scene, { scene } from './hardware/Scene'
import { PushButton, Wire } from './hardware/Parts'
import { LedOnPin13, type LedState } from './BlinkCircuit'

/** Blink circuit plus a push button from pin 2 to ground. */
export default function ButtonCircuit({ led, pressed, onPress }: { led: LedState; pressed: boolean; onPress?: (down: boolean) => void }) {
  return (
    <Scene label={`Arduino Uno with an LED on pin 13 and a push button between pin 2 and ground. The button is ${pressed ? 'pressed' : 'not pressed'} and the LED is ${led === 'on' ? 'lit' : led === 'dim' ? 'dimly lit' : 'off'}.`} ledL={led !== 'off'}>
      <LedOnPin13 led={led} />
      <PushButton topLeft={scene.hole('e', 14)} topRight={scene.hole('e', 16)} bottomLeft={scene.hole('f', 14)} bottomRight={scene.hole('f', 16)} pressed={pressed} onPress={onPress} />
      <Wire from={scene.pin('D2')} to={scene.hole('a', 14)} color="#2F6FD0" sag={-96} title="Blue wire: pin 2 to breadboard column 14" />
      <Wire from={scene.hole('a', 16)} to={scene.groundNear(16)} color="#2B2D31" sag={-8} title="Black wire: column 16 to the ground (−) rail" />
    </Scene>
  )
}
