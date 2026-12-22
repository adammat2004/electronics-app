import { expandLegs, type PartKind, type Placed } from '../sim/build'

export type Placement = Omit<Placed, 'id'> & { purpose: string }
const wire = (a: string, b: string, purpose: string): Placement => ({ kind: 'wire', legs: [a, b], purpose })
const resistor = (a: string, b: string, ohms: number, purpose: string): Placement => ({ kind: 'resistor', legs: [a, b], ohms, purpose })
const plug = (kind: PartKind, at: string, purpose: string): Placement => ({ kind, legs: expandLegs(kind, at)!, purpose })

const ground = wire('uno:GND_TOP', 'top-:1', 'Connect the entire top minus rail to the Arduino ground.')
function led(pin: number, col = 2, color: Placed['color'] = 'red', rail = 5): Placement[] {
  return [
    wire(`uno:D${pin}`, `a${col}`, `Carry the signal from pin ${pin} into column ${col}.`),
    resistor(`c${col}`, `c${col + 4}`, 220, `Holes a–e in column ${col} share a metal strip. Limit the current before it reaches the LED.`),
    { kind: 'led', color, legs: [`e${col + 4}`, `e${col + 5}`], purpose: 'The long leg shares the resistor’s column. Put the short leg in the next column.' },
    wire(`a${col + 5}`, `top-:${rail}`, 'Return the short leg to the minus rail.'),
  ]
}
const power = [
  wire('uno:5V', 'bottom+:1', 'Power the bottom positive rail in the simulator.'),
  wire('uno:GND', 'bottom-:2', 'Connect the bottom minus rail to ground.'),
]
const pot = [
  plug('pot', 'f3', 'Give the two ends of the dial and its wiper separate strips.'),
  wire('j3', 'bottom-:3', 'Connect the first end to ground.'),
  wire('j5', 'bottom+:4', 'Connect the opposite end to 5 V.'),
  wire('uno:A0', 'j4', 'Read the voltage on the middle leg at A0.'),
]
const temp = [
  plug('tmp36', 'f3', 'Place the sensor with its flat face towards you.'),
  wire('j3', 'bottom+:2', 'Power the sensor’s left leg.'),
  wire('j5', 'bottom-:4', 'Ground the right leg.'),
  wire('uno:A0', 'j4', 'Read the temperature voltage at A0.'),
]

// Each guide is one layout. Electrical checking accepts equivalent layouts.
export const WIRING: Record<string, Placement[]> = {
  'build-blink-led': [...led(13), ground],
  'build-fader': [...led(9), ground],
  'build-button-led': [
    ...led(13), ground, plug('button', 'e14', 'Bridge the centre gap with the button.'),
    wire('uno:D2', 'a14', 'Read the button with pin 2.'),
    wire('a16', 'top-:12', 'Pressing the switch will connect the input to ground.'),
  ],
  'build-traffic-light': [...led(12), ground, ...led(11, 9, 'yellow', 11), ...led(10, 16, 'green', 17)],
  'build-crossing': [
    ...led(12), ground, ...led(11, 9, 'yellow', 11), ...led(10, 16, 'green', 17),
    plug('button', 'e24', 'Bridge the centre gap with the WAIT button.'),
    wire('uno:D2', 'a24', 'Read the button with pin 2.'),
    wire('a26', 'top-:20', 'Pressing the button connects pin 2 to ground.'),
  ],
  'build-dimmer': [...led(9, 14, 'red', 15), ground, ...power, ...pot],
  'build-night-light': [
    ...led(9, 14, 'red', 15), ground, ...power,
    { kind: 'ldr', legs: ['f3', 'f4'], purpose: 'Start a divider with a light-dependent resistor.' },
    wire('j3', 'bottom+:2', 'Supply 5 V to the light sensor.'),
    resistor('h4', 'h8', 10000, 'Share the sensor’s second strip to form the divider midpoint.'),
    wire('j8', 'bottom-:6', 'Ground the far end of the fixed resistor.'),
    wire('uno:A0', 'j4', 'Read the midpoint voltage at A0.'),
  ],
  'build-thermometer': [...led(13, 14, 'red', 15), ground, ...power, ...temp],
  'build-servo-dial': [
    ...power, ...pot, plug('servo', 'j20', 'Plug in the ground, power and signal leads in order.'),
    wire('f20', 'bottom-:15', 'Use the shared ground for the servo.'),
    wire('f21', 'bottom+:17', 'Supply the simulated servo with 5 V.'),
    wire('uno:D9', 'g22', 'Carry position pulses from pin 9 to the signal lead.'),
  ],
  'build-fan': [
    ...power, ...temp, plug('npn', 'f12', 'Place the simulated transistor with emitter, base and collector left to right.'),
    resistor('h9', 'h13', 1000, 'Limit the current flowing into the base.'),
    wire('uno:D9', 'g9', 'Connect the PWM output to the resistor.'),
    wire('j12', 'bottom-:9', 'Give current a path from the emitter back to ground.'),
    { kind: 'diode', legs: ['h14', 'h18'], purpose: 'The plain end goes to the collector. The striped end will face the positive supply.' },
    { kind: 'motor', legs: ['i18', 'i14'], purpose: 'Put the motor across the diode.' },
    wire('j18', 'bottom+:15', 'Supply the simulated motor from the positive rail.'),
  ],
  'build-weather': [
    ...power, plug('lcd', 'j10', 'Place GND, VCC, SDA and SCL in different columns.'),
    wire('i10', 'bottom-:8', 'Ground the LCD.'),
    wire('i11', 'bottom+:9', 'Power the LCD.'),
    plug('bme280', 'f20', 'Place the sensor with VIN on the left.'),
    wire('j20', 'bottom+:16', 'Power the simulated 5 V-compatible breakout.'),
    wire('j21', 'bottom-:17', 'Use the same ground as the screen.'),
    wire('uno:A4', 'g12', 'Connect the LCD data line to SDA on A4.'),
    wire('uno:A5', 'g13', 'Connect the LCD clock to SCL on A5.'),
    wire('h12', 'h23', 'Share SDA with the sensor.'),
    wire('i13', 'i22', 'Share SCL with the sensor.'),
  ],
  'build-parking-sensor': [
    ground, ...power,
    { kind: 'buzzer', legs: ['d21', 'd24'], purpose: 'Put its two legs in different columns.' },
    wire('uno:D12', 'a21', 'Drive one leg from pin 12.'),
    wire('a24', 'top-:21', 'Return the other leg to ground.'),
    plug('ultrasonic', 'j14', 'Plug in the sensor’s leads: VCC, TRIG, ECHO, GND.'),
    wire('f14', 'bottom+:10', 'Power the sensor.'),
    wire('f17', 'bottom-:15', 'Ground the sensor.'),
    wire('uno:D7', 'g15', 'Pin 7 starts each ping.'),
    wire('uno:D6', 'g16', 'Pin 6 times the echo.'),
  ],
  'build-security-light': [
    ground, ...power,
    { kind: 'ldr', legs: ['f3', 'f4'], purpose: 'Start the divider with the light sensor.' },
    wire('j3', 'bottom+:2', 'Supply 5 V to the light sensor.'),
    resistor('h4', 'h8', 10000, 'Share the light sensor’s second column to form the divider’s midpoint.'),
    wire('j8', 'bottom-:6', 'Ground the far end of the resistor.'),
    wire('uno:A0', 'j4', 'Read the light level at A0.'),
    plug('pir', 'j12', 'Plug in the motion sensor’s leads: VCC, OUT, GND.'),
    wire('f12', 'bottom+:9', 'Power the motion sensor.'),
    wire('uno:D2', 'g13', 'Read the motion signal with pin 2.'),
    wire('f14', 'bottom-:11', 'Ground the motion sensor.'),
    plug('relay', 'j25', 'Plug in the relay module’s leads: VCC, GND, IN.'),
    wire('f25', 'bottom+:20', 'Power the relay module.'),
    wire('f26', 'bottom-:21', 'Ground the relay module.'),
    wire('uno:D7', 'g27', 'Pin 7 switches the relay.'),
  ],
  'build-oled-gauge': [
    ...power, ...pot, plug('oled', 'j18', 'Plug in the screen’s leads: GND, VCC, SCL, SDA.'),
    wire('f18', 'bottom-:14', 'Ground the screen.'),
    wire('f19', 'bottom+:15', 'Power the screen.'),
    wire('uno:A5', 'g20', 'Connect the clock line, SCL, to A5.'),
    wire('uno:A4', 'g21', 'Connect the data line, SDA, to A4.'),
  ],
  'build-transistor-switch': [
    ...power, plug('npn', 'f12', 'Place the simulated transistor across three columns.'),
    resistor('h9', 'h13', 1000, 'Limit the base current.'),
    wire('uno:D9', 'g9', 'Drive the base resistor from pin 9.'),
    wire('j12', 'bottom-:9', 'Ground the emitter.'),
    wire('j19', 'bottom+:15', 'Bring 5 V to one end of the LED resistor.'),
    resistor('h19', 'h15', 220, 'Limit the current through the LED.'),
    { kind: 'led', legs: ['i15', 'i14'], color: 'red', purpose: 'The anode goes to the resistor. The cathode shares the collector’s strip.' },
  ],
}

export function matches(part: Placed, target: Placement) {
  if (part.kind !== target.kind || part.ohms !== target.ohms || part.color !== target.color) return false
  return part.legs.every((leg, i) => target.legs[i] === leg)
    || (['resistor', 'wire', 'ldr', 'motor', 'buzzer'].includes(part.kind) && part.legs.every((leg,i) => target.legs[1-i] === leg))
}
