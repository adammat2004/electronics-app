import { LEVELS, conceptById, projectById, projectProgress, type Concept, type CourseProject, type Difficulty } from './path'
import type { Progress } from '../state/progress'

/** A lesson or a project, in the order a path teaches it. */
export type TrackItem = { kind: 'lesson'; id: string; item: Concept } | { kind: 'project'; id: string; item: CourseProject }

export interface Unit {
  title: string
  summary: string
  items: TrackItem[]
}

export type TrackIcon = 'wrench' | 'zap' | 'cpu' | 'bot' | 'wifi' | 'layers' | 'code'

export interface Track {
  id: string
  title: string
  /** One line for the path card. */
  tagline: string
  summary: string
  icon: TrackIcon
  /** Cover tint and the project illustration on it. */
  art: string
  image: string
  difficulty: `${Difficulty} to ${Difficulty}` | Difficulty
  outcomes: string[]
  /** What you need only if you want to build for real. */
  kit: string
  units: Unit[]
}

function toItem(id: string): TrackItem {
  const project = projectById(id)
  if (project) return { kind: 'project', id, item: project }
  const lesson = conceptById(id)
  if (lesson) return { kind: 'lesson', id, item: lesson }
  throw new Error(`Unknown lesson or project: ${id}`)
}

const unit = (title: string, summary: string, ids: string): Unit => ({ title, summary, items: ids.trim().split(/\s+/).map(toItem) })

/** Every level in order, with each lesson placed just before the first project that uses it. */
function everything(): Unit[] {
  const seen = new Set<string>()
  return LEVELS.map(level => ({
    title: level.name,
    summary: level.summary,
    items: level.projects.flatMap(project => {
      const lessons = project.concepts.filter(id => !seen.has(id))
      lessons.forEach(id => seen.add(id))
      return [...lessons, project.id].map(toItem)
    }),
  }))
}

export const TRACKS: Track[] = [
  {
    id: 'learn-to-code', title: 'Learn to code', icon: 'code', art: 'sky', image: 'guessing-game',
    difficulty: 'Beginner',
    tagline: 'Never programmed before? Start here, with no wiring and nothing to install.',
    summary: 'Learn to program from zero. Write real code in your browser from the first minute, first in Arduino C++ and then in Python, and finish by controlling hardware with it.',
    outcomes: ['Write and fix your own programs in two languages', 'Use variables, decisions, loops and functions', 'Work with lists and dictionaries of data', 'Read an error message and find a bug', 'Control an LED and a button from code'],
    kit: 'For the last two units, an Arduino Uno and a Raspberry Pi, a breadboard, an LED, a button and resistors.',
    units: [
      unit('Think like a computer', 'Instructions, variables, decisions and loops in C++.', 'code-first-program code-variables code-decisions code-loops launch-countdown'),
      unit('Build bigger programs', 'Split a program into functions, store lists and hunt down bugs.', 'code-functions code-arrays code-debugging morse-lamp'),
      unit('Python from scratch', 'The same ideas in a language that’s quicker to write.', 'python-basics python-decisions python-loops guessing-game'),
      unit('Work with data', 'Handle lists, labels and things that go wrong.', 'python-functions python-lists python-errors sensor-log'),
      unit('Code an Arduino', 'Put your C++ to work on a circuit you wire yourself.', 'ohms-law breadboard digital-pins blink-led pullups button-led'),
      unit('Code a Raspberry Pi', 'Use your Python to control real pins.', 'arduino-vs-pi python-gpio pi-blink pi-reaction'),
    ],
  },
  {
    id: 'electronics-technician', title: 'Electronics technician', icon: 'wrench', art: 'lemon', image: 'fault-finder',
    difficulty: 'Beginner to Intermediate',
    tagline: 'Build, measure and repair circuits with confidence.',
    summary: 'Learn how circuits work by building them, then learn to measure, solder and track down faults like someone who fixes things for a living.',
    outcomes: ['Read a schematic and build it on a breadboard', 'Measure voltage, resistance and current safely', 'Find a fault step by step instead of guessing', 'Choose a battery and regulator for a build'],
    kit: 'Breadboard, LEDs, resistors, jumper wires, a basic multimeter and an Arduino Uno. A soldering iron is optional.',
    units: [
      unit('Your first circuits', 'Follow current around a loop and light an LED.', 'ohms-law breadboard digital-pins blink-led series-parallel power flashlight'),
      unit('Read and measure', 'Turn a drawing into a circuit and put a meter on it.', 'schematics bench-safety multimeter soldering fault-finding fault-finder'),
      unit('Inputs and sensors', 'Read a button, a voltage and a temperature.', 'pullups button-led dividers analog-read datasheets thermometer'),
      unit('Power a build', 'Choose the battery and regulator that keep it running.', 'batteries regulators portable-power'),
    ],
  },
  {
    id: 'electrical-engineer', title: 'Electrical engineer', icon: 'zap', art: 'lilac', image: 'power-supply',
    difficulty: 'Beginner to Advanced',
    tagline: 'Analyse circuits, design power supplies and filter signals.',
    summary: 'Go deeper into the theory. Predict what a circuit will do before you power it, then design a supply, switch heavy loads and clean up a noisy signal.',
    outcomes: ['Solve a circuit with Kirchhoff’s laws', 'Reduce a circuit to its Thévenin equivalent', 'Design a regulated 5 V supply from AC', 'Switch motors with transistors and filter a noisy signal'],
    kit: 'Breadboard, assorted resistors, capacitors and diodes, a multimeter and an Arduino Uno.',
    units: [
      unit('Foundations', 'Voltage, current, resistance and power.', 'ohms-law series-parallel power flashlight'),
      unit('Circuit analysis', 'Work out any DC circuit on paper, then check it.', 'schematics kirchhoff dividers thevenin circuit-analysis'),
      unit('Test and measurement', 'Measure without damaging the circuit, the meter or yourself.', 'bench-safety multimeter soldering fault-finding fault-finder'),
      unit('Diodes and power supplies', 'Turn AC into a steady 5 V.', 'capacitors diodes zener rectifiers regulators power-supply'),
      unit('Batteries and motors', 'Power something portable and switch a heavy load.', 'batteries portable-power pwm transistors motor-power fan'),
      unit('Signals', 'Separate a sensor’s signal from its noise.', 'datasheets analog-read active-filter'),
    ],
  },
  {
    id: 'embedded-engineer', title: 'Embedded systems engineer', icon: 'cpu', art: 'sky', image: 'blink-led',
    difficulty: 'Beginner to Advanced',
    tagline: 'Write the code that runs inside devices.',
    summary: 'Program an Arduino from a first blinking LED to interrupts, shift registers and sensors on a shared bus, with the hardware knowledge to back it up.',
    outcomes: ['Write Arduino programs from scratch that do several things at once', 'Work in bits and drive more outputs than you have pins', 'Read analog and I2C sensors from their datasheets', 'Handle precise timing with interrupts'],
    kit: 'An Arduino starter kit covers most of it. The weather station needs a BME280 sensor and an I2C LCD.',
    units: [
      unit('Learn to code', 'Variables, decisions, loops and functions in C++. Skip it if you already program.', 'code-first-program code-variables code-decisions code-loops launch-countdown code-functions code-arrays code-debugging morse-lamp'),
      unit('First programs', 'Control a light, then read a button.', 'ohms-law breadboard digital-pins blink-led pullups button-led'),
      unit('Timing', 'Fade, sequence and juggle tasks without delay().', 'pwm fader series-parallel traffic-light capacitors millis crossing'),
      unit('Bits and logic', 'Think in binary and use it to drive displays.', 'binary logic-gates logic-lab buzzer-counter shift-register'),
      unit('Sensors', 'Turn a voltage into a number your code can use.', 'dividers analog-read dimmer datasheets thermometer'),
      unit('Buses and interrupts', 'Share wires between chips and react in microseconds.', 'i2c-spi weather interrupts reaction-timer'),
      unit('Reliable hardware', 'Prove a fault is in the wiring, not your code, and run from a battery.', 'schematics bench-safety multimeter soldering fault-finding fault-finder power batteries regulators portable-power'),
    ],
  },
  {
    id: 'robotics-engineer', title: 'Robotics engineer', icon: 'bot', art: 'peach', image: 'servo-dial',
    difficulty: 'Beginner to Advanced',
    tagline: 'Sense the world, decide what to do and move.',
    summary: 'Build up the pieces of a robot one at a time: sensors, motors, power, decisions, and a camera that tracks a moving target.',
    outcomes: ['Read light, position and temperature sensors', 'Drive servos and motors without harming the board', 'Size a battery and regulator for a moving build', 'Track an object with a camera and Python'],
    kit: 'An Arduino starter kit with a servo and small motor, then a Raspberry Pi with a camera.',
    units: [
      unit('Learn to code', 'Variables, decisions, loops and functions in C++. Skip it if you already program.', 'code-first-program code-variables code-decisions code-loops launch-countdown code-functions code-arrays code-debugging morse-lamp'),
      unit('Control basics', 'Switch an output and read an input.', 'ohms-law breadboard digital-pins blink-led pullups button-led'),
      unit('Sense', 'Measure position and light.', 'dividers analog-read pwm dimmer night-light'),
      unit('Move', 'Drive a servo and a motor safely.', 'power diodes transistors motor-power servo-dial fan'),
      unit('Decide', 'React on time while everything else keeps running.', 'capacitors millis crossing interrupts reaction-timer'),
      unit('Go mobile', 'Cut the USB cable.', 'batteries regulators portable-power'),
      unit('Learn Python', 'The language of the Raspberry Pi, from zero.', 'python-basics python-decisions python-loops guessing-game python-functions python-lists python-errors sensor-log'),
      unit('See', 'Add a Raspberry Pi and a camera.', 'arduino-vs-pi python-gpio pi-blink vision-tracker'),
    ],
  },
  {
    id: 'iot-developer', title: 'IoT developer', icon: 'wifi', art: 'mint', image: 'pi-dashboard',
    difficulty: 'Beginner to Advanced',
    tagline: 'Put sensors online with Python and a Raspberry Pi.',
    summary: 'Start with one LED, move to Python on a Raspberry Pi, then collect sensor readings and serve them on your own live dashboard.',
    outcomes: ['Control hardware from Python', 'Collect readings from I2C and serial sensors', 'Serve live data from a small web server', 'Make a wireless sensor last for months on a battery'],
    kit: 'An Arduino Uno and a Raspberry Pi, a BME280 sensor, a button, a buzzer and LEDs.',
    units: [
      unit('Circuit basics', 'Light an LED and read a button.', 'ohms-law breadboard digital-pins blink-led pullups button-led'),
      unit('Learn Python', 'The language of the Raspberry Pi, from zero.', 'python-basics python-decisions python-loops guessing-game python-functions python-lists python-errors sensor-log'),
      unit('Python on the Pi', 'Swap C++ for Python and respond to events.', 'arduino-vs-pi python-gpio pi-blink pi-reaction capacitors millis pi-alarm'),
      unit('Collect data', 'Read sensors over analog pins and a shared bus.', 'dividers analog-read datasheets thermometer i2c-spi weather'),
      unit('Go online', 'Send readings to a page anyone at home can open.', 'pi-serial wifi-boards pi-dashboard'),
      unit('Leave it running', 'Power a sensor for months, far from a socket.', 'power batteries regulators portable-power'),
    ],
  },
  {
    id: 'full-course', title: 'The full course', icon: 'layers', art: 'pink', image: 'scope',
    difficulty: 'Beginner to Advanced',
    tagline: 'Every lesson and project, in order.',
    summary: 'Not aiming for one job? Work through everything from a blinking light to computer vision, with each lesson placed right before the project that needs it.',
    outcomes: ['Everything in all the other paths', 'Build with both Arduino and Raspberry Pi', 'Work with analog, digital, power and signals'],
    kit: 'An Arduino starter kit to begin. Add a Raspberry Pi when you reach its unit.',
    units: everything(),
  },
]

export const trackById = (id?: string) => TRACKS.find(t => t.id === id)
export const trackItems = (track: Track) => track.units.flatMap(u => u.items)

export function trackStats(track: Track) {
  const items = trackItems(track)
  const lessons = items.filter(x => x.kind === 'lesson').length
  return { lessons, projects: items.length - lessons, hours: Math.round(items.reduce((sum, x) => sum + x.item.minutes, 0) / 60) }
}

/** The share of an item that is finished, from 0 to 1. Part-done projects count by step. */
function portion(x: TrackItem, p: Progress) {
  if (p.done[x.id]) return 1
  return x.kind === 'project' ? projectProgress(x.item, p).count / x.item.steps : 0
}

export function itemsProgress(items: TrackItem[], p: Progress) {
  const done = items.filter(x => p.done[x.id]).length
  const share = items.reduce((sum, x) => sum + portion(x, p), 0) / items.length
  const complete = done === items.length
  return { done, total: items.length, complete, pct: complete ? 100 : Math.min(99, Math.round(share * 100)) }
}

/** The project in hand if it belongs to this path, otherwise the first unfinished item. */
export function nextInTrack(track: Track, p: Progress, after?: string): TrackItem | undefined {
  const items = trackItems(track)
  const open = (x: TrackItem) => !p.done[x.id]
  if (after) {
    const i = items.findIndex(x => x.id === after)
    return [...items.slice(i + 1), ...items.slice(0, Math.max(0, i))].find(open)
  }
  return items.find(x => x.id === p.lastProject && open(x)) ?? items.find(open)
}

export function unitOf(track: Track | undefined, id: string) {
  const index = track?.units.findIndex(u => u.items.some(x => x.id === id)) ?? -1
  return index < 0 ? undefined : { n: index + 1, unit: track!.units[index] }
}

export const activeTrack = (p: Progress) => trackById(p.track)
export const trackHref = (track?: Track) => track ? `/paths/${track.id}` : '/paths'
