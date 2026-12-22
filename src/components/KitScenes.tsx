import ArduinoUno from './hardware/ArduinoUno'
import Breadboard from './hardware/Breadboard'
import { Led, Resistor, Tmp36, Wire } from './hardware/Parts'
import { Esp32Board, UlnBoard } from './hardware/Modules'
import { MODULE_COLORS as C, espPin, ulnPin } from './hardware/moduleLayout'
import { add, bbHole, unoPin, type BbRow } from './hardware/geometry'
import { describeLight } from './hardware/light'
import { ARENA, BOXES, ROVER_R, ROVER_START, wheels } from '../sim/rover'
import type { CircuitProps } from '../content/projects'

const svg = { width: '100%', height: 'auto', borderRadius: 10, display: 'block' } as const

/** A 28BYJ-48 turning a disc with a plant on it, in front of a camera. */
export function TurntableScene({ pins }: CircuitProps) {
  const steps = pins?.[8]?.steps ?? 0
  const angle = steps * 360 / 2048
  const uno = { x: 20, y: 96 }, driver = { x: 430, y: 200 }, disc = { x: 700, y: 190 }
  // Half steps through the four coils: light one LED at a time.
  const active = pins ? ((Math.floor(steps / 8) % 4) + 4) % 4 : null
  return <svg viewBox="0 0 860 424" role="img" style={svg} aria-label={`An Arduino on pins 8 to 11 drives a stepper motor through a ULN2003 board. The turntable is at ${Math.round(((angle % 360) + 360) % 360)} degrees.`}>
    <ArduinoUno x={uno.x} y={uno.y} ledL={false} />
    <path d={`M${driver.x + 142} ${driver.y + 62}C620 280 640 250 ${disc.x} ${disc.y}`} stroke="#E8E6DE" strokeWidth="13" fill="none" />
    <path d={`M${driver.x + 142} ${driver.y + 62}C620 280 640 250 ${disc.x} ${disc.y}`} stroke="#F08A24" strokeWidth="2" fill="none" />
    <UlnBoard at={driver} active={active} />
    {[8, 9, 10, 11].map((pin, i) => <Wire key={pin} from={add(uno, unoPin(`D${pin}`))} to={ulnPin(driver, i)} color={[C.BLUE, C.GREEN, C.YELLOW, '#F08A24'][i]} sag={-60 - i * 16} title={`Wire: pin ${pin} to IN${i + 1}`} />)}
    <rect x="620" y="352" width="190" height="56" rx="9" fill="#2F3555" />
    <text x="725" y="386" textAnchor="middle" fontSize="16" fontWeight="700" fill="white">5 V supply</text>
    <g fill="none" strokeWidth="4" strokeLinecap="round">
      <path d={`M624 368H${driver.x + 70}V${driver.y + 150}`} stroke={C.RED} />
      <path d={`M624 392H${driver.x + 44}V${driver.y + 150}M${driver.x + 44} 392H${add(uno, unoPin('GND')).x}V${add(uno, unoPin('GND')).y}`} stroke={C.BLACK} />
    </g>
    <text x="280" y="412" fontSize="14" fontWeight="650" fill="#33384c">Shared GND</text>
    <circle cx={disc.x + 4} cy={disc.y + 6} r="120" opacity=".14" />
    <circle cx={disc.x} cy={disc.y} r="120" fill="#F7F3EA" stroke="#CFC7B4" strokeWidth="3" />
    {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -118V-106" transform={`translate(${disc.x} ${disc.y}) rotate(${i * 45})`} stroke="#A79F8B" strokeWidth="3" />)}
    <g transform={`translate(${disc.x} ${disc.y}) rotate(${angle})`}>
      <path d="M0 -100L-9 -84H9Z" fill="#6046E8" />
      <circle r="42" fill="#C8663E" stroke="#9E4B2A" strokeWidth="4" /><circle r="34" fill="#5A3A28" />
      {[0, 72, 144, 216, 288].map(a => <ellipse key={a} rx="13" ry="32" cy="-26" fill={a ? '#2E9E62' : '#58C487'} stroke="#1F7848" transform={`rotate(${a})`} />)}
    </g>
    <g transform={`translate(${disc.x} 34)`}><rect x="-32" y="-28" width="64" height="38" rx="7" fill="#23263D" /><path d="M-13 10H13L9 24H-9Z" fill="#3E4260" /><circle cx="20" cy="-18" r="4" fill="#FF5B50" /></g>
  </svg>
}

const S = 3 // pixels per cm
/** The room from above, with the wiring underneath. */
export function RoverScene({ pins, rover = ROVER_START }: CircuitProps) {
  const { left, right } = wheels(pins ?? {})
  const word = (v: number) => v > 0 ? 'forwards' : v < 0 ? 'backwards' : 'stopped'
  const W = ARENA.w * S, H = ARENA.h * S
  const r = ROVER_R * S
  const block = (x: number, y: number, w: number, h: number, name: string, fill: string) => <><rect x={x} y={y} width={w} height={h} rx="10" fill={fill} /><text x={x + w / 2} y={y + 22} textAnchor="middle" fill="white" fontSize="15" fontWeight="750">{name}</text></>
  const rows: [string, string, string][] = [['5', 'PWMA', C.YELLOW], ['7', 'AIN1', C.BLUE], ['8', 'AIN2', C.BLUE], ['6', 'PWMB', C.YELLOW], ['9', 'BIN1', C.GREEN], ['10', 'BIN2', C.GREEN]]
  return <svg viewBox={`0 0 ${W} ${H + 236}`} role="img" style={svg} aria-label={`A two-wheeled rover in a room with a sofa, a box and a bag. Left motor ${word(left)}, right motor ${word(right)}.${rover.stuck ? ' It is stuck against something.' : ''} Below: an Arduino drives both motors through a TB6612 board on pins 5 to 10, and reads a distance sensor on pins 12 and 11.`}>
    <rect width={W} height={H} rx="12" fill="#EFE6D8" stroke="#8D7B62" strokeWidth="6" />
    <g stroke="#DCCFB9" strokeWidth="2">{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M4 ${(i + 1) * 50}H${W - 4}`} />)}</g>
    {BOXES.map(b => <g key={b.label}>
      <rect x={b.x * S + 4} y={b.y * S + 5} width={b.w * S} height={b.h * S} rx="9" opacity=".16" />
      <rect x={b.x * S} y={b.y * S} width={b.w * S} height={b.h * S} rx="9" fill={b.label === 'sofa' ? '#6B8FB5' : b.label === 'box' ? '#C59A62' : '#A05D7C'} />
      <text x={(b.x + b.w / 2) * S} y={(b.y + b.h / 2) * S + 5} fontSize="16" fontWeight="700" fill="white" textAnchor="middle">{b.label}</text>
    </g>)}
    <g transform={`translate(${rover.x * S} ${rover.y * S}) rotate(${rover.heading * 180 / Math.PI})`}>
      {pins && <path d="M24 0L130 -17A132 132 0 0 1 130 17Z" fill="#6046E8" opacity=".15" />}
      {[-1, 1].map(side => {
        const v = side < 0 ? left : right
        return <g key={side}><rect x="-17" y={side * r - 6} width="34" height="12" rx="4" fill="#23263D" />
          {v !== 0 && <path d={v > 0 ? 'M-8 0H8M3 -5L8 0L3 5' : 'M8 0H-8M-3 -5L-8 0L-3 5'} transform={`translate(0 ${side * (r + 15)})`} fill="none" stroke="#E5484D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}</g>
      })}
      <rect x="-28" y="-22" width="54" height="44" rx="10" fill={rover.stuck ? '#D9463D' : '#0F8F84'} stroke="#0A6059" strokeWidth="2" />
      <rect x="-20" y="-13" width="26" height="26" rx="3" fill="#0B5C63" /><rect x="22" y="-17" width="8" height="34" rx="2" fill="#1D6FB8" />
      <circle cx="30" cy="-9" r="5" fill="#D9DDE2" /><circle cx="30" cy="9" r="5" fill="#D9DDE2" />
    </g>
    <g transform={`translate(0 ${H + 14})`}>
      {rows.map(([pin, , color], i) => <path key={pin} d={`M300 ${46 + i * 22}H400`} stroke={color} strokeWidth="3" />)}
      <path d="M170 90H130M170 116H130" stroke={C.BLUE} strokeWidth="3" />
      {block(170, 4, 130, 206, 'Arduino Uno', '#087A82')}{block(400, 4, 130, 206, 'TB6612', '#5244A2')}{block(4, 54, 126, 80, 'HC-SR04', '#1D6FB8')}
      {([[0, 'Left motor', left], [118, 'Right motor', right]] as const).map(([y, name, v]) => <g key={name}>
        <path d={`M530 ${y + 32}H580M530 ${y + 54}H580`} stroke="#33384c" strokeWidth="3" />
        {block(580, y + 4, 136, 78, name, '#3C465E')}
        <text x="648" y={y + 56} textAnchor="middle" fill="white" fontSize="15">{word(v)}{v ? ` ${Math.round(Math.abs(v) * 100)}%` : ''}</text>
      </g>)}
      <g fill="white" fontSize="14" fontWeight="600">
        {rows.map(([pin, name], i) => <g key={pin}><text x="290" y={51 + i * 22} textAnchor="end">D{pin}</text><text x="410" y={51 + i * 22}>{name}</text></g>)}
        <text x="180" y="95">D12</text><text x="180" y="121">D11</text><text x="120" y="95" textAnchor="end">TRIG</text><text x="120" y="121" textAnchor="end">ECHO</text>
      </g>
      <text x="360" y="228" textAnchor="middle" fontSize="14" fontWeight="600" fill="#33384c">VCC and STBY to 5V. VM to the motor battery. All grounds joined.</text>
    </g>
  </svg>
}

/** An ESP32 with an LED on GPIO 26 and a TMP36 on GPIO 34. */
export function WifiLampCircuit({ brightness, look, serving }: CircuitProps) {
  const at = { x: 24, y: 130 }, bb = { x: 330, y: 70 }
  const hole = (r: BbRow, c: number) => add(bb, bbHole(r, c))
  const b = brightness(26)
  return <svg viewBox="0 0 774 360" role="img" style={svg} aria-label={`An ESP32 with an LED on GPIO 26 through a 220 ohm resistor and a TMP36 temperature sensor on GPIO 34. The room is ${look.temp} degrees and the LED is ${describeLight(b)}.${serving ? ' The web server is running.' : ''}`}>
    <Esp32Board at={at} online={!!serving} />
    {serving && <g fill="none" stroke="#6046E8" strokeWidth="5" strokeLinecap="round">{[16, 30, 44].map(k => <path key={k} d={`M${262 - k} ${112 - k * .55}Q262 ${112 - k * 1.25} ${262 + k} ${112 - k * .55}`} />)}</g>}
    <Breadboard x={bb.x} y={bb.y} />
    <Resistor from={hole('c', 5)} to={hole('c', 9)} ohms={220} />
    <Led anode={hole('e', 9)} cathode={hole('e', 10)} brightness={b} color="#FFC21A" />
    <Tmp36 vs={hole('e', 19)} out={hole('e', 20)} gnd={hole('e', 21)} />
    <Wire from={espPin(at, 'GND')} to={hole('a', 10)} color={C.BLACK} sag={-95} title="Black wire: GND to the LED’s short leg" />
    <Wire from={hole('b', 10)} to={hole('b', 21)} color={C.BLACK} sag={-22} title="Black wire: ground on to the TMP36" />
    <Wire from={espPin(at, '26')} to={hole('a', 5)} color={C.BLUE} sag={-70} title="Blue wire: GPIO 26 to the resistor" />
    <Wire from={espPin(at, '34')} to={hole('a', 20)} color={C.YELLOW} sag={-90} title="Yellow wire: GPIO 34 to the TMP36’s output" />
    <Wire from={espPin(at, '3V3', 'bottom')} to={hole('f', 19)} color={C.RED} sag={70} title="Red wire: 3V3 to column 19" />
    <Wire from={hole('g', 19)} to={hole('c', 19)} color={C.RED} sag={-6} title="Red wire: across the gap to the TMP36’s +V leg" />
  </svg>
}
