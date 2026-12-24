import Scene from './hardware/Scene'
import { DESK_Y, scene } from './hardware/unoLayout'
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

/** In a physical build keep the motor current off the Uno and breadboard. */
export function MotorWiring({ fan }: { fan: boolean }) {
  const actuator = fan ? 'MOSFET driver' : '5 V servo'
  const sensor = fan ? 'TMP36' : '10 kΩ dial'
  return <figure className="motor-wiring">
    <svg viewBox="0 0 480 370" role="img"
      aria-label={`Uno 5 V, A0 and ground connect to the ${sensor}. D9 signals the ${actuator}. A separate 5 V supply powers the ${actuator} and shares ground with the Uno.`}>
      <g fill="none" strokeWidth="3" strokeLinejoin="round">
        <path d="M140 57H340M101 266V226H192M208 226H278V179H340" stroke="#cb354e" />
        <path d="M140 89H340" stroke="#aa7610" />
        <path d="M140 153H192M208 153H340" stroke="#7049cb" />
        <path d="M140 121H340M200 121V310H152M200 206H340" stroke="#26293c" />
        <g stroke="white" strokeWidth="7">
          <path d="M191 153H209M191 226H209" />
        </g>
        <path d="M190 153H210" stroke="#7049cb" />
        <path d="M190 226H210" stroke="#cb354e" />
        {fan && <>
          <path d="M394 238v41" stroke="#cb354e" />
          <path d="M440 238v41" stroke="#26293c" />
        </>}
      </g>
      <g fill="#26293c"><circle cx="200" cy="121" r="5" /><circle cx="200" cy="206" r="5" /></g>
      <rect x="10" y="12" width="130" height="164" rx="12" fill="#087a82" />
      <rect x="340" y="12" width="130" height="122" rx="12" fill="#3c465e" />
      <rect x="340" y="140" width="130" height={fan ? 98 : 82} rx="10" fill="#0a31b0" />
      <rect x="10" y="266" width="142" height="88" rx="12" fill="#242942" />
      {fan && <rect x="340" y="279" width="130" height="75" rx="12" fill="#3c465e" />}
      <g fill="white" fontSize="14" fontWeight="600">
        <text x="24" y="35" fontWeight="800">Arduino Uno</text>
        <text x="24" y="64">USB</text>
        <g textAnchor="end">
          <text x="126" y="62">5 V</text>
          <text x="126" y="94">A0</text>
          <text x="126" y="126">GND</text>
          <text x="126" y="158">D9</text>
        </g>
        <text x="353" y="35" fontWeight="800">{sensor}</text>
        <text x="353" y="62">{fan ? '+Vs' : 'Outer leg'}</text>
        <text x="353" y="94">{fan ? 'Vout' : 'Wiper'}</text>
        <text x="353" y="126">{fan ? 'GND' : 'Other end'}</text>
        <text x="353" y="158">{fan ? 'In' : 'Signal'}</text>
        <text x="353" y="184">{fan ? 'V+' : 'Power (+)'}</text>
        <text x="353" y="211">GND</text>
        <text x="101" y="285" textAnchor="middle">+</text>
        <text x="141" y="315" textAnchor="end">−</text>
        <text x="24" y="298">Separate</text>
        <text x="24" y="320">5 V supply</text>
        {fan && <>
          <text x="394" y="234" textAnchor="middle">V+</text>
          <text x="440" y="234" textAnchor="middle">Out</text>
          <text x="394" y="298" textAnchor="middle">+</text>
          <text x="440" y="298" textAnchor="middle">−</text>
          <text x="405" y="330" textAnchor="middle">DC motor</text>
        </>}
      </g>
      <g fill="#33384c" fontSize="14" fontWeight="650">
        <text x="220" y="114">Shared GND</text>
        <text x="220" y="146">Control</text>
        <text x="96" y="218">Motor power</text>
        <text x="330" y="260" textAnchor="middle">{actuator}</text>
      </g>
    </svg>
    <figcaption>{fan ? <>Use the <a href="https://learn.adafruit.com/adafruit-mosfet-driver/pinouts" target="_blank" rel="noreferrer">Adafruit MOSFET Driver</a> with its built-in flyback diode.</>
      : <>Follow the <a href="https://docs.arduino.cc/learn/electronics/servo-motors/" target="_blank" rel="noreferrer">Arduino servo guide</a> and check your servo’s pinout.</>}
      {' '}Connect the two grounds. Keep the two positive supplies separate.</figcaption>
  </figure>
}
