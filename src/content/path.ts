import type { Progress } from '../state/progress'

export const PLATFORMS = ['Arduino', 'Raspberry Pi', 'Circuits', 'Programming'] as const
export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const
export type Platform = typeof PLATFORMS[number]
export type Difficulty = typeof DIFFICULTIES[number]

function concept(id: string, title: string, blurb: string, minutes: number, pi = false) {
  return { id, title, blurb, minutes, href: pi ? '/pi/' + id.replace(/^pi-/, '') : '/theory/' + id }
}

// Concepts are optional, interactive extensions. Every one leads back into a build.
export const CONCEPTS = [
  concept('ohms-law', 'Ohm’s law', 'Work out how much current will flow through a resistor.', 8),
  concept('breadboard', 'Reading a breadboard', 'Trace the metal connections hiding underneath the holes.', 5),
  concept('series-parallel', 'Series and parallel circuits', 'Compare how two resistors share current and voltage.', 10),
  concept('digital-pins', 'Digital pins', 'Switch a pin between HIGH and LOW to control an LED.', 6),
  concept('pullups', 'Buttons and pull-up resistors', 'Give a button pin a reliable reading even when it’s open.', 8),
  concept('pwm', 'Pulse width modulation', 'Use rapid on-off pulses to dim a light.', 7),
  concept('dividers', 'Voltage dividers', 'Turn a change in resistance into a change in voltage.', 8),
  concept('analog-read', 'Analog inputs and serial data', 'Read a voltage and print it to the serial monitor.', 8),
  concept('arduino-vs-pi', 'Arduino vs Raspberry Pi', 'Pick the right board for a project.', 6, true),
  concept('python-gpio', 'Python and GPIO', 'Explore the Pi’s 40-pin header and control it with Python.', 10, true),
  concept('pi-serial', 'Serial communication', 'Connect an Arduino sensor to a Raspberry Pi over USB.', 10, true),
  concept('transistors', 'Transistors as switches', 'Control a larger current with a small signal.', 10),
  concept('motor-power', 'Powering motors safely', 'Connect a motor supply, shared ground and flyback diode.', 7),
  concept('i2c-spi', 'I2C and SPI', 'See how a display and sensor can share signal wires.', 12),
  concept('datasheets', 'Reading a datasheet', 'Find the pinout, limits and settings for a new part.', 10),
  concept('interrupts', 'Interrupts', 'Catch a button press while the program is waiting.', 10),
  concept('wifi-boards', 'Wi-Fi boards', 'Compare the ESP32 and Pico W for a networked sensor.', 8),
  concept('binary', 'Binary and bits', 'Count with switches and see why 255 is a magic number.', 8),
  concept('logic-gates', 'Logic gates', 'Combine on and off with AND, OR, NOT and XOR.', 10),
  concept('millis', 'Doing two things at once', 'Replace delay() with millis(), debounce a button and use states.', 12),
  concept('power', 'Power and watts', 'Work out how much power a part uses, and how hot it gets.', 8),
  concept('capacitors', 'Capacitors', 'Watch a capacitor charge through a resistor, and time it.', 10),
  concept('schematics', 'Reading schematics', 'Learn the symbols and trace which points are really connected.', 10),
  concept('kirchhoff', 'Kirchhoff’s laws', 'Add up currents at a junction and voltages around a loop.', 12),
  concept('thevenin', 'Thévenin equivalents', 'Swap a whole circuit for one source and one resistor.', 12),
  concept('diodes', 'Diodes', 'Find where a diode switches on, and block a backwards battery.', 10),
  concept('zener', 'Zener diodes', 'Hold a voltage steady, and see what makes it slip.', 8),
  concept('rectifiers', 'AC and rectifiers', 'Turn alternating current into smooth DC with four diodes.', 12),
  concept('batteries', 'Batteries and lithium safety', 'Compare battery types and watch their voltage sag under load.', 12),
  concept('regulators', 'Voltage regulators', 'Compare the heat from linear and switching regulators.', 10),
  concept('multimeter', 'Using a multimeter', 'Measure voltage, resistance, continuity and current on a live circuit.', 12),
  concept('soldering', 'Soldering', 'Get the heat, time and solder right for a shiny joint.', 8),
  concept('fault-finding', 'Finding a fault', 'Halve the search each time to track down a break.', 8),
  concept('code-first-program', 'Your first program', 'Write instructions, fix your first errors and flash a light.', 12),
  concept('code-variables', 'Variables and maths', 'Give numbers a name, change them and do sums with them.', 15),
  concept('code-decisions', 'Making decisions with if', 'Compare values and choose what the program does next.', 15),
  concept('code-loops', 'Loops', 'Repeat code with while and for, and add up as you go.', 15),
  concept('code-functions', 'Writing functions', 'Name a job, hand it values and get an answer back.', 18),
  concept('code-arrays', 'Arrays', 'Keep a whole list of numbers under one name.', 15),
  concept('code-debugging', 'Finding bugs', 'Track down mistakes with prints, edge cases and patience.', 12),
  concept('python-basics', 'Python basics', 'Print, remember values and ask the user questions.', 15),
  concept('python-decisions', 'Python decisions', 'Use if, elif and else, and let indents do the work.', 12),
  concept('python-loops', 'Python loops', 'Repeat with for and while, and know when to stop.', 12),
  concept('python-functions', 'Python functions', 'Write reusable pieces with inputs, defaults and answers.', 18),
  concept('python-lists', 'Lists and dictionaries', 'Store many values, look them up and loop over them.', 18),
  concept('python-errors', 'Python errors and testing', 'Read error messages, survive bad input and check your work.', 12),
  concept('bench-safety', 'Electrical safety', 'Decide what is safe to work on and what to leave alone.', 8),
  concept('ac-signals', 'AC, frequency and phase', 'Shape a wave and see what 50 Hz and 230 V really mean.', 10),
  concept('inductors', 'Inductors', 'Watch a coil fight a change in current, and tame its voltage spike.', 10),
  concept('impedance', 'Impedance and resonance', 'See how coils and capacitors resist some frequencies more than others.', 12),
  concept('transformers', 'Transformers', 'Turn one AC voltage into another with two coils that never touch.', 10),
  concept('distance-sensors', 'Distance and motion sensors', 'Time an echo to measure distance, and spot a person by their heat.', 10),
  concept('relays', 'Relays', 'Use a tiny current to work a switch for a much bigger one.', 10),
  concept('stepper-motors', 'Stepper motors', 'Turn a motor in exact steps by switching its coils yourself.', 10),
  concept('h-bridges', 'H-bridges and motor drivers', 'Reverse a motor with four switches, without shorting the battery.', 10),
  concept('pixel-displays', 'Pixels and OLED displays', 'Light any dot on a screen and see how the picture fits in memory.', 10),
  concept('op-amps', 'Op-amps', 'Make a tiny sensor signal a hundred times bigger.', 10),
  concept('comparators', 'Comparators and hysteresis', 'Turn a wobbly voltage into one clean decision.', 10),
  concept('timer-555', 'The 555 timer', 'Blink, beep and time things with one classic chip and no code.', 10),
  concept('flip-flops', 'Flip-flops and memory', 'Store a bit, then see how counters and memory are made.', 12),
  concept('mosfets', 'MOSFETs', 'Switch amps from a pin, and pick a part that stays cool.', 10),
  concept('feedback', 'Feedback and PID control', 'Measure, compare and correct to hold a temperature steady.', 12),
  concept('pcb-design', 'Designing a circuit board', 'Go from breadboard to a board you can order.', 12),
  concept('web-requests', 'Web requests', 'Send HTTP requests to a board and read what it answers.', 10),
]

export type Concept = typeof CONCEPTS[number]
export const conceptById = (id: string) => CONCEPTS.find(c => c.id === id)

function project(id: string, title: string, blurb: string, platform: Platform, minutes: number, steps: number,
  art: string, concepts: string[], topics: string) {
  return { id, title, blurb, platform, minutes, steps, art, concepts, topics, href: `/projects/${id}` }
}

function level(name: string, difficulty: Difficulty, summary: string, projects: ReturnType<typeof project>[]) {
  return { name, summary, difficulty, projects }
}

// Keep the catalogue lightweight. Opening a project loads its simulator and lesson code.
// Levels are numbered by their place in this list.
export const LEVELS = [
  level('Foundations', 'Beginner', 'Follow the current through a circuit, then switch it with code.', [
    project('blink-led', 'Blink an LED', 'Wire your first circuit and write an Arduino program to make an LED blink.', 'Arduino', 50, 9, 'sky', ['ohms-law', 'breadboard', 'digital-pins'], 'LED polarity, resistance, C++ loops'),
    project('flashlight', 'Pocket flashlight', 'Build a battery-powered LED circuit and find the right resistance for a pocket light.', 'Circuits', 15, 5, 'lemon', ['series-parallel', 'ohms-law', 'power'], 'Battery, switch, current, series wiring, power'),
  ]),
  level('Learn to code', 'Beginner', 'Start programming from zero, in the C++ that an Arduino runs.', [
    project('launch-countdown', 'Launch countdown', 'Program a rocket’s launch computer, with a countdown, a warning light and safety checks.', 'Programming', 25, 4, 'peach', ['code-first-program', 'code-variables', 'code-decisions', 'code-loops'], 'C++, learn to code, variables, if else, for loops, beginner programming'),
    project('morse-lamp', 'Morse code lamp', 'Send SOS with an LED, using your own functions and an array.', 'Programming', 30, 5, 'lemon', ['code-functions', 'code-arrays', 'code-debugging'], 'C++, learn to code, functions, arrays, return values, debugging'),
  ]),
  level('Inputs and outputs', 'Beginner', 'Read a button, control brightness and time a sequence.', [
    project('button-led', 'Button-controlled LED', 'Light an LED when you press a button, then reverse the logic.', 'Arduino', 50, 9, 'pink', ['pullups', 'digital-pins', 'breadboard'], 'Digital input, conditional logic'),
    project('fader', 'LED fader', 'Use a loop to make an LED brighten and dim in a steady rhythm.', 'Arduino', 50, 8, 'lilac', ['pwm', 'digital-pins'], 'PWM, for loops, timing'),
    project('traffic-light', 'Traffic light', 'Program a traffic light sequence with three LEDs and timed delays.', 'Arduino', 55, 8, 'mint', ['series-parallel', 'digital-pins'], 'Series circuits, digital outputs, sequencing'),
  ]),
  level('Analysis and measurement', 'Intermediate', 'Predict what a circuit will do, then prove it with a meter.', [
    project('circuit-analysis', 'Predict the circuit', 'Work out every voltage and current in a loaded divider before you switch it on.', 'Circuits', 30, 5, 'lilac', ['schematics', 'kirchhoff', 'dividers', 'thevenin'], 'Kirchhoff, Thévenin, node voltage, circuit analysis, loading'),
    project('fault-finder', 'Fault-finding bench', 'Diagnose four broken circuits with a virtual multimeter.', 'Circuits', 30, 5, 'lemon', ['bench-safety', 'multimeter', 'soldering', 'fault-finding'], 'Multimeter, continuity, debugging, troubleshooting, repair'),
  ]),
  level('Logic, timing and displays', 'Intermediate', 'Think in bits, juggle tasks without delay() and drive more outputs than you have pins.', [
    project('logic-lab', 'Logic gate lab', 'Count in binary with switches, then build AND, OR, XOR and a circuit that adds.', 'Circuits', 20, 5, 'lilac', ['binary', 'logic-gates'], 'Binary, truth tables, logic gates, half adder'),
    project('buzzer-counter', 'Buzzer and 7-segment counter', 'Count button presses on a 7-segment display and beep with tone().', 'Arduino', 60, 8, 'peach', ['binary', 'pullups', 'digital-pins'], 'tone(), arrays, 7-segment display, piezo buzzer'),
    project('crossing', 'Pedestrian crossing', 'Add a WAIT button to the traffic light that answers instantly, using millis() instead of delay().', 'Arduino', 65, 9, 'mint', ['millis', 'pullups', 'capacitors'], 'millis(), debouncing, state machines'),
    project('shift-register', 'Eight LEDs, three pins', 'Use a 74HC595 shift register to drive eight LEDs and count in binary.', 'Arduino', 65, 8, 'sky', ['binary', 'logic-gates'], '74HC595, shiftOut(), bytes, bit maths'),
    project('metronome', 'Metronome', 'Build a beat you can hear with a 555 timer, then tune it to a musical note.', 'Circuits', 30, 5, 'lemon', ['timer-555', 'capacitors'], '555 timer, duty cycle, frequency, sound'),
    project('bit-memory', 'One-bit memory', 'Make a circuit that remembers, then grow it into a register and a counter.', 'Circuits', 25, 5, 'pink', ['flip-flops', 'logic-gates', 'binary'], 'Latch, flip-flop, register, counter, clock'),
  ]),
  level('Sensors and analog', 'Intermediate', 'Turn changes in light, heat and position into useful readings.', [
    project('dimmer', 'Potentiometer dimmer', 'Use a dial to control the brightness of an LED.', 'Arduino', 55, 8, 'peach', ['dividers', 'analog-read', 'pwm'], 'Analog input, mapping values'),
    project('night-light', 'Automatic night light', 'Make a light that switches on as the room gets dark.', 'Arduino', 60, 9, 'lemon', ['dividers', 'analog-read', 'pwm'], 'Light sensor, voltage dividers, thresholds'),
    project('thermometer', 'Digital thermometer', 'Convert a sensor voltage into degrees and trigger a warning light.', 'Arduino', 60, 8, 'pink', ['analog-read', 'datasheets'], 'TMP36, temperature, serial data'),
    project('parking-sensor', 'Parking sensor', 'Measure distance with sound and beep faster as something gets closer.', 'Arduino', 60, 8, 'sky', ['distance-sensors', 'digital-pins'], 'HC-SR04 ultrasonic sensor, pulseIn(), tone()'),
  ]),
  level('Learn Python', 'Beginner', 'Start again from zero in Python, the language of the Raspberry Pi.', [
    project('guessing-game', 'Number guessing game', 'Write a game that picks a secret number and gives you five tries to find it.', 'Programming', 25, 5, 'sky', ['python-basics', 'python-decisions', 'python-loops'], 'Python, learn to code, input, while loops, random, beginner programming'),
    project('sensor-log', 'Sensor log detective', 'Turn a messy file of readings into an average, a peak and a chart.', 'Programming', 35, 5, 'mint', ['python-functions', 'python-lists', 'python-errors'], 'Python, learn to code, lists, dictionaries, exceptions, data'),
  ]),
  level('Raspberry Pi basics', 'Intermediate', 'Control real pins with Python and respond to events.', [
    project('pi-blink', 'Python button & LED', 'Control an LED with Python and a push button on the Raspberry Pi.', 'Raspberry Pi', 60, 8, 'sky', ['python-gpio', 'arduino-vs-pi', 'pullups'], 'GPIO, Python, event handlers'),
    project('pi-reaction', 'Python reaction game', 'Write a two-round reflex game in Python with random waits, timing and a high score.', 'Raspberry Pi', 60, 8, 'lemon', ['python-gpio', 'arduino-vs-pi'], 'Python functions, lists, random, time.time()'),
    project('pi-alarm', 'Door alarm', 'Arm and disarm a buzzer alarm with a button, using a state machine in Python.', 'Raspberry Pi', 65, 8, 'pink', ['python-gpio', 'millis', 'pullups'], 'gpiozero Buzzer, states, callbacks'),
  ]),
  level('Motors and power', 'Intermediate', 'Design a supply, run from a battery and switch a motor with a transistor.', [
    project('power-supply', '5 V power supply', 'Turn low-voltage AC into a steady 5 V and keep the regulator cool.', 'Circuits', 35, 5, 'lilac', ['capacitors', 'diodes', 'zener', 'rectifiers', 'regulators'], 'Bridge rectifier, smoothing capacitor, 7805, buck converter, ripple, AC'),
    project('portable-power', 'Battery-powered sensor', 'Choose a battery and regulator that keep a wireless sensor running for months.', 'Circuits', 30, 5, 'mint', ['power', 'batteries', 'regulators'], 'Battery life, lithium, sleep current, LDO, buck converter'),
    project('servo-dial', 'Servo motor control', 'Turn a dial to control a servo motor’s position in real time.', 'Arduino', 65, 8, 'peach', ['motor-power', 'analog-read', 'dividers'], 'Servo pulses, angles, mapping values'),
    project('fan', 'Smart fan controller', 'Speed up a fan as the temperature rises.', 'Arduino', 80, 9, 'mint', ['transistors', 'diodes', 'motor-power', 'pwm', 'power'], 'Transistors, flyback diodes, motor control'),
    project('security-light', 'Security light', 'Switch a 12 V lamp with a relay when someone walks past in the dark.', 'Arduino', 65, 8, 'lemon', ['distance-sensors', 'relays', 'dividers', 'millis'], 'PIR motion sensor, relay module, millis()'),
    project('turntable', 'Photo turntable', 'Turn an object to eight exact angles with a stepper motor.', 'Arduino', 60, 8, 'lilac', ['stepper-motors', 'motor-power'], '28BYJ-48 stepper, ULN2003, Stepper library'),
    project('rover', 'Obstacle-avoiding rover', 'Program a two-wheeled robot that explores a room without hitting anything.', 'Arduino', 75, 8, 'pink', ['mosfets', 'h-bridges', 'distance-sensors', 'motor-power', 'pwm'], 'TB6612 motor driver, H-bridge, robot, functions'),
  ]),
  level('AC and magnetics', 'Intermediate', 'Work with currents that alternate, and with the magnetic fields they make.', [
    project('power-grid', 'Power a village', 'Send 100 kW down a long cable and use transformers to waste almost none of it.', 'Circuits', 30, 5, 'mint', ['ac-signals', 'transformers', 'power'], 'AC, transformers, power lines, losses'),
    project('radio-tuner', 'Radio tuner', 'Tune a coil and capacitor to a station and turn its wave back into sound.', 'Circuits', 35, 5, 'lilac', ['ac-signals', 'inductors', 'impedance', 'capacitors', 'diodes'], 'Resonance, LC circuit, AM radio, Q factor'),
  ]),
  level('Connected devices', 'Advanced', 'Capture precise timings, connect displays and serve live data.', [
    project('reaction-timer', 'Reaction timer', 'Time your reflexes and save your best score with an interrupt.', 'Arduino', 65, 8, 'lemon', ['interrupts', 'pullups'], 'Interrupts, millis, functions'),
    project('weather', 'Weather station', 'Display temperature, humidity and pressure on an LCD.', 'Arduino', 75, 9, 'lilac', ['i2c-spi', 'datasheets'], 'BME280, LCD, I2C bus'),
    project('oled-gauge', 'OLED gauge', 'Draw a live number and bar on a tiny graphic screen.', 'Arduino', 65, 8, 'sky', ['pixel-displays', 'i2c-spi', 'analog-read'], 'SSD1306 OLED, graphics, frame buffer, I2C'),
    project('wifi-lamp', 'Wi-Fi lamp', 'Turn an ESP32 into a web server and switch a lamp from any phone at home.', 'Arduino', 70, 8, 'peach', ['wifi-boards', 'web-requests', 'analog-read'], 'ESP32, Wi-Fi, web server, HTTP'),
    project('pi-dashboard', 'Home weather dashboard', 'Build a Python web server to share live readings over Wi-Fi.', 'Raspberry Pi', 80, 9, 'mint', ['wifi-boards', 'i2c-spi', 'pi-serial'], 'Python, Flask, sensor data'),
  ]),
  level('Signals and computer vision', 'Advanced', 'Separate signal from noise in a circuit and in a camera frame.', [
    project('sound-switch', 'Clap switch', 'Amplify a microphone and get one clean pulse from every clap.', 'Circuits', 35, 5, 'peach', ['op-amps', 'comparators', 'dividers', 'capacitors'], 'Op-amp, comparator, hysteresis, envelope, microphone'),
    project('active-filter', 'Active low-pass filter', 'Design an op-amp circuit to remove noise from a sensor signal.', 'Circuits', 45, 5, 'sky', ['capacitors', 'dividers', 'datasheets', 'analog-read'], 'RC filter, capacitor, op-amp, oscilloscope'),
    project('vision-tracker', 'Object tracking', 'Use computer vision to track a moving ball with a Pi camera.', 'Raspberry Pi', 60, 5, 'lilac', ['python-gpio', 'arduino-vs-pi'], 'Computer vision, OpenCV, Python, HSV, image processing, camera'),
  ]),
  level('Control and circuit boards', 'Advanced', 'Make a machine correct itself, then turn a circuit into a real board.', [
    project('steady-arm', 'Steady robot arm', 'Tune P, I and D until an arm holds its position, even with a weight on it.', 'Circuits', 35, 5, 'sky', ['feedback', 'motor-power'], 'PID, control loop, overshoot, robot arm'),
    project('circuit-board', 'Design a circuit board', 'Route a two-layer board for a motor switch and pass the design rule check.', 'Circuits', 40, 5, 'mint', ['schematics', 'pcb-design'], 'PCB, KiCad, tracks, vias, ground plane, Gerber'),
  ]),
].map((l, i) => ({ ...l, n: i + 1, projects: l.projects.map(p => ({ ...p, level: i + 1, difficulty: l.difficulty })) }))

export type Level = typeof LEVELS[number]
export type CourseProject = Level['projects'][number]
export const COURSE = LEVELS.flatMap(l => l.projects)
export const projectById = (id: string) => COURSE.find(p => p.id === id)
export const relatedConcepts = (p: CourseProject) => p.concepts.map(id => CONCEPTS.find(c => c.id === id)!)
export const projectsFor = (conceptId: string) => COURSE.filter(p => p.concepts.includes(conceptId))

export function levelProgress(level: Level, done: Progress['done']) {
  const finished = level.projects.filter(p => done[p.id]).length
  return { finished, total: level.projects.length, pct: Math.round(finished * 100 / level.projects.length) }
}

export function projectProgress(project: CourseProject, progress: Progress) {
  const { id, steps } = project
  const done = !!progress.done[id]
  const step = Math.max(0, Math.min(progress.projectStep[id] ?? 0, steps - 1))
  const passed = progress.passed[id]
  // Earlier versions stored only the current step.
  const count = done ? steps : passed ? Object.values(passed).filter(Boolean).length : step
  const started = !done && (id in progress.projectStep || count > 0 || id in progress.sketches)
  return { started, done, step, count }
}

export function recommendation(progress: Progress) {
  const open = COURSE.filter(p => !progress.done[p.id])
  return open.find(p => p.id === progress.lastProject) ?? open.find(p => projectProgress(p, progress).started) ?? open[0]
}

export function pathProgress(progress: Progress) {
  const finished = COURSE.filter(p => progress.done[p.id]).length
  const concepts = CONCEPTS.filter(c => progress.done[c.id]).length
  const steps = COURSE.reduce((sum, p) => sum + projectProgress(p, progress).count, 0)
  const totalSteps = COURSE.reduce((sum, p) => sum + p.steps, 0)
  const complete = finished === COURSE.length
  const pct = complete ? 100 : Math.min(99, Math.round(100 * steps / totalSteps))
  const current = LEVELS.find(l => l.projects.some(p => !progress.done[p.id])) ?? LEVELS[LEVELS.length - 1]
  return { finished, concepts, pct, current, steps, totalSteps, complete }
}
