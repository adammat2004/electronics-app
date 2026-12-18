import { describeLight } from './hardware/light'
import Scene from './hardware/Scene'
import { scene } from './hardware/unoLayout'
import { Led, Piezo, PushButton, Resistor, SevenSegment, ShiftRegister, Wire } from './hardware/Parts'
import { LedOn, type Brightness } from './BlinkCircuit'
import type { PinState } from '../sim/sketch'

/** Segments a–g of the display are wired to pins 3–9. */
const SEGMENT_PINS = [3, 4, 5, 6, 7, 8, 9]

const SEG_WIRES: { pin: number; seg: string; to: [row: 'a' | 'j', col: number]; color: string }[] = [
  { pin: 3, seg: 'a', to: ['a', 19], color: '#E5484D' },
  { pin: 4, seg: 'b', to: ['a', 20], color: '#F08A24' },
  { pin: 5, seg: 'c', to: ['j', 19], color: '#F0B90B' },
  { pin: 6, seg: 'd', to: ['j', 17], color: '#3A9A47' },
  { pin: 7, seg: 'e', to: ['j', 16], color: '#2F6FD0' },
  { pin: 8, seg: 'f', to: ['a', 17], color: '#7C5CFC' },
  { pin: 9, seg: 'g', to: ['a', 16], color: '#9AA1AC' },
]

/** Push button on pin 2, a piezo on pin 12 and a 7-segment display on pins 3–9. */
export function BuzzerCounterCircuit({ brightness, pressed, onPress, pins }: { brightness: Brightness; pressed: boolean; onPress?: (down: boolean) => void; pins?: Record<number, PinState> }) {
  const lit = SEGMENT_PINS.map((p) => brightness(p) > 0.02)
  const sounding = !!pins?.[12]?.tone
  const cols = [16, 17, 18, 19, 20]
  return (
    <Scene label={`Arduino Uno with a 7-segment display on pins 3 to 9, a push button on pin 2 and a piezo buzzer on pin 12. The button is ${pressed ? 'pressed' : 'not pressed'}. The buzzer is ${sounding ? `playing ${pins![12].tone} hertz` : 'silent'}.`} ledL={false}>
      <PushButton topLeft={scene.hole('e', 5)} topRight={scene.hole('e', 7)} bottomLeft={scene.hole('f', 5)} bottomRight={scene.hole('f', 7)} pressed={pressed} onPress={onPress} />
      <Wire from={scene.hole('a', 7)} to={scene.groundNear(7)} color="#2B2D31" sag={-8} title="Black wire: button to the ground (−) rail" />
      <Piezo plus={scene.hole('g', 10)} minus={scene.hole('g', 13)} sounding={sounding} />
      <Wire from={scene.hole('j', 13)} to={scene.rail('bottom-', 10)} color="#2B2D31" sag={10} title="Black wire: buzzer − leg to the bottom ground rail" />
      <SevenSegment top={cols.map((c) => scene.hole('c', c))} bottom={cols.map((c) => scene.hole('h', c))} lit={lit} />
      <Resistor from={scene.hole('a', 18)} to={scene.railNear('top-', 21)} ohms={220} />
      {SEG_WIRES.map((w, i) => (
        <Wire key={w.pin} from={scene.pin(`D${w.pin}`)} to={scene.hole(w.to[0], w.to[1])} color={w.color} sag={w.to[0] === 'a' ? -60 - i * 8 : -40 - i * 8} title={`Wire: pin ${w.pin} to segment ${w.seg}`} />
      ))}
      <Wire from={scene.pin('D2')} to={scene.hole('a', 5)} color="#2F6FD0" sag={-110} title="Blue wire: pin 2 to the button" />
      <Wire from={scene.pin('D12')} to={scene.hole('j', 10)} color="#E5484D" sag={-30} title="Red wire: pin 12 to the buzzer + leg" />
      <Wire from={scene.pin('GND')} to={scene.rail('bottom-', 2)} color="#2B2D31" sag={30} title="Black wire: GND to the bottom ground rail" />
    </Scene>
  )
}

/** The traffic light on pins 12, 11 and 10, plus a WAIT button on pin 2. */
export function CrossingCircuit({ brightness, pressed, onPress }: { brightness: Brightness; pressed: boolean; onPress?: (down: boolean) => void }) {
  const r = brightness(12)
  const y = brightness(11)
  const g = brightness(10)
  return (
    <Scene label={`Pedestrian crossing: red LED on pin 12 is ${describeLight(r)}, amber on pin 11 is ${describeLight(y)}, green on pin 10 is ${describeLight(g)}. The WAIT button on pin 2 is ${pressed ? 'pressed' : 'not pressed'}.`} ledL={false}>
      <LedOn pin={12} col={2} color="#FF3B30" brightness={r} />
      <LedOn pin={11} col={9} color="#FFC21A" brightness={y} />
      <LedOn pin={10} col={16} color="#2BD46A" brightness={g} />
      <PushButton topLeft={scene.hole('e', 24)} topRight={scene.hole('e', 26)} bottomLeft={scene.hole('f', 24)} bottomRight={scene.hole('f', 26)} pressed={pressed} onPress={onPress} />
      <Wire from={scene.pin('D2')} to={scene.hole('a', 24)} color="#2F6FD0" sag={-110} title="Blue wire: pin 2 to the WAIT button" />
      <Wire from={scene.hole('a', 26)} to={scene.groundNear(26)} color="#2B2D31" sag={-8} title="Black wire: button to the ground (−) rail" />
    </Scene>
  )
}

const DATA = 11
const LED_COLORS = ['#FF3B30', '#FF3B30', '#FFC21A', '#FFC21A', '#2BD46A', '#2BD46A', '#2F8CFF', '#2F8CFF']

/** Which of the 595's outputs Q0–Q7 are on, from the byte latched by shiftOut(). */
const shiftOutputs = (pins?: Record<number, PinState>) => Array.from({ length: 8 }, (_, i) => !!pins && (((pins[DATA]?.shift ?? 0) >> i) & 1) === 1)

/** A 74HC595 on pins 11 (data), 12 (clock) and 8 (latch) driving eight LEDs. */
export function ShiftRegisterCircuit({ pins }: { pins?: Record<number, PinState> }) {
  const on = shiftOutputs(pins)
  const chipCols = [3, 4, 5, 6, 7, 8, 9, 10]
  const value = on.reduce((n, b, i) => n + (b ? 1 << i : 0), 0)
  // Q0 is top pin 15 (column 4); Q1–Q7 are bottom pins 1–7 (columns 3–9).
  const qFrom = (i: number) => (i === 0 ? scene.hole('d', 4) : scene.hole('i', i + 2))
  return (
    <Scene label={`Arduino Uno driving a 74HC595 shift register with data on pin 11, clock on pin 12 and latch on pin 8. Its eight LEDs show ${value.toString(2).padStart(8, '0')} in binary, which is ${value}.`} ledL={false}>
      <ShiftRegister top={chipCols.map((c) => scene.hole('e', c))} bottom={chipCols.map((c) => scene.hole('f', c))} />
      {on.map((lit, i) => {
        const col = 13 + i * 2
        return (
          <g key={i}>
            <Led anode={scene.hole('h', col)} cathode={scene.hole('h', col + 1)} color={LED_COLORS[i]} brightness={lit ? 1 : 0} />
            <Resistor from={scene.hole('j', col + 1)} to={scene.rail('bottom-', Math.min(23, 11 + i * 2))} ohms={1000} />
            <Wire from={qFrom(i)} to={scene.hole('g', col)} color={LED_COLORS[i]} sag={i === 0 ? -20 : 26 + i * 3} title={`Wire: Q${i} to LED ${i}`} />
          </g>
        )
      })}
      <Wire from={scene.hole('a', 3)} to={scene.rail('top+', 3)} color="#E5484D" sag={-8} title="Red wire: VCC (pin 16) to 5 V" />
      <Wire from={scene.hole('a', 9)} to={scene.rail('top+', 8)} color="#E5484D" sag={-8} title="Red wire: MR (pin 10) to 5 V so the chip never resets" />
      <Wire from={scene.hole('a', 6)} to={scene.rail('top-', 6)} color="#2B2D31" sag={-8} title="Black wire: OE (pin 13) to GND so the outputs are on" />
      <Wire from={scene.hole('j', 10)} to={scene.rail('bottom-', 7)} color="#2B2D31" sag={8} title="Black wire: chip GND (pin 8) to the bottom ground rail" />
      <Wire from={scene.pin('D11')} to={scene.hole('b', 5)} color="#2F6FD0" sag={-70} title="Blue wire: pin 11 to DS (data)" />
      <Wire from={scene.pin('D12')} to={scene.hole('b', 8)} color="#F0B90B" sag={-90} title="Yellow wire: pin 12 to SH_CP (clock)" />
      <Wire from={scene.pin('D8')} to={scene.hole('c', 7)} color="#3A9A47" sag={-50} title="Green wire: pin 8 to ST_CP (latch)" />
      <Wire from={scene.pin('5V')} to={scene.rail('top+', 1)} color="#E5484D" sag={-150} title="Red wire: 5V to the top + rail" />
      <Wire from={scene.pin('GND')} to={scene.rail('bottom-', 2)} color="#2B2D31" sag={30} title="Black wire: GND to the bottom ground rail" />
    </Scene>
  )
}
