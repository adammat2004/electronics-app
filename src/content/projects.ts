import type { ComponentType, ReactNode } from 'react'
import BlinkCircuit, { FaderCircuit, TrafficCircuit, type Brightness } from '../components/BlinkCircuit'
import ButtonCircuit from '../components/ButtonCircuit'
import { BLINK_ID, BLINK_SKETCH, BLINK_STEPS, type Step } from './blink'
import { BUTTON_ID, BUTTON_SKETCH, BUTTON_STEPS } from './button'
import { FADER_ID, FADER_SKETCH, FADER_STEPS } from './fader'
import { CROSSING_BUILD, BLINK_BUILD, BUTTON_BUILD, DIMMER_BUILD, FADER_BUILD, FAN_BUILD, NIGHT_BUILD, WEATHER_BUILD, SERVO_BUILD, THERMO_BUILD, TRAFFIC_BUILD } from './builds'
import { DimmerCircuit, NightLightCircuit, ThermometerCircuit, type Look } from '../components/AnalogCircuits'
import { DIMMER_ID, DIMMER_SKETCH, DIMMER_STEPS } from './dimmer'
import { NIGHT_ID, NIGHT_SKETCH, NIGHT_STEPS } from './nightlight'
import { PiButtonCircuit, PiWeatherCircuit } from '../components/PiCircuits'
import { PI_DASH_ID, PI_DASH_SKETCH, PI_DASH_STEPS } from './pidash'
import { FanCircuit, ServoDialCircuit } from '../components/MotorCircuits'
import { SERVO_ID, SERVO_SKETCH, SERVO_STEPS } from './servodial'
import { FAN_ID, FAN_SKETCH, FAN_STEPS } from './fan'
import type { LcdView, PinState } from '../sim/sketch'
import type { OledView } from '../sim/oled'
import type { RoverState } from '../sim/rover'
import { KIT_PROJECTS } from './kitprojects'
import { WeatherCircuit } from '../components/WeatherCircuits'
import { WEATHER_ID, WEATHER_SKETCH, WEATHER_STEPS } from './weather'
import { REACTION_ID, REACTION_SKETCH, REACTION_STEPS } from './reaction'
import { PI_BLINK_ID, PI_BLINK_SKETCH, PI_BLINK_STEPS } from './piblink'
import { THERMO_ID, THERMO_SKETCH, THERMO_STEPS } from './thermometer'
import type { Challenge } from '../sim/build'
import { CHALLENGES } from './challenges'
import { TRAFFIC_ID, TRAFFIC_SKETCH, TRAFFIC_STEPS } from './traffic'
import { BuzzerCounterCircuit, CrossingCircuit, ShiftRegisterCircuit } from '../components/LogicCircuits'
import { PiAlarmCircuit } from '../components/PiCircuits'
import { BUZZER_COUNTER_ID, BUZZER_COUNTER_SKETCH, BUZZER_COUNTER_STEPS } from './buzzercounter'
import { CROSSING_ID, CROSSING_SKETCH, CROSSING_STEPS } from './crossing'
import { SHIFT_ID, SHIFT_SKETCH, SHIFT_STEPS } from './shiftreg'
import { PI_ALARM_ID, PI_ALARM_SKETCH, PI_ALARM_STEPS } from './pialarm'
import { PI_REACTION_ID, PI_REACTION_SKETCH, PI_REACTION_STEPS } from './pireaction'

export interface CircuitProps {
  brightness: Brightness
  pressed: boolean
  onPress?: (down: boolean) => void
  look: Look
  /** Pin states while the simulator runs (servo angles, tones). */
  pins?: Record<number, PinState>
  /** The LCD screen while the simulator runs. */
  lcd?: LcdView | null
  /** A web server is running on the Pi or ESP32. */
  serving?: boolean
  /** The OLED's pixels after the last display(). */
  oled?: OledView | null
  /** Where the simulated robot is. */
  rover?: RoverState
}

/** A sensor the learner controls with a slider in the simulator, wired to an analog pin. */
export interface AnalogControl {
  pin: number // 14 = A0
  kind: 'pot' | 'light' | 'temp'
}

export interface Project {
  id: string
  fileName: string
  sketch: string
  steps: Step[]
  parts: string[]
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
  /** A buzzer on this pin: play its tone() (or a beep while it is HIGH) through the speakers. */
  sound?: number
  /** An ESP32 instead of an Uno. */
  board?: 'esp32'
  /** An ultrasonic sensor's pins. */
  sonar?: { trig: number; echo: number }
  /** A PIR motion sensor on this pin. */
  motionPin?: number
  /** Has an I2C OLED at 0x3C. */
  oled?: boolean
  /** Drives a simulated robot around a room. */
  rover?: boolean
  /** The address bar text of the simulated browser. */
  host?: string
  /** Extra advice for a physical build. */
  hardwareNote?: ReactNode
}

const CORE_PROJECTS: Project[] = [
  {
    id: BLINK_ID,
    fileName: 'blink.ino',
    sketch: BLINK_SKETCH,
    steps: BLINK_STEPS,
    parts: ['Arduino Uno and USB cable', 'Breadboard', 'Red LED', '220 Ω resistor (red, red, brown)', '3 jumper wires'],
    Circuit: BlinkCircuit,
    build: BLINK_BUILD,
  },
  {
    id: BUTTON_ID,
    fileName: 'button.ino',
    sketch: BUTTON_SKETCH,
    steps: BUTTON_STEPS,
    parts: ['Everything from Blink an LED', 'Push button (tactile switch)', '2 more jumper wires'],
    buttonPin: 2,
    Circuit: ButtonCircuit,
    build: BUTTON_BUILD,
  },
  {
    id: FADER_ID,
    fileName: 'fader.ino',
    sketch: FADER_SKETCH,
    steps: FADER_STEPS,
    parts: ['Everything from Blink an LED', 'Move one wire to pin 9'],
    Circuit: FaderCircuit,
    build: FADER_BUILD,
  },
  {
    id: TRAFFIC_ID,
    fileName: 'traffic_light.ino',
    sketch: TRAFFIC_SKETCH,
    steps: TRAFFIC_STEPS,
    parts: ['Arduino Uno and USB cable', 'Breadboard', 'Red, yellow and green LEDs', '3 × 220 Ω resistors', '7 jumper wires'],
    Circuit: TrafficCircuit,
    build: TRAFFIC_BUILD,
  },
  {
    id: BUZZER_COUNTER_ID,
    fileName: 'buzzer_counter.ino',
    sketch: BUZZER_COUNTER_SKETCH,
    steps: BUZZER_COUNTER_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', 'Common-cathode 7-segment display (e.g. 5161AS)', '220 Ω resistor', 'Push button', 'Piezo buzzer (passive)', '12 jumper wires'],
    buttonPin: 2,
    Circuit: BuzzerCounterCircuit,
    sound: 12,
  },
  {
    id: CROSSING_ID,
    fileName: 'crossing.ino',
    sketch: CROSSING_SKETCH,
    steps: CROSSING_STEPS,
    parts: ['Your traffic light build: Arduino, breadboard, red, yellow and green LEDs, 3 × 220 Ω resistors', 'Push button', '2 more jumper wires'],
    buttonPin: 2,
    Circuit: CrossingCircuit,
    build: CROSSING_BUILD,
  },
  {
    id: SHIFT_ID,
    fileName: 'shift_register.ino',
    sketch: SHIFT_SKETCH,
    steps: SHIFT_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', '74HC595 shift register', '8 LEDs', '8 × 1 kΩ resistors (brown, black, red)', 'About 20 jumper wires'],
    Circuit: ShiftRegisterCircuit,
  },
  {
    id: DIMMER_ID,
    fileName: 'dimmer.ino',
    sketch: DIMMER_SKETCH,
    steps: DIMMER_STEPS,
    parts: ['Your LED fader circuit (LED and 220 Ω resistor on pin 9)', '10 kΩ potentiometer', '3 more jumper wires', '2 wires for the 5V and GND rails'],
    Circuit: DimmerCircuit,
    build: DIMMER_BUILD,
    analog: [{ pin: 14, kind: 'pot' }],
  },
  {
    id: NIGHT_ID,
    fileName: 'night_light.ino',
    sketch: NIGHT_SKETCH,
    steps: NIGHT_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', 'LED and 220 Ω resistor on pin 9', 'Photoresistor (LDR)', '10 kΩ resistor (brown, black, orange)', '8 jumper wires'],
    Circuit: NightLightCircuit,
    build: NIGHT_BUILD,
    analog: [{ pin: 14, kind: 'light' }],
  },
  {
    id: THERMO_ID,
    fileName: 'thermometer.ino',
    sketch: THERMO_SKETCH,
    steps: THERMO_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', 'TMP36 temperature sensor', 'LED and 220 Ω resistor on pin 13', '8 jumper wires'],
    Circuit: ThermometerCircuit,
    build: THERMO_BUILD,
    analog: [{ pin: 14, kind: 'temp' }],
  },
  {
    id: PI_BLINK_ID,
    fileName: 'blink.py',
    sketch: PI_BLINK_SKETCH,
    steps: PI_BLINK_STEPS,
    parts: ['Raspberry Pi (any model with a 40-pin header) and power supply', 'Breadboard', 'LED', '330 Ω resistor (orange, orange, brown)', 'Push button', '4 female-to-male jumper wires', '2 short jumper wires'],
    buttonPin: 2,
    Circuit: PiButtonCircuit,
    lang: 'python',
  },
  {
    id: PI_REACTION_ID,
    fileName: 'reaction.py',
    sketch: PI_REACTION_SKETCH,
    steps: PI_REACTION_STEPS,
    parts: ['Your Python button & LED circuit: Raspberry Pi, breadboard, LED, 330 Ω resistor, push button and jumper wires'],
    buttonPin: 2,
    Circuit: PiButtonCircuit,
    lang: 'python',
  },
  {
    id: PI_ALARM_ID,
    fileName: 'alarm.py',
    sketch: PI_ALARM_SKETCH,
    steps: PI_ALARM_STEPS,
    parts: ['Your Python button & LED circuit', 'Active buzzer (beeps by itself on 3.3–5 V)', '2 more female-to-male jumper wires'],
    buttonPin: 2,
    Circuit: PiAlarmCircuit,
    lang: 'python',
    sound: 27,
  },
  {
    id: SERVO_ID,
    fileName: 'servo_dial.ino',
    sketch: SERVO_SKETCH,
    steps: SERVO_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', '5 V positional micro servo', 'Regulated 5 V servo supply rated for stall current', '10 kΩ potentiometer', 'Servo connector and jumper wires'],
    Circuit: ServoDialCircuit,
    build: SERVO_BUILD,
    analog: [{ pin: 14, kind: 'pot' }],
  },
  {
    id: FAN_ID,
    fileName: 'fan_controller.ino',
    sketch: FAN_SKETCH,
    steps: FAN_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', '5 V brushed motor, stall current under 1 A', 'Adafruit MOSFET Driver with flyback diode', 'Regulated 5 V motor supply rated for stall current', 'TMP36, wires and motor mount'],
    Circuit: FanCircuit,
    build: FAN_BUILD,
    analog: [{ pin: 14, kind: 'temp' }],
  },
  {
    id: WEATHER_ID,
    fileName: 'weather_station.ino',
    sketch: WEATHER_SKETCH,
    steps: WEATHER_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', '16×2 LCD with an I2C backpack (4 pins: GND, VCC, SDA, SCL)', 'BME280 breakout with 5 V regulation and logic level shifting', '4 female-to-male jumper wires for the LCD', '8 jumper wires'],
    Circuit: WeatherCircuit,
    build: WEATHER_BUILD,
    env: true,
  },
  {
    id: REACTION_ID,
    fileName: 'reaction_timer.ino',
    sketch: REACTION_SKETCH,
    steps: REACTION_STEPS,
    parts: ['Your Button-controlled LED build: Arduino, breadboard, LED, 220 Ω resistor, push button, 5 jumper wires'],
    buttonPin: 2,
    Circuit: ButtonCircuit,
    build: BUTTON_BUILD,
  },
  {
    id: PI_DASH_ID,
    fileName: 'dashboard.py',
    sketch: PI_DASH_SKETCH,
    steps: PI_DASH_STEPS,
    parts: ['Raspberry Pi on your Wi-Fi, with power supply', 'BME280 sensor board (4-pin I2C version)', 'Breadboard', '4 female-to-male jumper wires', '1 short jumper wire', 'A laptop or phone on the same network'],
    Circuit: PiWeatherCircuit,
    lang: 'python',
    env: true,
    web: true,
  },
  ...KIT_PROJECTS,
]

/** Every project ends with its coding challenges. */
export const PROJECTS: Project[] = CORE_PROJECTS.map((p) => ({
  ...p, steps: [...p.steps, ...CHALLENGES[p.id].more.map(({ title, body }) => ({ title, body }))],
}))
