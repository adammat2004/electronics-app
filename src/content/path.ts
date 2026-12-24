import type { Progress } from '../state/progress'

export const PLATFORMS = ['Arduino', 'Raspberry Pi', 'Circuits', 'Programming'] as const
export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const
export type Platform = typeof PLATFORMS[number]
export type Difficulty = typeof DIFFICULTIES[number]

function concept(id: string, title: string, blurb: string, minutes: number, pi = false) {
  return { id, title, blurb, minutes, href: pi ? '/pi/' + id.replace(/^pi-/, '') : '/theory/' + id }
}

// Lessons in any order: COURSES decides where each one is taught.
const LESSONS = [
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
  concept('python-basics', 'From C++ to Python', 'Print, store values and ask the user questions in a second language.', 15),
  concept('python-loops', 'Decisions and loops in Python', 'Write the if, for and while you already know the Python way.', 18),
  concept('python-functions', 'Functions in Python', 'Use def, defaults and return, and keep each job separate.', 18),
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
concept('command-line', 'The Linux command line', 'Find your way round a Raspberry Pi by typing.', 12),
  concept('remote-access', 'Remote access with SSH', 'Work on a Pi in another room, and lock the door behind you.', 10),
  concept('linux-services', 'Programs that start themselves', 'Hand a script to Linux so it survives crashes and power cuts.', 10),
  concept('data-storage', 'Storing data', 'Choose between a file and a database, and ask it questions.', 12),
  concept('ip-addresses', 'IP addresses and subnets', 'Work out who can talk to whom on a network.', 12),
  concept('tcp-udp', 'TCP, UDP and ports', 'Lose some packets and see how each protocol copes.', 10),
  concept('mqtt', 'MQTT messaging', 'Send one message to every device that wants it.', 12),
  concept('device-security', 'Keeping devices secure', 'Close the holes that let strangers into smart devices.', 10),
  concept('bluetooth-le', 'Bluetooth Low Energy', 'Advertise, connect and read a value on almost no power.', 10),
  concept('lora', 'LoRa long-range radio', 'Trade speed for distance and reach a sensor miles away.', 10),
  concept('machine-learning', 'Teaching a machine by example', 'Classify points by what’s near them, with no rules written.', 12),
  concept('training-data', 'Training data and testing', 'Catch a model that memorised instead of learning.', 12),
  concept('neural-networks', 'Neural networks', 'Set the weights of a neuron, then see why you need layers.', 12),
  concept('tiny-models', 'Fitting a model on a chip', 'Shrink a model until it runs in a microcontroller’s memory.', 10),
  concept('edge-or-cloud', 'On the device or in the cloud?', 'Weigh delay, data, privacy and battery for each job.', 10),
  concept('image-recognition', 'How a computer sees shapes', 'Slide a small filter over a picture and find its edges.', 12),
  concept('uart', 'Inside a serial signal', 'Read a byte off the wire, bit by bit.', 10),
  concept('saved-settings', 'Remembering after power-off', 'Save settings to memory without wearing it out.', 10),
  concept('watchdogs', 'Watchdogs', 'Let a frozen program restart itself.', 8),
  concept('low-power', 'Sleeping to save power', 'Cut a board’s average current by a factor of a thousand.', 10),
  concept('rtos', 'Real-time operating systems', 'Give each job a priority so the urgent one is never late.', 12),
  concept('fpgas', 'Programmable chips', 'Build any logic you like from small lookup tables.', 12),
  concept('can-bus', 'CAN bus', 'See how a car’s computers share two wires without a boss.', 12),
  concept('sampling', 'Sampling and aliasing', 'Measure a wave often enough, or see one that isn’t there.', 10),
  concept('digital-filters', 'Digital filters', 'Smooth a noisy reading with a few lines of code.', 12),
  concept('audio-amps', 'Audio amplifiers and speakers', 'Turn a small signal into sound without clipping it.', 10),
  concept('modulation', 'Modulation', 'Put data on a radio wave in three different ways.', 10),
  concept('antennas', 'Antennas and range', 'Cut an antenna to length and work out how far it reaches.', 10),
  concept('wheel-encoders', 'Wheel encoders', 'Count pulses to know how far, how fast and which way.', 10),
  concept('motion-sensors', 'Tilt and motion sensors', 'Blend two imperfect sensors into one good angle.', 12),
  concept('brushless-motors', 'Brushless motors', 'Spin a magnet by switching three coils in turn.', 10),
  concept('gps', 'GPS', 'Find your position from the travel time of radio signals.', 12),
  concept('solar-power', 'Solar power', 'Find the point where a panel gives the most.', 12),
  concept('electrical-noise', 'Electrical noise', 'Track interference down its path and block it.', 12),
]

function project(id: string, difficulty: Difficulty, title: string, blurb: string, platform: Platform, minutes: number, steps: number,
  art: string, concepts: string[], topics: string) {
  return { id, difficulty, title, blurb, platform, minutes, steps, art, concepts, topics, href: `/projects/${id}` }
}

// Keep the catalogue lightweight. Opening a project loads its simulator and lesson code.
const PROJECTS = [
  project('blink-led', 'Beginner', 'Blink an LED', 'Wire your first circuit and write an Arduino program to make an LED blink.', 'Arduino', 50, 9, 'sky', ['ohms-law', 'breadboard', 'digital-pins'], 'LED polarity, resistance, C++ loops'),
  project('flashlight', 'Beginner', 'Pocket flashlight', 'Build a battery-powered LED circuit and find the right resistance for a pocket light.', 'Circuits', 15, 5, 'lemon', ['series-parallel', 'ohms-law', 'power'], 'Battery, switch, current, series wiring, power'),
  project('launch-countdown', 'Beginner', 'Launch countdown', 'Program a rocket’s launch computer, with a countdown, a warning light and safety checks.', 'Programming', 25, 4, 'peach', ['code-first-program', 'code-variables', 'code-decisions', 'code-loops'], 'C++, learn to code, variables, if else, for loops, beginner programming'),
  project('morse-lamp', 'Beginner', 'Morse code lamp', 'Send SOS with an LED, using your own functions and an array.', 'Programming', 30, 5, 'lemon', ['code-functions', 'code-arrays', 'code-debugging'], 'C++, learn to code, functions, arrays, return values, debugging'),
  project('button-led', 'Beginner', 'Button-controlled LED', 'Light an LED when you press a button, then reverse the logic.', 'Arduino', 50, 9, 'pink', ['pullups', 'digital-pins', 'breadboard'], 'Digital input, conditional logic'),
  project('fader', 'Beginner', 'LED fader', 'Use a loop to make an LED brighten and dim in a steady rhythm.', 'Arduino', 50, 8, 'lilac', ['pwm', 'digital-pins'], 'PWM, for loops, timing'),
  project('traffic-light', 'Beginner', 'Traffic light', 'Program a traffic light sequence with three LEDs and timed delays.', 'Arduino', 55, 8, 'mint', ['series-parallel', 'digital-pins'], 'Series circuits, digital outputs, sequencing'),
  project('circuit-analysis', 'Intermediate', 'Predict the circuit', 'Work out every voltage and current in a loaded divider before you switch it on.', 'Circuits', 30, 5, 'lilac', ['schematics', 'kirchhoff', 'dividers', 'thevenin'], 'Kirchhoff, Thévenin, node voltage, circuit analysis, loading'),
  project('fault-finder', 'Intermediate', 'Fault-finding bench', 'Diagnose four broken circuits with a virtual multimeter.', 'Circuits', 30, 5, 'lemon', ['bench-safety', 'multimeter', 'soldering', 'fault-finding'], 'Multimeter, continuity, debugging, troubleshooting, repair'),
  project('logic-lab', 'Intermediate', 'Logic gate lab', 'Count in binary with switches, then build AND, OR, XOR and a circuit that adds.', 'Circuits', 20, 5, 'lilac', ['binary', 'logic-gates'], 'Binary, truth tables, logic gates, half adder'),
  project('buzzer-counter', 'Intermediate', 'Buzzer and 7-segment counter', 'Count button presses on a 7-segment display and beep with tone().', 'Arduino', 60, 8, 'peach', ['binary', 'pullups', 'digital-pins'], 'tone(), arrays, 7-segment display, piezo buzzer'),
  project('crossing', 'Intermediate', 'Pedestrian crossing', 'Add a WAIT button to the traffic light that answers instantly, using millis() instead of delay().', 'Arduino', 65, 9, 'mint', ['millis', 'pullups', 'capacitors'], 'millis(), debouncing, state machines'),
  project('shift-register', 'Intermediate', 'Eight LEDs, three pins', 'Use a 74HC595 shift register to drive eight LEDs and count in binary.', 'Arduino', 65, 8, 'sky', ['binary', 'logic-gates'], '74HC595, shiftOut(), bytes, bit maths'),
  project('metronome', 'Intermediate', 'Metronome', 'Build a beat you can hear with a 555 timer, then tune it to a musical note.', 'Circuits', 30, 5, 'lemon', ['timer-555', 'capacitors'], '555 timer, duty cycle, frequency, sound'),
  project('bit-memory', 'Intermediate', 'One-bit memory', 'Make a circuit that remembers, then grow it into a register and a counter.', 'Circuits', 25, 5, 'pink', ['flip-flops', 'logic-gates', 'binary'], 'Latch, flip-flop, register, counter, clock'),
  project('dimmer', 'Intermediate', 'Potentiometer dimmer', 'Use a dial to control the brightness of an LED.', 'Arduino', 55, 8, 'peach', ['dividers', 'analog-read', 'pwm'], 'Analog input, mapping values'),
  project('night-light', 'Intermediate', 'Automatic night light', 'Make a light that switches on as the room gets dark.', 'Arduino', 60, 9, 'lemon', ['dividers', 'analog-read', 'pwm'], 'Light sensor, voltage dividers, thresholds'),
  project('thermometer', 'Intermediate', 'Digital thermometer', 'Convert a sensor voltage into degrees and trigger a warning light.', 'Arduino', 60, 8, 'pink', ['analog-read', 'datasheets'], 'TMP36, temperature, serial data'),
  project('parking-sensor', 'Intermediate', 'Parking sensor', 'Measure distance with sound and beep faster as something gets closer.', 'Arduino', 60, 8, 'sky', ['distance-sensors', 'digital-pins'], 'HC-SR04 ultrasonic sensor, pulseIn(), tone()'),
  project('guessing-game', 'Beginner', 'Number guessing game', 'Write a game that picks a secret number and gives you five tries to find it.', 'Programming', 25, 5, 'sky', ['python-basics', 'python-loops'], 'Python, learn to code, input, while loops, random, beginner programming'),
  project('sensor-log', 'Beginner', 'Sensor log detective', 'Turn a messy file of readings into an average, a peak and a chart.', 'Programming', 35, 5, 'mint', ['python-functions', 'python-lists', 'python-errors'], 'Python, learn to code, lists, dictionaries, exceptions, data'),
  project('pi-blink', 'Intermediate', 'Python button & LED', 'Control an LED with Python and a push button on the Raspberry Pi.', 'Raspberry Pi', 60, 8, 'sky', ['python-gpio', 'arduino-vs-pi', 'pullups'], 'GPIO, Python, event handlers'),
  project('pi-reaction', 'Intermediate', 'Python reaction game', 'Write a two-round reflex game in Python with random waits, timing and a high score.', 'Raspberry Pi', 60, 8, 'lemon', ['python-gpio', 'arduino-vs-pi'], 'Python functions, lists, random, time.time()'),
  project('pi-alarm', 'Intermediate', 'Door alarm', 'Arm and disarm a buzzer alarm with a button, using a state machine in Python.', 'Raspberry Pi', 65, 8, 'pink', ['python-gpio', 'millis', 'pullups'], 'gpiozero Buzzer, states, callbacks'),
  project('power-supply', 'Intermediate', '5 V power supply', 'Turn low-voltage AC into a steady 5 V and keep the regulator cool.', 'Circuits', 35, 5, 'lilac', ['capacitors', 'diodes', 'zener', 'rectifiers', 'regulators'], 'Bridge rectifier, smoothing capacitor, 7805, buck converter, ripple, AC'),
  project('portable-power', 'Intermediate', 'Battery-powered sensor', 'Choose a battery and regulator that keep a wireless sensor running for months.', 'Circuits', 30, 5, 'mint', ['power', 'batteries', 'regulators'], 'Battery life, lithium, sleep current, LDO, buck converter'),
  project('servo-dial', 'Intermediate', 'Servo motor control', 'Turn a dial to control a servo motor’s position in real time.', 'Arduino', 65, 8, 'peach', ['motor-power', 'analog-read', 'dividers'], 'Servo pulses, angles, mapping values'),
  project('fan', 'Intermediate', 'Smart fan controller', 'Speed up a fan as the temperature rises.', 'Arduino', 80, 9, 'mint', ['transistors', 'diodes', 'motor-power', 'pwm', 'power'], 'Transistors, flyback diodes, motor control'),
  project('security-light', 'Intermediate', 'Security light', 'Switch a 12 V lamp with a relay when someone walks past in the dark.', 'Arduino', 65, 8, 'lemon', ['distance-sensors', 'relays', 'dividers', 'millis'], 'PIR motion sensor, relay module, millis()'),
  project('turntable', 'Intermediate', 'Photo turntable', 'Turn an object to eight exact angles with a stepper motor.', 'Arduino', 60, 8, 'lilac', ['stepper-motors', 'motor-power'], '28BYJ-48 stepper, ULN2003, Stepper library'),
  project('rover', 'Intermediate', 'Obstacle-avoiding rover', 'Program a two-wheeled robot that explores a room without hitting anything.', 'Arduino', 75, 8, 'pink', ['mosfets', 'h-bridges', 'distance-sensors', 'motor-power', 'pwm'], 'TB6612 motor driver, H-bridge, robot, functions'),
  project('power-grid', 'Intermediate', 'Power a village', 'Send 100 kW down a long cable and use transformers to waste almost none of it.', 'Circuits', 30, 5, 'mint', ['ac-signals', 'transformers', 'power'], 'AC, transformers, power lines, losses'),
  project('radio-tuner', 'Intermediate', 'Radio tuner', 'Tune a coil and capacitor to a station and turn its wave back into sound.', 'Circuits', 35, 5, 'lilac', ['ac-signals', 'inductors', 'impedance', 'capacitors', 'diodes'], 'Resonance, LC circuit, AM radio, Q factor'),
  project('reaction-timer', 'Advanced', 'Reaction timer', 'Time your reflexes and save your best score with an interrupt.', 'Arduino', 65, 8, 'lemon', ['interrupts', 'pullups'], 'Interrupts, millis, functions'),
  project('weather', 'Advanced', 'Weather station', 'Display temperature, humidity and pressure on an LCD.', 'Arduino', 75, 9, 'lilac', ['i2c-spi', 'datasheets'], 'BME280, LCD, I2C bus'),
  project('oled-gauge', 'Advanced', 'OLED gauge', 'Draw a live number and bar on a tiny graphic screen.', 'Arduino', 65, 8, 'sky', ['pixel-displays', 'i2c-spi', 'analog-read'], 'SSD1306 OLED, graphics, frame buffer, I2C'),
  project('wifi-lamp', 'Advanced', 'Wi-Fi lamp', 'Turn an ESP32 into a web server and switch a lamp from any phone at home.', 'Arduino', 70, 8, 'peach', ['wifi-boards', 'web-requests', 'analog-read'], 'ESP32, Wi-Fi, web server, HTTP'),
  project('pi-dashboard', 'Advanced', 'Home weather dashboard', 'Build a Python web server to share live readings over Wi-Fi.', 'Raspberry Pi', 80, 9, 'mint', ['wifi-boards', 'i2c-spi', 'pi-serial'], 'Python, Flask, sensor data'),
  project('sound-switch', 'Advanced', 'Clap switch', 'Amplify a microphone and get one clean pulse from every clap.', 'Circuits', 35, 5, 'peach', ['op-amps', 'comparators', 'dividers', 'capacitors'], 'Op-amp, comparator, hysteresis, envelope, microphone'),
  project('active-filter', 'Advanced', 'Active low-pass filter', 'Design an op-amp circuit to remove noise from a sensor signal.', 'Circuits', 45, 5, 'sky', ['capacitors', 'dividers', 'datasheets', 'analog-read'], 'RC filter, capacitor, op-amp, oscilloscope'),
  project('vision-tracker', 'Advanced', 'Object tracking', 'Use computer vision to track a moving ball with a Pi camera.', 'Raspberry Pi', 60, 5, 'lilac', ['python-gpio', 'arduino-vs-pi'], 'Computer vision, OpenCV, Python, HSV, image processing, camera'),
  project('steady-arm', 'Advanced', 'Steady robot arm', 'Tune P, I and D until an arm holds its position, even with a weight on it.', 'Circuits', 35, 5, 'sky', ['feedback', 'motor-power'], 'PID, control loop, overshoot, robot arm'),
  project('circuit-board', 'Advanced', 'Design a circuit board', 'Route a two-layer board for a motor switch and pass the design rule check.', 'Circuits', 40, 5, 'mint', ['schematics', 'pcb-design'], 'PCB, KiCad, tracks, vias, ground plane, Gerber'),
  project('pi-server', 'Intermediate', 'Greenhouse logger', 'Set up a Raspberry Pi with no screen that logs a greenhouse and restarts itself.', 'Raspberry Pi', 40, 5, 'mint', ['command-line', 'remote-access', 'linux-services', 'data-storage'], 'Linux, terminal, SSH, systemd, SQLite, server'),
  project('home-network', 'Advanced', 'Fix a home network', 'Repair five faults that stop a phone from reaching a sensor.', 'Programming', 35, 5, 'sky', ['ip-addresses', 'tcp-udp'], 'IP address, subnet, router, DHCP, ports, firewall, networking'),
  project('smart-home', 'Advanced', 'Smart home messages', 'Connect sensors, lamps and a phone through an MQTT broker, then lock it down.', 'Programming', 40, 5, 'mint', ['mqtt', 'device-security'], 'MQTT, broker, topics, wildcards, TLS, home automation'),
  project('farm-network', 'Advanced', 'Farm sensor network', 'Pick radios and settings that reach every corner of a farm for years on one battery.', 'Circuits', 35, 5, 'lemon', ['bluetooth-le', 'lora'], 'LoRa, LoRaWAN, BLE, spreading factor, gateway, battery life'),
  project('gesture-wand', 'Advanced', 'Gesture wand', 'Teach a wand to tell a circle from a shake with examples you record.', 'Programming', 40, 5, 'lilac', ['machine-learning', 'training-data'], 'Machine learning, TinyML, accelerometer, features, classifier'),
  project('sound-spotter', 'Advanced', 'Sound spotter', 'Design a small neural network that hears breaking glass on an ESP32.', 'Programming', 40, 5, 'peach', ['neural-networks', 'tiny-models', 'edge-or-cloud'], 'Neural network, TinyML, quantisation, audio, ESP32'),
  project('sorting-camera', 'Advanced', 'Sorting camera', 'Build a camera that sorts screws from washers and knows when it isn’t sure.', 'Programming', 40, 5, 'sky', ['image-recognition', 'tiny-models'], 'Image recognition, convolution, ESP32-CAM, confidence, computer vision'),
  project('field-logger', 'Advanced', 'Unattended logger', 'Write the firmware settings for a river sensor nobody will visit for two years.', 'Circuits', 40, 5, 'mint', ['uart', 'saved-settings', 'watchdogs', 'low-power'], 'UART, EEPROM, watchdog, deep sleep, firmware'),
  project('busy-oven', 'Advanced', 'Oven controller', 'Schedule four jobs on one processor so the safety check is never late.', 'Programming', 35, 5, 'peach', ['rtos'], 'RTOS, FreeRTOS, tasks, priorities, scheduling, mutex'),
  project('chip-designer', 'Advanced', 'Design a chip', 'Program lookup tables and flip-flops to make a traffic light with no processor.', 'Circuits', 40, 5, 'lilac', ['fpgas', 'flip-flops', 'logic-gates'], 'FPGA, Verilog, lookup table, state machine, digital design'),
  project('car-network', 'Advanced', 'Car network detective', 'Listen to a car’s CAN bus and work out which message moves the speedometer.', 'Circuits', 35, 5, 'sky', ['can-bus', 'binary'], 'CAN bus, automotive, reverse engineering, termination'),
  project('pulse-monitor', 'Advanced', 'Pulse monitor', 'Filter a noisy fingertip sensor in code and count heartbeats.', 'Programming', 40, 5, 'pink', ['sampling', 'digital-filters'], 'DSP, sampling, moving average, high-pass filter, heart rate'),
  project('speaker-amp', 'Advanced', 'Bluetooth speaker amp', 'Choose an amplifier, a speaker and a battery that stay clean at full volume.', 'Circuits', 30, 5, 'lemon', ['audio-amps', 'impedance', 'capacitors'], 'Audio, class D, class AB, clipping, crossover, speaker'),
  project('radio-link', 'Advanced', 'Radio link across a valley', 'Plan a link that carries weather data 5 km with power to spare.', 'Circuits', 35, 5, 'sky', ['modulation', 'antennas'], 'Radio, antenna gain, link budget, FSK, wavelength'),
  project('straight-line', 'Advanced', 'Drive in a straight line', 'Use wheel encoders to correct a robot that always drifts left.', 'Programming', 35, 5, 'mint', ['wheel-encoders', 'feedback', 'h-bridges'], 'Encoder, odometry, PID, robot, closed loop'),
  project('drone-hover', 'Advanced', 'Hover a drone', 'Mix four motors and a tilt sensor to hold a drone level in the wind.', 'Programming', 40, 5, 'lilac', ['motion-sensors', 'brushless-motors', 'feedback'], 'Drone, IMU, quadcopter, ESC, PID, motor mixing'),
  project('delivery-robot', 'Advanced', 'Delivery robot', 'Write Python that reads GPS messages and steers a robot to the door.', 'Programming', 45, 5, 'peach', ['gps'], 'GPS, NMEA, Python, navigation, waypoint, bearing'),
  project('solar-station', 'Advanced', 'Solar weather station', 'Size a panel and battery that get a station through December.', 'Circuits', 35, 5, 'lemon', ['solar-power', 'batteries', 'regulators'], 'Solar panel, MPPT, charge controller, battery sizing'),
  project('quiet-board', 'Advanced', 'Quiet the noise', 'Stop a motor from ruining a sensor’s readings, one fix at a time.', 'Circuits', 35, 5, 'pink', ['electrical-noise', 'pcb-design', 'capacitors'], 'EMC, EMI, ground loop, twisted pair, shielding, decoupling'),
]

interface CourseOutline {
  id: string
  title: string
  summary: string
  /** Courses to finish first. Their own needs come along too. */
  needs: string[]
  units: { title: string; summary: string; ids: string[] }[]
}

const unit = (title: string, summary: string, ids: string) => ({ title, summary, ids: ids.trim().split(/\s+/) })

/**
 * The whole curriculum. Every lesson and project is taught in exactly one
 * course, and a project's lessons come before it in the same course or in one
 * that the course needs. Paths (tracks.ts) are routes through these courses.
 */
export const COURSES: CourseOutline[] = [
  {
    id: 'foundations', title: 'Foundations', needs: [],
    summary: 'Light an LED, learn to code and read your first sensors. No experience needed.',
    units: [
      unit('First circuits', 'Follow current around a loop and light an LED.', 'ohms-law breadboard digital-pins blink-led series-parallel power flashlight'),
      unit('Learn to code', 'Instructions, variables, decisions and loops, from zero.', 'code-first-program code-variables code-decisions code-loops launch-countdown'),
      unit('Bigger programs', 'Split a program into functions, store lists and hunt down bugs.', 'code-functions code-arrays code-debugging morse-lamp'),
      unit('Buttons and brightness', 'Read a button, fade a light and run a sequence.', 'pullups button-led pwm fader traffic-light'),
      unit('Sensors', 'Turn light, heat and position into numbers your code can use.', 'dividers analog-read dimmer night-light datasheets thermometer'),
      unit('Timing', 'Do several things at once, and measure distance with an echo.', 'capacitors millis crossing distance-sensors parking-sensor'),
    ],
  },
  {
    id: 'build-and-repair', title: 'Build and repair', needs: ['foundations'],
    summary: 'Read schematics, find faults, switch big loads and design a circuit board.',
    units: [
      unit('Measure and repair', 'Turn a drawing into a circuit and put a meter on it.', 'schematics bench-safety multimeter soldering fault-finding fault-finder'),
      unit('Switch bigger loads', 'Run motors and lamps that a pin can’t power itself.', 'diodes transistors motor-power fan mosfets relays security-light'),
      unit('Timers without code', 'Blink and beep with one classic chip.', 'timer-555 metronome'),
      unit('Portable power', 'Choose the battery and regulator that keep a build running.', 'batteries regulators portable-power'),
      unit('Circuit boards', 'Move from the breadboard to a board of your own.', 'pcb-design circuit-board'),
    ],
  },
  {
    id: 'analog', title: 'Analog circuits', needs: ['build-and-repair'],
    summary: 'Work with waves: tune, amplify and filter signals that never sit still.',
    units: [
      unit('Coils and waves', 'See what AC does in a coil and a capacitor, then tune in a radio.', 'ac-signals inductors impedance radio-tuner'),
      unit('Amplify and filter', 'Make a weak signal bigger, clean it up and decide on it.', 'op-amps comparators sound-switch active-filter'),
    ],
  },
  {
    id: 'microcontrollers', title: 'Microcontrollers', needs: ['foundations'],
    summary: 'Think in bits, share wires between chips and put a web page on a €2 board.',
    units: [
      unit('Bits and logic', 'Think in binary and use it to drive displays.', 'binary logic-gates logic-lab buzzer-counter shift-register'),
      unit('Buses and screens', 'Connect sensors and displays to the same few wires.', 'i2c-spi weather pixel-displays oled-gauge'),
      unit('Interrupts', 'React in microseconds.', 'interrupts reaction-timer'),
      unit('Wi-Fi boards', 'Put a web server on a chip.', 'wifi-boards web-requests wifi-lamp'),
    ],
  },
  {
    id: 'raspberry-pi', title: 'Python and Raspberry Pi', needs: ['foundations'],
    summary: 'Add a second language, control real pins with it and run a small Linux computer.',
    units: [
      unit('Python', 'What you know from C++, in a language that’s quicker to write.', 'python-basics python-loops guessing-game'),
      unit('Work with data', 'Handle lists, labels and things that go wrong.', 'python-functions python-lists python-errors sensor-log'),
      unit('Python on the pins', 'Control lights, buttons and a buzzer.', 'arduino-vs-pi python-gpio pi-blink pi-reaction pi-alarm'),
      unit('Linux', 'Work from the command line and leave a Pi running by itself.', 'command-line remote-access linux-services data-storage pi-server'),
    ],
  },
  {
    id: 'electrical', title: 'Electrical engineering', needs: ['analog'],
    summary: 'Solve circuits on paper, design supplies and keep noise out.',
    units: [
      unit('Circuit analysis', 'Work out any DC circuit on paper, then check it.', 'kirchhoff thevenin circuit-analysis'),
      unit('Power supplies', 'Turn AC into a steady 5 V.', 'zener rectifiers power-supply'),
      unit('The grid', 'Send power a long way without wasting it.', 'transformers power-grid'),
      unit('Solar power', 'Run a station from the sun, all winter.', 'solar-power solar-station'),
      unit('Electrical noise', 'Design a board that doesn’t disturb itself or its neighbours.', 'electrical-noise quiet-board'),
    ],
  },
  {
    id: 'signals', title: 'Signals and radio', needs: ['analog'],
    summary: 'Turn waves into numbers, clean them up in code and send them through the air.',
    units: [
      unit('Digital signals', 'Sample a wave and filter it with a few lines of code.', 'sampling digital-filters pulse-monitor'),
      unit('Audio', 'Drive a speaker loudly and cleanly.', 'audio-amps speaker-amp'),
      unit('Radio links', 'Put data on a wave and get it across a valley.', 'modulation antennas radio-link'),
    ],
  },
  {
    id: 'embedded', title: 'Embedded systems', needs: ['build-and-repair', 'microcontrollers'],
    summary: 'Write firmware that survives power cuts, and work inside the chip itself.',
    units: [
      unit('Firmware that lasts', 'Talk over serial, remember settings, recover from crashes and sleep.', 'uart saved-settings watchdogs low-power field-logger'),
      unit('Real-time systems', 'Share one processor between jobs that can’t be late.', 'rtos busy-oven'),
      unit('Inside the chip', 'Make memory from gates, then design logic of your own.', 'flip-flops bit-memory fpgas chip-designer'),
      unit('Car electronics', 'Follow the messages between a car’s computers.', 'can-bus car-network'),
    ],
  },
  {
    id: 'robotics', title: 'Robotics', needs: ['build-and-repair', 'microcontrollers'],
    summary: 'Move exactly, correct mistakes and find the way.',
    units: [
      unit('Move', 'Drive servos, steppers and wheels.', 'servo-dial stepper-motors turntable h-bridges rover'),
      unit('Correct', 'Measure what really happened and fix it.', 'feedback steady-arm wheel-encoders straight-line'),
      unit('Fly', 'Sense tilt and spin four motors fast enough to hover.', 'motion-sensors brushless-motors drone-hover'),
      unit('Navigate', 'Find your place on Earth and drive to another.', 'gps delivery-robot'),
    ],
  },
  {
    id: 'networking', title: 'Networks and IoT', needs: ['microcontrollers', 'raspberry-pi'],
    summary: 'Connect devices across a room, a home or a farm, and keep strangers out.',
    units: [
      unit('A live dashboard', 'Collect readings and show them on a page.', 'pi-serial pi-dashboard'),
      unit('How networks work', 'Follow a packet and repair a home network.', 'ip-addresses tcp-udp home-network'),
      unit('Messages and security', 'Let devices talk to each other, and only to each other.', 'mqtt device-security smart-home'),
      unit('Beyond Wi-Fi', 'Choose a radio for a wristband or a field.', 'bluetooth-le lora farm-network'),
    ],
  },
  {
    id: 'edge-ai', title: 'Edge AI', needs: ['microcontrollers', 'raspberry-pi'],
    summary: 'Teach a small board to recognise a gesture, a sound or a picture.',
    units: [
      unit('Teach by example', 'Collect data, train a model and test it honestly.', 'machine-learning training-data gesture-wand'),
      unit('Small neural networks', 'Build one, shrink it and decide where it should run.', 'neural-networks tiny-models edge-or-cloud sound-spotter'),
      unit('Cameras', 'Find objects by colour, then by shape.', 'vision-tracker image-recognition sorting-camera'),
    ],
  },
]

const HOME = new Map(COURSES.flatMap(course => course.units.flatMap(u => u.ids.map(id => [id, course] as const))))
const ORDER = [...HOME.keys()]
const inOrder = (a: { id: string }, b: { id: string }) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)

/** The one course that teaches a lesson or project. */
export const courseOf = (id: string) => HOME.get(id)!

export type Concept = typeof LESSONS[number]
export const CONCEPTS = LESSONS.sort(inOrder)
export const conceptById = (id: string) => CONCEPTS.find(c => c.id === id)

export type CourseProject = typeof PROJECTS[number]
export const COURSE = PROJECTS.sort(inOrder)
export const projectById = (id: string) => COURSE.find(p => p.id === id)
export const relatedConcepts = (p: CourseProject) => p.concepts.map(id => CONCEPTS.find(c => c.id === id)!)
export const projectsFor = (conceptId: string) => COURSE.filter(p => p.concepts.includes(conceptId))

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
  return { finished, concepts, pct, steps, totalSteps, complete }
}
