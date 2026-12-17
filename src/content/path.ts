export type ItemKind = 'theory' | 'project' | 'pi'

export interface PathItem {
  id: string
  kind: ItemKind
  title: string
  href?: string // only items that exist in this version have a page
  blurb?: string // shown on Home when this is the next thing to do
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
      { id: 'ohms-law', kind: 'theory', title: "Ohm's law", href: '/theory/ohms-law', blurb: 'The one rule that tells you which resistor keeps an LED safe. About 8 minutes.' },
      { id: 'breadboard', kind: 'theory', title: 'Reading a breadboard', href: '/theory/breadboard', blurb: 'Click around a breadboard to see which holes are joined underneath. About 5 minutes.' },
      { id: 'blink-led', kind: 'project', title: 'Blink an LED', href: '/projects/blink-led', blurb: 'Your first circuit and sketch. Works in the simulator or on your own Arduino.' },
      { id: 'series-parallel', kind: 'theory', title: 'Series and parallel circuits', href: '/theory/series-parallel', blurb: 'Two ways to connect parts, and how they share current and voltage. About 10 minutes.' },
    ],
  },
  {
    n: 2,
    name: 'Inputs and outputs',
    summary: 'Digital pins, buttons, pull-up resistors and PWM',
    items: [
      { id: 'digital-pins', kind: 'theory', title: 'Digital pins: HIGH and LOW', href: '/theory/digital-pins', blurb: 'What a pin really does when your code says HIGH or LOW. About 6 minutes.' },
      { id: 'pullups', kind: 'theory', title: 'Buttons and pull-up resistors', href: '/theory/pullups', blurb: 'Why a button pin needs a pull-up resistor, shown live. About 8 minutes.' },
      { id: 'pwm', kind: 'theory', title: 'PWM: fake analog', href: '/theory/pwm', blurb: 'How a pin that can only be on or off makes an LED glow at half brightness. About 7 minutes.' },
      { id: 'button-led', kind: 'project', title: 'Button-controlled LED', href: '/projects/button-led', blurb: 'Add a push button and decide when the LED lights. Works in the simulator or for real.' },
      { id: 'fader', kind: 'project', title: 'LED fader', href: '/projects/fader', blurb: 'Make an LED breathe in and out with analogWrite and for loops.' },
      { id: 'traffic-light', kind: 'project', title: 'Traffic light', href: '/projects/traffic-light', blurb: 'Three LEDs, three pins, one sequence. Your biggest build so far.' },
    ],
  },
  {
    n: 3,
    name: 'Sensors and analog',
    summary: 'Analog read, voltage dividers, light and temperature sensors',
    items: [
      { id: 'dividers', kind: 'theory', title: 'Voltage dividers', href: '/theory/dividers', blurb: 'Two resistors make a new voltage. The trick behind every analog sensor. About 8 minutes.' },
      { id: 'analog-read', kind: 'theory', title: 'Analog read and the serial monitor', href: '/theory/analog-read', blurb: 'Turn a voltage into a number and print it to your laptop. About 8 minutes.' },
      { id: 'dimmer', kind: 'project', title: 'Potentiometer dimmer', href: '/projects/dimmer', blurb: 'Turn a knob, dim an LED: your first analog input.' },
      { id: 'night-light', kind: 'project', title: 'Night light', href: '/projects/night-light', blurb: 'An LED that switches on by itself when the room gets dark.' },
      { id: 'thermometer', kind: 'project', title: 'Thermometer', href: '/projects/thermometer', blurb: 'Read a temperature sensor and print degrees to the serial monitor.' },
    ],
  },
  {
    n: 4,
    name: 'Raspberry Pi basics',
    summary: 'Linux, Python and GPIO, and how a Pi differs from an Arduino',
    items: [
      { id: 'arduino-vs-pi', kind: 'pi', title: 'Arduino vs Raspberry Pi', href: '/pi/arduino-vs-pi', blurb: 'Two very different boards, and when to reach for each. About 6 minutes.' },
      { id: 'python-gpio', kind: 'pi', title: 'Python and GPIO', href: '/pi/python-gpio', blurb: 'Explore the Pi’s 40-pin header and write your first Python for it. About 10 minutes.' },
      { id: 'pi-blink', kind: 'pi', title: 'Blink and button in Python', href: '/projects/pi-blink', blurb: 'Your Blink and Button circuit again, this time on a Raspberry Pi in Python.' },
      { id: 'pi-serial', kind: 'pi', title: 'Pi talks to Arduino over serial', href: '/pi/serial', blurb: 'The Arduino reads a sensor, the Pi reacts. Two programs, one USB cable.' },
    ],
  },
  {
    n: 5,
    name: 'Motors and power',
    summary: 'Transistors, diodes, servos, DC motors and power supplies',
    items: [
      { id: 'transistors', kind: 'theory', title: 'Transistors as switches', href: '/theory/transistors', blurb: 'Let a tiny pin current switch a big one. About 10 minutes.' },
      { id: 'motor-power', kind: 'theory', title: 'Powering motors safely', href: '/theory/motor-power', blurb: 'Flyback diodes, separate supplies and shared grounds. About 7 minutes.' },
      { id: 'servo-dial', kind: 'project', title: 'Servo dial', href: '/projects/servo-dial', blurb: 'Turn a knob and a servo follows: your first motor.' },
      { id: 'fan', kind: 'project', title: 'Fan controller', href: '/projects/fan', blurb: 'A transistor-switched fan that speeds up as it gets warmer.' },
    ],
  },
  {
    n: 6,
    name: 'Advanced projects',
    summary: 'I2C, SPI, displays, interrupts, Wi-Fi and reading datasheets',
    items: [
      { id: 'i2c-spi', kind: 'theory', title: 'I2C and SPI', href: '/theory/i2c-spi', blurb: 'How screens and sensors share two wires, bit by bit. About 12 minutes.' },
      { id: 'datasheets', kind: 'theory', title: 'Reading a datasheet', href: '/theory/datasheets', blurb: 'Find the five things that matter in any part’s manual. About 10 minutes.' },
      { id: 'interrupts', kind: 'theory', title: 'Interrupts', href: '/theory/interrupts', blurb: 'React the instant a pin changes, even in the middle of delay(). About 10 minutes.' },
      { id: 'reaction-timer', kind: 'project', title: 'Reaction timer', href: '/projects/reaction-timer', blurb: 'Your first function and your first interrupt: time a button press to the millisecond.' },
      { id: 'weather', kind: 'project', title: 'Weather station', href: '/projects/weather', blurb: 'A BME280 sensor and an LCD screen sharing two wires: your first I2C build.' },
      { id: 'wifi-boards', kind: 'theory', title: 'Wi-Fi boards: ESP32 and Pico W', href: '/theory/wifi-boards', blurb: 'Put a sensor on your network, and what changes at 3.3 V. About 8 minutes.' },
      { id: 'pi-dashboard', kind: 'pi', title: 'Home dashboard on the Pi', href: '/projects/pi-dashboard', blurb: 'Serve a live weather page from your Pi that any phone on your Wi-Fi can open.' },
    ],
  },
]

export function levelProgress(level: Level, done: Record<string, boolean>) {
  const finished = level.items.filter((i) => done[i.id]).length
  return { finished, total: level.items.length, pct: Math.round((finished / level.items.length) * 100) }
}

/** Every item on the path, in order, with its level. */
export const ALL_ITEMS = LEVELS.flatMap((level) => level.items.map((item) => ({ ...item, level })))

/** The item after this one on the path, if there is one. */
export function nextAfter(id: string) {
  const i = ALL_ITEMS.findIndex((x) => x.id === id)
  return i >= 0 ? ALL_ITEMS.slice(i + 1).find((x) => x.href) : undefined
}

/** Is this item something you build (a project page) rather than a lesson? */
export const isProject = (item: PathItem) => !!item.href?.startsWith('/projects/')
