import { chain, combine, type Challenge } from '../sim/build'

const R = (n: string): [string, string] => [`${n}.a`, `${n}.b`]
const LED = (n: string): [string, string] => [`${n}.anode`, `${n}.cathode`]
const BTN = (n: string): [string, string] => [`${n}.l`, `${n}.r`]

function ledOnPin(pin: number, title: string, id: string): Challenge {
  return {
    id,
    title,
    brief: `Wire pin ${pin} through a 220 Ω resistor and a red LED to GND. Remember the long leg of the LED faces the pin side.`,
    parts: {
      R1: { kind: 'resistor', label: 'the resistor', ohms: 220 },
      LED1: { kind: 'led', label: 'the LED', color: 'red', pin },
    },
    alternatives: chain(`uno:D${pin}`, [R('R1'), LED('LED1')], 'uno:GND'),
  }
}

export const BLINK_BUILD = ledOnPin(13, 'Blink an LED', 'build-blink-led')
export const FADER_BUILD = ledOnPin(9, 'LED fader', 'build-fader')

export const BUTTON_BUILD: Challenge = {
  id: 'build-button-led',
  title: 'Button-controlled LED',
  brief: 'Build the Blink circuit on pin 13, then add a push button across the middle gap. Wire one side of the button to pin 2 and the other side to GND.',
  parts: {
    R1: { kind: 'resistor', label: 'the resistor', ohms: 220 },
    LED1: { kind: 'led', label: 'the LED', color: 'red', pin: 13 },
    SW1: { kind: 'button', label: 'the button' },
  },
  alternatives: combine(chain('uno:D13', [R('R1'), LED('LED1')], 'uno:GND'), chain('uno:D2', [BTN('SW1')], 'uno:GND')),
  buttonPin: 2,
}

export const TRAFFIC_BUILD: Challenge = {
  id: 'build-traffic-light',
  title: 'Traffic light',
  brief: 'Three LED circuits side by side: red on pin 12, yellow on pin 11 and green on pin 10. Each LED gets its own 220 Ω resistor, and all three share GND.',
  parts: {
    R1: { kind: 'resistor', label: 'the red LED’s resistor', ohms: 220 },
    R2: { kind: 'resistor', label: 'the yellow LED’s resistor', ohms: 220 },
    R3: { kind: 'resistor', label: 'the green LED’s resistor', ohms: 220 },
    LED1: { kind: 'led', label: 'the red LED', color: 'red', pin: 12 },
    LED2: { kind: 'led', label: 'the yellow LED', color: 'yellow', pin: 11 },
    LED3: { kind: 'led', label: 'the green LED', color: 'green', pin: 10 },
  },
  alternatives: combine(
    chain('uno:D12', [R('R1'), LED('LED1')], 'uno:GND'),
    chain('uno:D11', [R('R2'), LED('LED2')], 'uno:GND'),
    chain('uno:D10', [R('R3'), LED('LED3')], 'uno:GND'),
  ),
}

export const CROSSING_BUILD: Challenge = {
  ...TRAFFIC_BUILD,
  id: 'build-crossing',
  title: 'Pedestrian crossing',
  brief: 'The traffic light (red on pin 12, yellow on 11, green on 10, each with its own 220 Ω resistor) plus a WAIT button across the middle gap, wired between pin 2 and GND.',
  parts: { ...TRAFFIC_BUILD.parts, SW1: { kind: 'button', label: 'the WAIT button' } },
  alternatives: combine(TRAFFIC_BUILD.alternatives, chain('uno:D2', [BTN('SW1')], 'uno:GND')),
  buttonPin: 2,
}

/**
 * A transistor switch: pin 9 drives the base through 1 kΩ, and the
 * transistor connects the LED's circuit (powered from 5V) to GND.
 */
export const TRANSISTOR_BUILD: Challenge = {
  id: 'build-transistor-switch',
  title: 'Transistor switch',
  brief:
    'Let a pin switch a circuit powered from 5V. The simulated transistor reads emitter (E), base (B) and collector (C) from left to right. Check the datasheet for a real part. Wire pin 9 through a 1 kΩ resistor to the base, the emitter to GND, and 5V through a 220 Ω resistor and the LED (long leg first) to the collector.',
  parts: {
    Q1: { kind: 'npn', label: 'the transistor' },
    R1: { kind: 'resistor', label: 'the base resistor', ohms: 1000 },
    R2: { kind: 'resistor', label: 'the LED’s resistor', ohms: 220 },
    LED1: { kind: 'led', label: 'the LED', pin: 9 },
  },
  alternatives: combine(
    chain('uno:D9', [R('R1')], 'Q1.b'),
    [[['Q1.e', 'uno:GND']]],
    chain('uno:5V', [R('R2'), LED('LED1')], 'Q1.c'),
  ),
}

export const DIMMER_BUILD: Challenge = {
  id: 'build-dimmer',
  title: 'Potentiometer dimmer',
  brief: 'An LED with a 220 Ω resistor on pin 9, and a potentiometer with its outer legs on 5V and GND and its middle leg on A0.',
  parts: {
    R1: { kind: 'resistor', label: 'the resistor', ohms: 220 },
    LED1: { kind: 'led', label: 'the LED', pin: 9 },
    POT1: { kind: 'pot', label: 'the potentiometer' },
  },
  alternatives: combine(chain('uno:D9', [R('R1'), LED('LED1')], 'uno:GND'), [[['POT1.a', 'uno:5V'], ['POT1.b', 'uno:GND'], ['POT1.w', 'uno:A0']]]),
}

export const NIGHT_BUILD: Challenge = {
  id: 'build-night-light',
  title: 'Night light',
  brief: 'A divider: 5V → light sensor → A0 → 10 kΩ resistor → GND. Plus an LED with a 220 Ω resistor on pin 9.',
  parts: {
    R1: { kind: 'resistor', label: 'the LED’s resistor', ohms: 220 },
    LED1: { kind: 'led', label: 'the LED', pin: 9 },
    LDR1: { kind: 'ldr', label: 'the light sensor' },
    R2: { kind: 'resistor', label: 'the 10 kΩ resistor', ohms: 10000 },
  },
  alternatives: combine(chain('uno:D9', [R('R1'), LED('LED1')], 'uno:GND'), [[['uno:5V', 'LDR1.a'], ['LDR1.b', 'uno:A0', 'R2.a'], ['R2.b', 'uno:GND']]]),
}

export const THERMO_BUILD: Challenge = {
  id: 'build-thermometer',
  title: 'Thermometer',
  brief: 'A TMP36 with its flat side facing you: left leg to 5V, middle leg to A0, right leg to GND. Plus a warning LED with a 220 Ω resistor on pin 13.',
  parts: {
    R1: { kind: 'resistor', label: 'the resistor', ohms: 220 },
    LED1: { kind: 'led', label: 'the LED', pin: 13 },
    T1: { kind: 'tmp36', label: 'the TMP36' },
  },
  alternatives: combine(chain('uno:D13', [R('R1'), LED('LED1')], 'uno:GND'), [[['T1.vs', 'uno:5V'], ['T1.out', 'uno:A0'], ['T1.gnd', 'uno:GND']]]),
}

export const SERVO_BUILD: Challenge = {
  id: 'build-servo-dial',
  title: 'Servo dial',
  brief: 'The simulator uses one supply. Power a physical servo separately and join grounds. Connect the potentiometer’s ends to 5V and GND and its middle leg to A0. A simulated servo with its brown wire on GND, red on 5V and orange (signal) on pin 9.',
  parts: {
    POT1: { kind: 'pot', label: 'the potentiometer' },
    S1: { kind: 'servo', label: 'the servo' },
  },
  alternatives: [[['POT1.a', 'uno:5V', 'S1.vcc'], ['POT1.b', 'uno:GND', 'S1.gnd'], ['POT1.w', 'uno:A0'], ['S1.sig', 'uno:D9']]],
  servoPin: 9,
}

export const FAN_BUILD: Challenge = {
  id: 'build-fan',
  title: 'Fan controller',
  brief: 'In the simulator, wire pin 9 → 1 kΩ → transistor base. Emitter to GND. Collector to one motor lead, the other motor lead to 5V. A diode across the motor with its stripe (cathode) on the 5V side. A TMP36 on 5V, A0 and GND. For hardware use the project guide with a separate supply and motor driver.',
  parts: {
    Q1: { kind: 'npn', label: 'the transistor' },
    R1: { kind: 'resistor', label: 'the base resistor', ohms: 1000 },
    M1: { kind: 'motor', label: 'the motor' },
    D1: { kind: 'diode', label: 'the diode' },
    T1: { kind: 'tmp36', label: 'the TMP36' },
  },
  alternatives: combine(chain('uno:D9', [R('R1')], 'Q1.b'), [[['Q1.e', 'uno:GND', 'T1.gnd'], ['Q1.c', 'M1.b', 'D1.anode'], ['M1.a', 'D1.cathode', 'uno:5V', 'T1.vs'], ['T1.out', 'uno:A0']]]),
  motorPin: 9,
}

export const WEATHER_BUILD: Challenge = {
  id: 'build-weather',
  title: 'Weather station',
  brief: 'An LCD screen and a BME280 sharing the I2C bus. LCD: GND to GND, VCC to 5V, SDA to A4, SCL to A5. The simulated BME280 breakout has 5 V level shifting. VIN goes to 5 V, GND to GND, SDA to A4 and SCL to A5.',
  parts: {
    L1: { kind: 'lcd', label: 'the LCD' },
    B1: { kind: 'bme280', label: 'the BME280' },
  },
  alternatives: [
    [['L1.sda', 'B1.sda', 'uno:A4'], ['L1.scl', 'B1.scl', 'uno:A5'], ['L1.vcc', 'B1.vin', 'uno:5V'], ['L1.gnd', 'B1.gnd', 'uno:GND']],
    [['L1.sda', 'B1.sda', 'uno:A4'], ['L1.scl', 'B1.scl', 'uno:A5'], ['L1.vcc', 'uno:5V'], ['B1.vin', 'uno:3.3V'], ['L1.gnd', 'B1.gnd', 'uno:GND']],
  ],
  i2c: true,
}

export const PARKING_BUILD: Challenge = {
  id: 'build-parking-sensor',
  title: 'Parking sensor',
  brief: 'An HC-SR04 with VCC on 5V, TRIG on pin 7, ECHO on pin 6 and GND on GND. A buzzer goes between pin 12 and GND.',
  parts: {
    U1: { kind: 'ultrasonic', label: 'the distance sensor' },
    BZ1: { kind: 'buzzer', label: 'the buzzer', pin: 12 },
  },
  alternatives: [[['U1.vcc', 'uno:5V'], ['U1.trig', 'uno:D7'], ['U1.echo', 'uno:D6'], ['U1.gnd', 'uno:GND', 'BZ1.b'], ['BZ1.a', 'uno:D12']]],
}

export const SECURITY_BUILD: Challenge = {
  id: 'build-security-light',
  title: 'Security light',
  brief: 'A motion sensor (PIR) with OUT on pin 2 and a relay module with IN on pin 7, both on 5V and GND. A light sensor and a 10 kΩ resistor form a divider: 5V → light sensor → A0 → 10 kΩ → GND.',
  parts: {
    P1: { kind: 'pir', label: 'the motion sensor' },
    K1: { kind: 'relay', label: 'the relay module', pin: 7 },
    LDR1: { kind: 'ldr', label: 'the light sensor' },
    R1: { kind: 'resistor', label: 'the 10 kΩ resistor', ohms: 10000 },
  },
  alternatives: [[
    ['P1.vcc', 'K1.vcc', 'LDR1.a', 'uno:5V'], ['P1.gnd', 'K1.gnd', 'R1.b', 'uno:GND'],
    ['P1.out', 'uno:D2'], ['K1.in', 'uno:D7'], ['LDR1.b', 'R1.a', 'uno:A0'],
  ]],
}

export const GAUGE_BUILD: Challenge = {
  id: 'build-oled-gauge',
  title: 'OLED gauge',
  brief: 'An OLED screen on the I2C bus: GND to GND, VCC to 5V, SCL to A5 and SDA to A4. A potentiometer has its ends on 5V and GND and its middle leg on A0.',
  parts: {
    O1: { kind: 'oled', label: 'the OLED screen' },
    POT1: { kind: 'pot', label: 'the potentiometer' },
  },
  alternatives: ['uno:5V', 'uno:3.3V'].map(supply => [
    ['O1.gnd', 'POT1.b', 'uno:GND'], ['O1.vcc', supply], ['POT1.a', 'uno:5V'], ['O1.scl', 'uno:A5'], ['O1.sda', 'uno:A4'], ['POT1.w', 'uno:A0'],
  ]),
  i2c: true,
}

export const BUILD_CHALLENGES = [BLINK_BUILD, BUTTON_BUILD, FADER_BUILD, TRAFFIC_BUILD, CROSSING_BUILD, DIMMER_BUILD, NIGHT_BUILD, THERMO_BUILD, TRANSISTOR_BUILD, SERVO_BUILD, FAN_BUILD, WEATHER_BUILD, PARKING_BUILD, SECURITY_BUILD, GAUGE_BUILD]
