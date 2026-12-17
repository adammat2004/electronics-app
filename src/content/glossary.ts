export type Category = 'Component' | 'Board' | 'Concept'

export interface GlossaryEntry {
  name: string
  symbol: string
  category: Category
  short: string
  long: string
  tip: string
  link: { href: string; label: string }
}

const OHMS = { href: '/theory/ohms-law', label: "Open Ohm's law" }
const BLINK = { href: '/projects/blink-led', label: 'Used in Blink an LED' }
const PATH = { href: '/path', label: 'See it on the learning path' }
const BREADBOARD = { href: '/theory/breadboard', label: 'Open Reading a breadboard' }

export const GLOSSARY: GlossaryEntry[] = [
  { name: 'LED', symbol: 'LED', category: 'Component', short: 'A tiny light that only lets current flow one way.', long: 'Light-emitting diode. Current flows from the long leg (anode) to the short leg (cathode) and makes it glow. It needs a resistor in series or it will draw too much current.', tip: 'Backwards does no harm: it simply stays dark.', link: BLINK },
  { name: 'Resistor', symbol: 'Ω', category: 'Component', short: 'Limits how much current flows.', long: 'Resists the flow of current, measured in ohms (Ω). The coloured bands tell you its value: red, red, brown is 220 Ω.', tip: 'It works either way round.', link: OHMS },
  { name: 'Breadboard', symbol: '▦', category: 'Component', short: 'Lets you build circuits without soldering.', long: 'In each numbered column, holes a–e are joined underneath, and so are f–j. The channel down the middle separates the two halves. The long + and − rails along the edges carry power and ground.', tip: 'Parts in the same column strip are joined; parts in different columns are not.', link: BREADBOARD },
  { name: 'Jumper wire', symbol: '⌇', category: 'Component', short: 'A short wire with pins on the ends.', long: 'Connects your board to the breadboard, or one row of the breadboard to another. Colours don’t matter electrically, but red for power and black for ground helps you read a circuit.', tip: 'Wiggle a wire if a circuit stops working: loose wires are the most common fault.', link: BLINK },
  { name: 'Push button', symbol: 'BTN', category: 'Component', short: 'Connects two points while pressed.', long: 'A momentary switch. Pair it with a pull-up or pull-down resistor so the pin reads a clear HIGH or LOW.', tip: 'Covered in Level 2: Inputs and outputs.', link: PATH },
  { name: 'Potentiometer', symbol: 'POT', category: 'Component', short: 'A knob that acts as a variable resistor.', long: 'Turning the knob slides a contact along a resistor, giving a voltage you can read with an analog pin.', tip: 'Covered in Level 3: Sensors and analog.', link: PATH },
  { name: 'Arduino Uno', symbol: 'UNO', category: 'Board', short: 'A microcontroller board that runs one sketch.', long: 'Runs your code directly with no operating system. 5 V logic, 14 digital pins and 6 analog inputs. Great for reacting to sensors in real time.', tip: 'Programmed from the Arduino IDE over USB.', link: BLINK },
  { name: 'Raspberry Pi', symbol: 'Pi', category: 'Board', short: 'A small Linux computer with GPIO pins.', long: 'A full computer that runs Linux and Python. Its GPIO pins use 3.3 V logic, so never connect 5 V straight to them.', tip: 'Arrives in Level 4.', link: PATH },
  { name: 'Voltage', symbol: 'V', category: 'Concept', short: 'The push that makes current flow.', long: 'Electrical pressure between two points, measured in volts (V). An Arduino pin set HIGH gives about 5 V.', tip: 'Measured across a part, not through it.', link: OHMS },
  { name: 'Current', symbol: 'I', category: 'Concept', short: 'How much charge flows each second.', long: 'Measured in amps (A) or milliamps (mA). Most LEDs want 20 mA or less.', tip: 'The same current flows through every part in a series circuit.', link: OHMS },
  { name: 'Resistance', symbol: 'R', category: 'Concept', short: 'How hard it is for current to flow.', long: 'Measured in ohms (Ω). Higher resistance means less current for the same voltage.', tip: 'Ohm’s law: V = I × R.', link: OHMS },
  { name: 'PWM', symbol: 'PWM', category: 'Concept', short: 'Fast on-off switching that fakes an in-between level.', long: 'Pulse width modulation switches a pin on and off very quickly. Changing the on-time dims an LED or slows a motor.', tip: 'Covered in Level 2.', link: PATH },
  { name: 'GPIO', symbol: 'IO', category: 'Concept', short: 'General-purpose pins you control from code.', long: 'Pins you can set as inputs or outputs from your program, on both Arduino and Raspberry Pi.', tip: 'Check each board’s voltage before wiring.', link: PATH },
]
