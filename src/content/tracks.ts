import { COURSES, conceptById, projectById, projectProgress, type Concept, type CourseProject, type Difficulty } from './path'
import type { Progress } from '../state/progress'

/** A lesson or a project, in the order a path teaches it. */
export type TrackItem = { kind: 'lesson'; id: string; item: Concept } | { kind: 'project'; id: string; item: CourseProject }

export interface Unit {
  title: string
  summary: string
  items: TrackItem[]
}

export interface Course {
  id: string
  title: string
  summary: string
  needs: string[]
  units: Unit[]
}

/** A route to a goal: shared courses first, then the one that makes it special. */
export interface Track {
  id: string
  title: string
  /** One line for the path card. */
  tagline: string
  summary: string
  /** The project illustration on its page. */
  image: string
  difficulty: `${Difficulty} to ${Difficulty}` | Difficulty
  outcomes: string[]
  /** What you need only if you want to build for real. */
  kit: string
  courses: Course[]
}

function toItem(id: string): TrackItem {
  const project = projectById(id)
  if (project) return { kind: 'project', id, item: project }
  const lesson = conceptById(id)
  if (lesson) return { kind: 'lesson', id, item: lesson }
  throw new Error(`Unknown lesson or project: ${id}`)
}

export const ALL_COURSES: Course[] = COURSES.map(c => ({ ...c, units: c.units.map(({ title, summary, ids }) => ({ title, summary, items: ids.map(toItem) })) }))

/** A course with everything it needs in front of it, in teaching order. */
function route(id: string): Course[] {
  const wanted = new Set<string>()
  const add = (x: string) => {
    wanted.add(x)
    COURSES.find(c => c.id === x)!.needs.forEach(add)
  }
  add(id)
  return ALL_COURSES.filter(c => wanted.has(c.id))
}

export const TRACKS: Track[] = [
  {
    id: 'foundations', title: 'Foundations', image: 'blink-led', difficulty: 'Beginner',
    tagline: 'New to this? Start here. Every other path begins with it.',
    summary: 'Light your first LED, learn to program from zero and read your first sensors. Every other path starts with this course, so you can choose a direction later and lose nothing.',
    outcomes: ['Build a circuit on a breadboard', 'Work out voltage, current and resistance', 'Write and fix your own Arduino programs', 'Read buttons, light, heat and distance', 'Do several things at once in code'],
    kit: 'An Arduino starter kit covers all of it.',
    courses: route('foundations'),
  },
  {
    id: 'electronics-technician', title: 'Electronics technician', image: 'fault-finder', difficulty: 'Beginner to Intermediate',
    tagline: 'Build, measure and repair circuits with confidence.',
    summary: 'Learn how circuits work by building them, then learn to measure, solder and track down faults like someone who fixes things for a living.',
    outcomes: ['Read a schematic and build it on a breadboard', 'Measure voltage, resistance and current safely', 'Find a fault step by step instead of guessing', 'Switch motors and lamps with transistors and relays', 'Choose a battery and regulator for a build', 'Lay out your own circuit board'],
    kit: 'An Arduino starter kit, a 555 timer, a relay module and a basic multimeter. A soldering iron is optional.',
    courses: route('build-and-repair'),
  },
  {
    id: 'electrical-engineer', title: 'Electrical engineer', image: 'power-supply', difficulty: 'Beginner to Advanced',
    tagline: 'Analyse circuits, design power supplies and run on sunlight.',
    summary: 'Go deeper into the theory. Predict what a circuit will do before you power it, design a supply, send power across a country and keep electrical noise out of your boards.',
    outcomes: ['Solve a circuit with Kirchhoff’s laws', 'Reduce a circuit to its Thévenin equivalent', 'Design a regulated 5 V supply from AC', 'Explain transformers, resonance and impedance', 'Size a solar panel and battery', 'Find and block electrical noise'],
    kit: 'An Arduino starter kit, assorted capacitors, coils and diodes, an op-amp and a multimeter.',
    courses: route('electrical'),
  },
  {
    id: 'signals-engineer', title: 'Signals and radio engineer', image: 'radio-link', difficulty: 'Beginner to Advanced',
    tagline: 'Turn sound, heartbeats and data into waves, and back again.',
    summary: 'Follow a signal from a coil and an amplifier into code, clean it up with digital filters, and send it kilometres through the air.',
    outcomes: ['Amplify and filter a weak signal', 'Sample a wave without fooling yourself', 'Write a digital filter', 'Drive a speaker cleanly', 'Plan a radio link and choose its antennas'],
    kit: 'An Arduino starter kit, an op-amp, a pulse sensor, a small amplifier board with a speaker, and a pair of radio modules.',
    courses: route('signals'),
  },
  {
    id: 'embedded-engineer', title: 'Embedded systems engineer', image: 'field-logger', difficulty: 'Beginner to Advanced',
    tagline: 'Write the code that runs inside devices, down to the chip.',
    summary: 'Go from a blinking LED to firmware that runs for years untouched, with the hardware knowledge to back it up. Then design logic of your own and listen in on a car.',
    outcomes: ['Drive screens and sensors on a shared bus', 'Handle precise timing with interrupts', 'Write firmware that recovers from crashes', 'Sleep to run for years on a battery', 'Share a processor with a real-time operating system', 'Design logic for a programmable chip'],
    kit: 'An Arduino starter kit, an ESP32, a BME280 sensor, an I2C LCD, an OLED screen and a multimeter. An FPGA board and two CAN modules are optional.',
    courses: route('embedded'),
  },
  {
    id: 'robotics-engineer', title: 'Robotics engineer', image: 'rover', difficulty: 'Beginner to Advanced',
    tagline: 'Sense the world, decide what to do and move.',
    summary: 'Build up the pieces of a robot one at a time: sensors, motors and power, then the feedback that lets it drive straight, hover and find its way.',
    outcomes: ['Drive servos, steppers and motors both ways', 'Program a rover that avoids obstacles', 'Tune a PID controller', 'Measure distance travelled with encoders', 'Hold a drone level', 'Navigate by GPS'],
    kit: 'An Arduino starter kit with a servo and stepper, a two-wheeled robot kit with encoders, a motion sensor and a GPS module.',
    courses: route('robotics'),
  },
  {
    id: 'iot-developer', title: 'IoT and network engineer', image: 'smart-home', difficulty: 'Beginner to Advanced',
    tagline: 'Connect devices across a room, a home or a farm.',
    summary: 'Put sensors online with an ESP32 and a Raspberry Pi. Learn how networks really work, make devices talk to each other, keep strangers out and reach places Wi-Fi can’t.',
    outcomes: ['Serve live data from an ESP32 and a Raspberry Pi', 'Run a Pi from the command line', 'Find out why a device can’t be reached', 'Connect devices with MQTT', 'Secure a device before it goes online', 'Choose between Wi-Fi, Bluetooth and LoRa'],
    kit: 'An Arduino starter kit, an ESP32, a Raspberry Pi, a BME280 sensor and an OLED screen. A pair of LoRa boards is optional.',
    courses: route('networking'),
  },
  {
    id: 'edge-ai-engineer', title: 'Edge AI engineer', image: 'sorting-camera', difficulty: 'Beginner to Advanced',
    tagline: 'Teach small boards to see, hear and recognise.',
    summary: 'Learn how a machine learns from examples, then shrink what it learned until it runs on a chip the size of a stamp, with no internet connection.',
    outcomes: ['Collect examples and train a classifier', 'Tell a good model from one that memorised', 'Explain what a neural network does', 'Shrink a model to fit a microcontroller', 'Track and recognise objects with a camera', 'Decide what to run on the device and what in the cloud'],
    kit: 'An Arduino starter kit, a Raspberry Pi with a camera, and an ESP32 with a microphone, a camera or a motion sensor.',
    courses: route('edge-ai'),
  },
]

/** Everything, for learners who don’t want to choose. It’s offered under the paths, not as one of them. */
export const FULL_COURSE: Track = {
  id: 'full-course', title: 'The full course', image: 'scope', difficulty: 'Beginner to Advanced',
  tagline: 'Every lesson and project, in order.',
  summary: 'Not aiming for one job? Work through everything, from a blinking light to a camera that recognises what it sees. Nothing is taught twice.',
  outcomes: ['Everything in all the other paths', 'Build with both Arduino and Raspberry Pi', 'Work with analog, digital, power, radio and AI'],
  kit: 'An Arduino starter kit to begin. Each course lists what else it uses.',
  courses: ALL_COURSES,
}

/** Paths that were renamed, so old links and saved progress still work. */
const RENAMED: Record<string, string> = { 'learn-to-code': 'foundations' }
export const trackById = (id = '') => [...TRACKS, FULL_COURSE].find(t => t.id === (RENAMED[id] ?? id))
export const courseItems = (course: Course) => course.units.flatMap(u => u.items)
export const trackItems = (track: Track) => track.courses.flatMap(courseItems)
/** The paths that go through a course. */
export const tracksThrough = (course: Course) => TRACKS.filter(t => t.courses.includes(course))

function stats(items: TrackItem[]) {
  const lessons = items.filter(x => x.kind === 'lesson').length
  return { lessons, projects: items.length - lessons, hours: Math.round(items.reduce((sum, x) => sum + x.item.minutes, 0) / 60) }
}
export const trackStats = (track: Track) => stats(trackItems(track))
export const courseStats = (course: Course) => stats(courseItems(course))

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

/** Where an item is taught, if it belongs to this path. */
export function placeOf(track: Track | undefined, id: string) {
  for (const course of track?.courses ?? []) {
    const unit = course.units.find(u => u.items.some(x => x.id === id))
    if (unit) return { course, unit }
  }
}

export const activeTrack = (p: Progress) => trackById(p.track)
export const trackHref = (track?: Track) => track ? `/paths/${track.id}` : '/paths'

/** What follows a lesson or project: on the active path if it belongs there, otherwise in the full course. */
export function nextAfter(p: Progress, after: string) {
  const active = activeTrack(p)
  const track = active && placeOf(active, after) ? active : FULL_COURSE
  return { track, next: nextInTrack(track, p, after) }
}
