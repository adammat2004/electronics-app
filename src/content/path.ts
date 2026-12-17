export type ItemKind = 'theory' | 'project' | 'pi'

export interface PathItem {
  id: string
  kind: ItemKind
  title: string
  href?: string // only items that exist in this version have a page
}

export interface Level {
  n: number
  name: string
  summary: string
  items: PathItem[]
}

export const LEVELS: Level[] = [
  {
    n: 1,
    name: 'Foundations',
    summary: 'Voltage, current, resistance and your first circuit',
    items: [
      { id: 'ohms-law', kind: 'theory', title: "Ohm's law", href: '/theory/ohms-law' },
      { id: 'breadboard', kind: 'theory', title: 'Reading a breadboard', href: '/theory/breadboard' },
      { id: 'blink-led', kind: 'project', title: 'Blink an LED', href: '/projects/blink-led' },
      { id: 'series-parallel', kind: 'theory', title: 'Series and parallel circuits', href: '/theory/series-parallel' },
    ],
  },
  {
    n: 2,
    name: 'Inputs and outputs',
    summary: 'Digital pins, buttons, pull-up resistors and PWM',
    items: [
      { id: 'digital-pins', kind: 'theory', title: 'Digital pins: HIGH and LOW' },
      { id: 'pullups', kind: 'theory', title: 'Buttons and pull-up resistors' },
      { id: 'pwm', kind: 'theory', title: 'PWM: fake analog' },
      { id: 'button-led', kind: 'project', title: 'Button-controlled LED' },
      { id: 'fader', kind: 'project', title: 'LED fader' },
      { id: 'traffic-light', kind: 'project', title: 'Traffic light' },
    ],
  },
  {
    n: 3,
    name: 'Sensors and analog',
    summary: 'Analog read, voltage dividers, light and temperature sensors',
    items: [
      { id: 'dividers', kind: 'theory', title: 'Voltage dividers' },
      { id: 'analog-read', kind: 'theory', title: 'Analog read and the serial monitor' },
      { id: 'night-light', kind: 'project', title: 'Night light' },
      { id: 'thermometer', kind: 'project', title: 'Thermometer' },
    ],
  },
  {
    n: 4,
    name: 'Raspberry Pi basics',
    summary: 'Linux, Python and GPIO, and how a Pi differs from an Arduino',
    items: [
      { id: 'arduino-vs-pi', kind: 'pi', title: 'Arduino vs Raspberry Pi' },
      { id: 'python-gpio', kind: 'pi', title: 'Python and GPIO' },
      { id: 'pi-blink', kind: 'pi', title: 'Blink and button in Python' },
      { id: 'pi-serial', kind: 'pi', title: 'Pi talks to Arduino over serial' },
    ],
  },
  {
    n: 5,
    name: 'Motors and power',
    summary: 'Transistors, diodes, servos, DC motors and power supplies',
    items: [
      { id: 'transistors', kind: 'theory', title: 'Transistors as switches' },
      { id: 'motor-power', kind: 'theory', title: 'Powering motors safely' },
      { id: 'servo-dial', kind: 'project', title: 'Servo dial' },
      { id: 'fan', kind: 'project', title: 'Fan controller' },
    ],
  },
  {
    n: 6,
    name: 'Advanced projects',
    summary: 'I2C, SPI, displays, interrupts, Wi-Fi and reading datasheets',
    items: [
      { id: 'i2c-spi', kind: 'theory', title: 'I2C and SPI' },
      { id: 'datasheets', kind: 'theory', title: 'Reading a datasheet' },
      { id: 'weather', kind: 'project', title: 'Weather station' },
      { id: 'pi-dashboard', kind: 'pi', title: 'Home dashboard on the Pi' },
    ],
  },
]

export function levelProgress(level: Level, done: Record<string, boolean>) {
  const finished = level.items.filter((i) => done[i.id]).length
  return { finished, total: level.items.length, pct: Math.round((finished / level.items.length) * 100) }
}
