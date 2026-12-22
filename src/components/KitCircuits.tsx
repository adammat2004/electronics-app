import Scene from './hardware/Scene'
import { DESK_Y, LCD_Y, scene } from './hardware/unoLayout'
import { Photoresistor, Piezo, Potentiometer, Resistor, Wire } from './hardware/Parts'
import { Oled, Pir, RelayModule, Ultrasonic } from './hardware/Modules'
import { BottomPower } from './AnalogCircuits'
import type { CircuitProps } from '../content/projects'
import type { BbRow } from './hardware/geometry'

const RED = '#E5484D', BLACK = '#2B2D31', BLUE = '#2F6FD0', YELLOW = '#F0B90B'
const row = (r: BbRow, from: number, n: number) => Array.from({ length: n }, (_, i) => scene.hole(r, from + i))

/** HC-SR04 on pins 7 and 6, and a buzzer on pin 12. */
export function ParkingCircuit({ look, pins, brightness }: CircuitProps) {
  const hz = pins?.[12]?.tone
  return <Scene desk ledL={!!pins && brightness(13) > .02} label={`An ultrasonic distance sensor with TRIG on pin 7 and ECHO on pin 6, and a buzzer on pin 12. The nearest object is ${look.distance} centimetres away. The buzzer is ${hz ? 'beeping' : 'silent'}.`}>
    <BottomPower />
    <Piezo plus={scene.hole('d', 21)} minus={scene.hole('d', 24)} sounding={!!hz} />
    <Wire from={scene.pin('D12')} to={scene.hole('a', 21)} color="#F08A24" sag={-75} title="Orange wire: pin 12 to the buzzer" />
    <Wire from={scene.hole('a', 24)} to={scene.groundNear(24)} color={BLACK} sag={-8} title="Black wire: buzzer to the ground rail" />
    <Wire from={scene.hole('f', 14)} to={scene.railNear('bottom+', 13)} color={RED} sag={-8} title="Red wire: sensor VCC to 5V" />
    <Wire from={scene.hole('f', 17)} to={scene.railNear('bottom-', 19)} color={BLACK} sag={-8} title="Black wire: sensor GND to ground" />
    <Wire from={scene.pin('D7')} to={scene.hole('g', 15)} color={BLUE} sag={-70} title="Blue wire: pin 7 to TRIG" />
    <Wire from={scene.pin('D6')} to={scene.hole('g', 16)} color={YELLOW} sag={-50} title="Yellow wire: pin 6 to ECHO" />
    <Ultrasonic legs={row('j', 14, 4)} body={{ x: scene.hole('a', 15).x, y: DESK_Y }} />
  </Scene>
}

/** PIR on pin 2, relay module on pin 7 and a light divider on A0. The relay switches a separate 12 V lamp. */
export function SecurityCircuit({ look, brightness, pins }: CircuitProps) {
  const on = !!pins && brightness(7) > 0
  const relay = { x: 770, y: DESK_Y }
  const lamp = { x: 330, y: DESK_Y - 2 }
  return <Scene desk ledL={false} label={`A motion sensor on pin 2, a relay module on pin 7 and a light sensor on A0. The relay switches a separate 12 volt lamp. ${look.motion ? 'Someone is moving.' : 'Nobody is moving.'} The lamp is ${on ? 'on' : 'off'}.`}>
    <BottomPower />
    <g fill="none" strokeWidth="4" strokeLinecap="round">
      <path d={`M${relay.x} ${relay.y + 52}V${relay.y + 76}H${lamp.x - 150}V${lamp.y + 40}`} stroke="#D93A30" />
      <path d={`M${relay.x + 42} ${relay.y + 52}V${relay.y + 66}H${lamp.x + 14}V${lamp.y + 44}`} stroke="#7A4BD0" />
      <path d={`M${lamp.x - 104} ${lamp.y + 40}V${lamp.y + 62}H${lamp.x - 14}V${lamp.y + 44}`} stroke={BLACK} />
    </g>
    <rect x={lamp.x - 190} y={lamp.y - 34} width="126" height="76" rx="8" fill="#2F3555" />
    <g fill="white" fontSize="14" fontWeight="700" textAnchor="middle"><text x={lamp.x - 127} y={lamp.y - 4}>12 V DC</text><text x={lamp.x - 127} y={lamp.y + 14} fontSize="12">adapter</text>
      <text x={lamp.x - 150} y={lamp.y + 35}>+</text><text x={lamp.x - 104} y={lamp.y + 35}>−</text></g>
    {on && <circle cx={lamp.x} cy={lamp.y} r="68" fill="#FFC94A" opacity=".33" />}
    <circle cx={lamp.x} cy={lamp.y - 6} r="34" fill={on ? '#FFDB70' : '#E4E7EE'} stroke={on ? '#E89A12' : '#9AA1B2'} strokeWidth="3" />
    <path d={`M${lamp.x - 12} ${lamp.y + 18}V${lamp.y - 6}l6 8 6-8 6 8 6-8V${lamp.y + 18}`} fill="none" stroke={on ? '#B86A00' : '#8A91A2'} strokeWidth="2.5" />
    <rect x={lamp.x - 18} y={lamp.y + 24} width="36" height="22" rx="3" fill="#8E949F" />
    <Photoresistor a={scene.hole('f', 3)} b={scene.hole('f', 4)} light={look.light} />
    <Wire from={scene.hole('j', 3)} to={scene.railNear('bottom+', 3)} color={RED} sag={-6} title="Red wire: light sensor to 5V" />
    <Resistor from={scene.hole('h', 4)} to={scene.hole('h', 8)} ohms={10000} />
    <Wire from={scene.hole('j', 8)} to={scene.railNear('bottom-', 9)} color={BLACK} sag={-6} title="Black wire: 10 kΩ resistor to ground" />
    <Wire from={scene.pin('A0')} to={scene.hole('j', 4)} color="#3A9A47" sag={-30} title="Green wire: middle of the divider to A0" />
    <Wire from={scene.hole('f', 12)} to={scene.railNear('bottom+', 11)} color={RED} sag={-8} title="Red wire: motion sensor VCC to 5V" />
    <Wire from={scene.hole('f', 14)} to={scene.railNear('bottom-', 16)} color={BLACK} sag={-8} title="Black wire: motion sensor GND to ground" />
    <Wire from={scene.pin('D2')} to={scene.hole('g', 13)} color={YELLOW} sag={-40} title="Yellow wire: motion sensor OUT to pin 2" />
    <Wire from={scene.hole('f', 25)} to={scene.railNear('bottom+', 24)} color={RED} sag={-8} title="Red wire: relay VCC to 5V" />
    <Wire from={scene.hole('f', 26)} to={scene.railNear('bottom-', 28)} color={BLACK} sag={-8} title="Black wire: relay GND to ground" />
    <Wire from={scene.pin('D7')} to={scene.hole('g', 27)} color={BLUE} sag={-110} title="Blue wire: pin 7 to relay IN" />
    <Pir legs={row('j', 12, 3)} body={{ x: scene.hole('a', 11).x, y: DESK_Y }} motion={look.motion} />
    <RelayModule legs={row('j', 25, 3)} body={relay} on={on} />
  </Scene>
}

/** An I2C OLED and a potentiometer on A0. */
export function GaugeCircuit({ look, oled }: CircuitProps) {
  return <Scene desk="lcd" ledL={false} label={`An OLED screen on the I2C bus and a potentiometer on A0 at ${Math.round(look.pot * 100)}%. ${oled?.text ? `The screen shows ${oled.text.replace(/\s+/g, ' ')}.` : 'The screen is dark.'}`}>
    <BottomPower />
    <Wire from={scene.hole('j', 3)} to={scene.railNear('bottom-', 3)} color={BLACK} sag={-6} title="Black wire: knob to GND" />
    <Wire from={scene.hole('j', 5)} to={scene.railNear('bottom+', 6)} color={RED} sag={-6} title="Red wire: knob to 5V" />
    <Potentiometer a={scene.hole('f', 3)} w={scene.hole('f', 4)} b={scene.hole('f', 5)} value={look.pot} />
    <Wire from={scene.pin('A0')} to={scene.hole('j', 4)} color="#3A9A47" sag={-30} title="Green wire: knob’s middle leg to A0" />
    <Wire from={scene.hole('f', 18)} to={scene.railNear('bottom-', 17)} color={BLACK} sag={-8} title="Black wire: screen GND to ground" />
    <Wire from={scene.hole('f', 19)} to={scene.railNear('bottom+', 22)} color={RED} sag={-8} title="Red wire: screen VCC to 5V" />
    <Wire from={scene.pin('A5')} to={scene.hole('g', 20)} color={YELLOW} sag={-44} title="Yellow wire: A5 to SCL" />
    <Wire from={scene.pin('A4')} to={scene.hole('g', 21)} color={BLUE} sag={-60} title="Blue wire: A4 to SDA" />
    <Oled legs={row('j', 18, 4)} body={{ x: 590, y: LCD_Y }} view={oled} />
  </Scene>
}
