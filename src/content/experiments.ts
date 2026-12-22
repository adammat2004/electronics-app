import type { Placed } from '../sim/build'

interface Example {
  id: string
  title: string
  brief: string
  parts: Placed[]
}

const black = '#2B2D31'
const red = '#E5484D'
const wire = (id: string, a: string, b: string, wireColor: string): Placed => ({ id, kind: 'wire', legs: [a,b], wireColor })
const resistor = (id: string, a: string, b: string, ohms: number): Placed => ({ id, kind: 'resistor', legs: [a,b], ohms })

export const EXAMPLES: Example[] = [
  {
    id: 'divider',
    title: 'Measure a voltage divider',
    brief: 'The two 10 kΩ resistors split 5 V equally at A0. Probe an empty hole in column 6, 12 or 18. Replace one resistor with 1 kΩ and predict the new A0 reading.',
    parts: [
      wire('power', 'uno:5V', 'j6', red),
      resistor('upper', 'g6', 'g12', 10000),
      resistor('lower', 'i12', 'i18', 10000),
      wire('out', 'uno:A0', 'j12', '#2F6FD0'),
      wire('ground', 'uno:GND', 'j18', black),
    ],
  },
  {
    id: 'led-test',
    title: 'Test an LED branch',
    brief: 'Switch D13 to HIGH. The resistor limits current through the LED. Try swapping in a 1 kΩ resistor and compare the meter readings.',
    parts: [
      wire('digital', 'uno:D13', 'a2', red),
      resistor('limit', 'c2', 'c6', 220),
      { id: 'light', kind: 'led', color: 'red', legs: ['e6', 'e7'] },
      wire('return', 'a7', 'top-:5', black),
      wire('ground', 'uno:GND_TOP', 'top-:1', black),
    ],
  },
  {
    id: 'loaded-divider',
    title: 'Load a voltage divider',
    brief: 'A 1 kΩ and a 2.2 kΩ resistor split 5 V, and a 2.2 kΩ load pulls the output down. Predict the voltage in column 12, then probe it. Delete the load and predict it again.',
    parts: [
      wire('power', 'uno:5V', 'j6', red),
      resistor('upper', 'g6', 'g12', 1000),
      resistor('lower', 'i12', 'i18', 2200),
      resistor('load', 'f12', 'f18', 2200),
      wire('ground', 'uno:GND', 'j18', black),
    ],
  },
]
