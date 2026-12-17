import type { ComponentType } from 'react'
import BlinkCircuit, { FaderCircuit, TrafficCircuit, type Brightness } from '../components/BlinkCircuit'
import ButtonCircuit from '../components/ButtonCircuit'
import { BLINK_ID, BLINK_SKETCH, BLINK_STEPS, type Step } from './blink'
import { BUTTON_ID, BUTTON_SKETCH, BUTTON_STEPS } from './button'
import { FADER_ID, FADER_SKETCH, FADER_STEPS } from './fader'
import { BLINK_BUILD, BUTTON_BUILD, FADER_BUILD, TRAFFIC_BUILD } from './builds'
import type { Challenge } from '../sim/build'
import { TRAFFIC_ID, TRAFFIC_SKETCH, TRAFFIC_STEPS } from './traffic'

export interface CircuitProps {
  brightness: Brightness
  pressed: boolean
  onPress?: (down: boolean) => void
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
]
