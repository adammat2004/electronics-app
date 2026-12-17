import type { ComponentType } from 'react'
import BlinkCircuit, { type LedState } from '../components/BlinkCircuit'
import ButtonCircuit from '../components/ButtonCircuit'
import { BLINK_ID, BLINK_SKETCH, BLINK_STEPS, type Step } from './blink'
import { BUTTON_ID, BUTTON_SKETCH, BUTTON_STEPS } from './button'

export interface CircuitProps {
  led: LedState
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
  },
]
