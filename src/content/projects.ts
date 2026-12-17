import type { ComponentType } from 'react'
import BlinkCircuit, { FaderCircuit, TrafficCircuit, type Brightness } from '../components/BlinkCircuit'
import ButtonCircuit from '../components/ButtonCircuit'
import { BLINK_ID, BLINK_SKETCH, BLINK_STEPS, type Step } from './blink'
import { BUTTON_ID, BUTTON_SKETCH, BUTTON_STEPS } from './button'
import { FADER_ID, FADER_SKETCH, FADER_STEPS } from './fader'
import { BLINK_BUILD, BUTTON_BUILD, DIMMER_BUILD, FADER_BUILD, FAN_BUILD, NIGHT_BUILD, WEATHER_BUILD, SERVO_BUILD, THERMO_BUILD, TRAFFIC_BUILD } from './builds'
import { DimmerCircuit, NightLightCircuit, ThermometerCircuit, type Look } from '../components/AnalogCircuits'
import { DIMMER_ID, DIMMER_SKETCH, DIMMER_STEPS } from './dimmer'
import { NIGHT_ID, NIGHT_SKETCH, NIGHT_STEPS } from './nightlight'
import { PiButtonCircuit, PiWeatherCircuit } from '../components/PiCircuits'
import { PI_DASH_ID, PI_DASH_SKETCH, PI_DASH_STEPS } from './pidash'
import { FanCircuit, ServoDialCircuit } from '../components/MotorCircuits'
import { SERVO_ID, SERVO_SKETCH, SERVO_STEPS } from './servodial'
import { FAN_ID, FAN_SKETCH, FAN_STEPS } from './fan'
import type { LcdView, PinState } from '../sim/sketch'
import { WeatherCircuit } from '../components/WeatherCircuits'
import { WEATHER_ID, WEATHER_SKETCH, WEATHER_STEPS } from './weather'
import { REACTION_ID, REACTION_SKETCH, REACTION_STEPS } from './reaction'
import { PI_BLINK_ID, PI_BLINK_SKETCH, PI_BLINK_STEPS } from './piblink'
import { THERMO_ID, THERMO_SKETCH, THERMO_STEPS } from './thermometer'
import type { Challenge } from '../sim/build'
import { TRAFFIC_ID, TRAFFIC_SKETCH, TRAFFIC_STEPS } from './traffic'

export interface CircuitProps {
  brightness: Brightness
  pressed: boolean
  onPress?: (down: boolean) => void
  look: Look
  /** Pin states while the simulator runs (servo angles, tones). */
  pins?: Record<number, PinState>
  /** The LCD screen while the simulator runs. */
  lcd?: LcdView | null
  /** A Pi web server is running. */
  serving?: boolean
}

/** A sensor the learner controls with a slider in the simulator, wired to an analog pin. */
export interface AnalogControl {
  pin: number // 14 = A0
  kind: 'pot' | 'light' | 'temp'
}

export interface Project {
  id: string
  title: string
  eyebrow: string
  fileName: string
  sketch: string
  steps: Step[]
  parts: string[]
  /** Lesson linked from steps marked theoryLink. */
  theory: { href: string; title: string }
  /** Pin wired to a push button that pulls it to GND when pressed. */
  buttonPin?: number
  Circuit: ComponentType<CircuitProps>
  /** The circuit learners can build themselves on the workbench. */
  build?: Challenge
  analog?: AnalogControl[]
  /** Arduino C++ (default) or Python on a Raspberry Pi. Pin numbers are BCM GPIO numbers for Python. */
  lang?: 'arduino' | 'python'
  /** Has a BME280: show temperature, humidity and pressure sliders. */
  env?: boolean
  /** Runs a Flask web server: show a browser to open its pages. */
  web?: boolean
}

export const PROJECTS: Project[] = [
  {
    id: BLINK_ID,
    title: 'Blink an LED',
    eyebrow: 'Level 1 · Project',
    fileName: 'blink.ino',
    sketch: BLINK_SKETCH,
    steps: BLINK_STEPS,
    parts: ['Arduino Uno and USB cable', 'Breadboard', 'Red LED', '220 Ω resistor (red, red, brown)', '3 jumper wires'],
    theory: { href: '/theory/ohms-law', title: "Ohm's law" },
    Circuit: BlinkCircuit,
    build: BLINK_BUILD,
  },
  {
    id: BUTTON_ID,
    title: 'Button-controlled LED',
    eyebrow: 'Level 2 · Project',
    fileName: 'button.ino',
    sketch: BUTTON_SKETCH,
    steps: BUTTON_STEPS,
    parts: ['Everything from Blink an LED', 'Push button (tactile switch)', '2 more jumper wires'],
    theory: { href: '/theory/pullups', title: 'Buttons and pull-up resistors' },
    buttonPin: 2,
    Circuit: ButtonCircuit,
    build: BUTTON_BUILD,
  },
  {
    id: FADER_ID,
    title: 'LED fader',
    eyebrow: 'Level 2 · Project',
    fileName: 'fader.ino',
    sketch: FADER_SKETCH,
    steps: FADER_STEPS,
    parts: ['Everything from Blink an LED', 'Move one wire to pin 9'],
    theory: { href: '/theory/pwm', title: 'PWM: fake analog' },
    Circuit: FaderCircuit,
    build: FADER_BUILD,
  },
  {
    id: TRAFFIC_ID,
    title: 'Traffic light',
    eyebrow: 'Level 2 · Project',
    fileName: 'traffic_light.ino',
    sketch: TRAFFIC_SKETCH,
    steps: TRAFFIC_STEPS,
    parts: ['Arduino Uno and USB cable', 'Breadboard', 'Red, yellow and green LEDs', '3 × 220 Ω resistors', '7 jumper wires'],
    theory: { href: '/theory/series-parallel', title: 'Series and parallel circuits' },
    Circuit: TrafficCircuit,
    build: TRAFFIC_BUILD,
  },
  {
    id: DIMMER_ID,
    title: 'Potentiometer dimmer',
    eyebrow: 'Level 3 · Project',
    fileName: 'dimmer.ino',
    sketch: DIMMER_SKETCH,
    steps: DIMMER_STEPS,
    parts: ['Your LED fader circuit (LED and 220 Ω resistor on pin 9)', '10 kΩ potentiometer', '3 more jumper wires', '2 wires for the 5V and GND rails'],
    theory: { href: '/theory/dividers', title: 'Voltage dividers' },
    Circuit: DimmerCircuit,
    build: DIMMER_BUILD,
    analog: [{ pin: 14, kind: 'pot' }],
  },
  {
    id: NIGHT_ID,
    title: 'Night light',
    eyebrow: 'Level 3 · Project',
    fileName: 'night_light.ino',
    sketch: NIGHT_SKETCH,
    steps: NIGHT_STEPS,
    parts: ['LED and 220 Ω resistor on pin 9', 'Photoresistor (light sensor, LDR)', '10 kΩ resistor (brown, black, orange)', '5 jumper wires'],
    theory: { href: '/theory/dividers', title: 'Voltage dividers' },
    Circuit: NightLightCircuit,
    build: NIGHT_BUILD,
    analog: [{ pin: 14, kind: 'light' }],
  },
  {
    id: THERMO_ID,
    title: 'Thermometer',
    eyebrow: 'Level 3 · Project',
    fileName: 'thermometer.ino',
    sketch: THERMO_SKETCH,
    steps: THERMO_STEPS,
    parts: ['TMP36 temperature sensor', 'LED and 220 Ω resistor on pin 13', '5 jumper wires'],
    theory: { href: '/theory/analog-read', title: 'Analog read and the serial monitor' },
    Circuit: ThermometerCircuit,
    build: THERMO_BUILD,
    analog: [{ pin: 14, kind: 'temp' }],
  },
  {
    id: PI_BLINK_ID,
    title: 'Blink and button in Python',
    eyebrow: 'Level 4 · Raspberry Pi project',
    fileName: 'blink.py',
    sketch: PI_BLINK_SKETCH,
    steps: PI_BLINK_STEPS,
    parts: ['Raspberry Pi (any model with a 40-pin header) and power supply', 'Breadboard', 'LED', '330 Ω resistor (orange, orange, brown)', 'Push button', '4 female-to-male jumper wires', '2 short jumper wires'],
    theory: { href: '/pi/python-gpio', title: 'Python and GPIO' },
    buttonPin: 2,
    Circuit: PiButtonCircuit,
    lang: 'python',
  },
  {
    id: SERVO_ID,
    title: 'Servo dial',
    eyebrow: 'Level 5 · Project',
    fileName: 'servo_dial.ino',
    sketch: SERVO_SKETCH,
    steps: SERVO_STEPS,
    parts: ['Micro servo (SG90 or similar)', '10 kΩ potentiometer', '3 male-to-male jumper wires for the servo', '5 more jumper wires'],
    theory: { href: '/theory/motor-power', title: 'Powering motors safely' },
    Circuit: ServoDialCircuit,
    build: SERVO_BUILD,
    analog: [{ pin: 14, kind: 'pot' }],
  },
  {
    id: FAN_ID,
    title: 'Fan controller',
    eyebrow: 'Level 5 · Project',
    fileName: 'fan_controller.ino',
    sketch: FAN_SKETCH,
    steps: FAN_STEPS,
    parts: ['Small DC motor (with a fan blade or a bit of tape as a flag)', 'NPN transistor (PN2222 or 2N2222)', '1N4001 diode', '1 kΩ resistor (brown, black, red)', 'TMP36 temperature sensor', '8 jumper wires'],
    theory: { href: '/theory/transistors', title: 'Transistors as switches' },
    Circuit: FanCircuit,
    build: FAN_BUILD,
    analog: [{ pin: 14, kind: 'temp' }],
  },
  {
    id: WEATHER_ID,
    title: 'Weather station',
    eyebrow: 'Level 6 · Project',
    fileName: 'weather_station.ino',
    sketch: WEATHER_SKETCH,
    steps: WEATHER_STEPS,
    parts: ['16×2 LCD with an I2C backpack (4 pins: GND, VCC, SDA, SCL)', 'BME280 sensor board (4-pin I2C version)', '4 female-to-male jumper wires for the LCD', '8 jumper wires'],
    theory: { href: '/theory/i2c-spi', title: 'I2C and SPI' },
    Circuit: WeatherCircuit,
    build: WEATHER_BUILD,
    env: true,
  },
  {
    id: REACTION_ID,
    title: 'Reaction timer',
    eyebrow: 'Level 6 · Project',
    fileName: 'reaction_timer.ino',
    sketch: REACTION_SKETCH,
    steps: REACTION_STEPS,
    parts: ['Your Button-controlled LED build: Arduino, breadboard, LED, 220 Ω resistor, push button, 5 jumper wires'],
    theory: { href: '/theory/interrupts', title: 'Interrupts' },
    buttonPin: 2,
    Circuit: ButtonCircuit,
    build: BUTTON_BUILD,
  },
  {
    id: PI_DASH_ID,
    title: 'Home dashboard on the Pi',
    eyebrow: 'Level 6 · Raspberry Pi project',
    fileName: 'dashboard.py',
    sketch: PI_DASH_SKETCH,
    steps: PI_DASH_STEPS,
    parts: ['Raspberry Pi on your Wi-Fi, with power supply', 'BME280 sensor board (4-pin I2C version)', 'Breadboard', '4 female-to-male jumper wires', '1 short jumper wire', 'A laptop or phone on the same network'],
    theory: { href: '/theory/i2c-spi', title: 'I2C and SPI' },
    Circuit: PiWeatherCircuit,
    lang: 'python',
    env: true,
    web: true,
  },
]
