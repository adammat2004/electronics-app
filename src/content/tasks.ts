/**
 * The hands-on task for each project step, Codecademy style: short instructions,
 * something to do (answer, build, run or code), a Check, hints and a solution.
 */

export interface CodeCheck {
  /** Tested against the code with comments removed. */
  re: RegExp
  /** Pass when the pattern is NOT found. */
  not?: boolean
  /** Shown when this check fails. */
  hint: string
}

export type Task =
  | { kind: 'quiz'; q: string; options: string[]; answer: number; why: string }
  /** Wire the project's circuit from the parts tray. */
  | { kind: 'build' }
  /** Press Run and see it work. press: the button must be pressed while it runs. */
  | { kind: 'run'; press?: boolean }
  /** Change the code so every check passes, then run it. */
  | { kind: 'code'; checks: CodeCheck[] }

export interface StepTask {
  instructions: string[]
  task: Task
  hints?: string[]
  /** Full code that passes a code task. */
  solution?: string
}

import { FADER_SKETCH } from './fader'
import { DIMMER_SKETCH } from './dimmer'
import { NIGHT_SKETCH } from './nightlight'
import { THERMO_SKETCH } from './thermometer'
import { SERVO_SKETCH } from './servodial'
import { WEATHER_SKETCH } from './weather'
import { REACTION_SKETCH } from './reaction'
import { PI_DASH_SKETCH } from './pidash'

const build = (what: string, hints: string[] = []): StepTask => ({
  instructions: [what, 'Use the placement guide if you need a starting layout, then check your circuit.'],
  task: { kind: 'build' },
  hints: ['Drag a part from the tray onto the breadboard, or click it and then click the holes.', 'Click any hole to light up everything joined to it. Use it to follow each path from a pin to GND.', ...hints],
})

const run = (what: string, press = false): StepTask => ({
  instructions: ['Press Run to start the program.', what],
  task: { kind: 'run', press },
  hints: press ? ['Hold the button in the picture (or the Hold button under it) while the sketch runs.'] : ['If the program stops, check the message below the code. You can use Reset to restore the starter code.'],
})

const quiz = (q: string, options: string[], answer: number, why: string): StepTask => ({
  instructions: ['Read the step, then answer the question.'],
  task: { kind: 'quiz', q, options, answer, why },
})

const stripComments = (code: string) => code.replace(/\/\/[^\n]*/g, '').replace(/(^|\s)#(?!include)[^\n]*/g, '$1')

export function failedCheck(task: Extract<Task, { kind: 'code' }>, code: string): CodeCheck | null {
  const c = stripComments(code)
  return task.checks.find((k) => k.re.test(c) === !!k.not) ?? null
}

export const TASKS: Record<string, StepTask[]> = {
  'blink-led': [
    quiz('Which LED leg goes towards the + side of the circuit?', ['The long leg (anode)', 'The short leg (cathode)', 'Either, it does not matter'], 0, 'The long leg faces the positive side. The short leg connects back to ground.'),
    quiz('Which resistor gives about 14 mA through this LED?', ['22 Ω', '220 Ω', '10 kΩ'], 1, '3 V ÷ 220 Ω gives 0.0136 A, or about 14 mA. The 22 Ω resistor would let too much current through.'),
    build('Wire pin 13 through a 220 Ω resistor to the LED’s long leg, and its short leg to GND.', ['Pin 13 → resistor → long leg. Short leg → − rail → GND.']),
    quiz('What does delay(1000) do?', ['Waits 1 millisecond', 'Waits 1 second', 'Blinks 1000 times'], 1, 'delay() counts in milliseconds, and 1000 ms is one second.'),
    run('Watch the LED blink on for one second and off for one second.'),
    {
      instructions: ['Make the LED blink faster. Set both delay() values between 1 and 999 ms.', 'Press Run to try it.'],
      task: { kind: 'code', checks: [{ re: /digitalWrite\s*\([^,]+,\s*HIGH\s*\)\s*;\s*delay\s*\(\s*[1-9]\d{0,2}\s*\)\s*;\s*digitalWrite\s*\([^,]+,\s*LOW\s*\)\s*;\s*delay\s*\(\s*[1-9]\d{0,2}\s*\)/, hint: 'Change both pauses to values between 1 and 999 ms, for example delay(200).' }] },
      hints: ['Find the two lines that say delay(1000);', 'Change them to delay(200); and press Run.'],
      solution: `// Blink an LED on pin 13, faster
const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, HIGH);  // LED on
  delay(200);
  digitalWrite(ledPin, LOW);   // LED off
  delay(200);
}
`,
    },
  ],

  'button-led': [
    quiz('A button sketch still uses an LED on pin 13. What changes from Blink?', ['The LED needs a bigger resistor', 'We add a button on pin 2 and read it', 'Nothing, it is the same sketch'], 1, 'The LED circuit stays the same. We add a button and read pin 2 to decide when to light the LED.'),
    quiz('Where should the push button sit on the breadboard?', ['Across the middle gap', 'Entirely on one side', 'On the power rail'], 0, 'Straddling the gap keeps its two sides on separate rows, so pressing it is what joins them.'),
    build('Add a push button: one leg to pin 2, the other leg to GND. Keep the LED circuit on pin 13.'),
    quiz('With INPUT_PULLUP, what does digitalRead(2) return while the button is pressed?', ['HIGH', 'LOW', 'It depends on the LED'], 1, 'The pull-up holds the pin HIGH. Pressing joins it to GND, so it reads LOW.'),
    run('Hold the button. The LED should light only while you hold it.', true),
    {
      instructions: ['Flip it round: swap HIGH and LOW inside the if, so the LED is on until you press.', 'Press Run and test it with the button.'],
      task: {
        kind: 'code',
        checks: [{ re: /if\s*\(\s*state\s*==\s*LOW\s*\)\s*\{\s*digitalWrite\s*\(\s*ledPin\s*,\s*LOW\s*\)\s*;\s*\}\s*else\s*\{\s*digitalWrite\s*\(\s*ledPin\s*,\s*HIGH\s*\)/, hint: 'Use LOW for the LED inside if (state == LOW), then HIGH in the else block.' }],
      },
      hints: ['Look at the two digitalWrite lines inside the if and else.', 'The first should become digitalWrite(ledPin, LOW); and the second digitalWrite(ledPin, HIGH);'],
      solution: `// The LED is on until you press the button
const int buttonPin = 2;
const int ledPin = 13;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  int state = digitalRead(buttonPin);
  if (state == LOW) {
    digitalWrite(ledPin, LOW);
  } else {
    digitalWrite(ledPin, HIGH);
  }
}
`,
    },
  ],

  fader: [
    build('Move the LED circuit to pin 9: pin 9 → 220 Ω → LED → GND.'),
    quiz('Why pin 9 and not pin 13?', ['Pin 9 is closer to GND', 'Pin 9 has a ~ so it can do PWM', 'Pin 13 is broken'], 1, 'Only the pins marked ~ (3, 5, 6, 9, 10, 11 on an Uno) can use analogWrite.'),
    quiz('analogWrite(ledPin, 128) makes the LED…', ['Off', 'About half bright', 'Full brightness'], 1, 'analogWrite takes 0 to 255. 128 is on about half the time, so it looks half bright.'),
    run('Watch the LED fade up and down.'),
    {
      instructions: ['Make the fade faster: change delay(30) to a smaller number, such as delay(5).', 'Press Run.'],
      task: { kind: 'code', checks: [{ re: /delay\s*\(\s*(?:[1-9]|[12]\d)\s*\)[\s\S]*delay\s*\(\s*(?:[1-9]|[12]\d)\s*\)/, hint: 'Give each loop a delay between 1 and 29 ms.' }] },
      hints: ['There are two delay(30); lines, one in each for loop.', 'Change both to delay(5); and press Run.'],
      solution: FADER_SKETCH.replaceAll('delay(30)', 'delay(5)'),
    },
  ],

  'traffic-light': [
    quiz('Why does each LED need its own resistor?', ['So they share the current fairly', 'Resistors only fit one LED', 'It makes them blink'], 0, 'LEDs in parallel on one resistor fight over the current, and the one that turns on first hogs it.'),
    build('Build three LED circuits: red on pin 12, amber on pin 11, green on pin 10, each with its own 220 Ω resistor to GND.'),
    quiz('After const int green = 10;, what does digitalWrite(green, HIGH) do?', ['Turns on pin 10', 'Turns on every green wire', 'Nothing, green is not a pin'], 0, 'The name green just stands for the number 10.'),
    run('Watch the sequence: green, amber, red, then round again.'),
    {
      instructions: ['Show red and amber together before green: add digitalWrite(amber, HIGH); after the red line.', 'Turn both off again at the end of loop().', 'Press Run.'],
      task: {
        kind: 'code',
        checks: [
          { re: /digitalWrite\s*\(\s*red\s*,\s*HIGH\s*\)[^}]*digitalWrite\s*\(\s*amber\s*,\s*HIGH\s*\)[^}]*digitalWrite\s*\(\s*red\s*,\s*LOW\s*\)[^}]*digitalWrite\s*\(\s*amber\s*,\s*LOW\s*\)/, hint: 'Turn amber on after red lights up. Wait a second, then turn both off.' },
        ],
      },
      hints: ['The red part of loop() is: digitalWrite(red, HIGH); delay(3000); digitalWrite(red, LOW);', 'Add digitalWrite(amber, HIGH); and delay(1000); before digitalWrite(red, LOW);, then digitalWrite(amber, LOW); after it.'],
      solution: `// A traffic light with red and amber together
const int red = 12;
const int amber = 11;
const int green = 10;

void setup() {
  pinMode(red, OUTPUT);
  pinMode(amber, OUTPUT);
  pinMode(green, OUTPUT);
}

void loop() {
  digitalWrite(green, HIGH);
  delay(3000);
  digitalWrite(green, LOW);

  digitalWrite(amber, HIGH);
  delay(1000);
  digitalWrite(amber, LOW);

  digitalWrite(red, HIGH);
  delay(3000);
  digitalWrite(amber, HIGH);
  delay(1000);
  digitalWrite(red, LOW);
  digitalWrite(amber, LOW);
}
`,
    },
  ],

  dimmer: [
    quiz('Which leg of a potentiometer gives the changing voltage?', ['The left leg', 'The middle leg (wiper)', 'The right leg'], 1, 'The outer legs go to 5 V and GND. The middle leg slides between them.'),
    build('Wire the potentiometer (outer legs to 5V and GND, middle leg to A0) and an LED on pin 9.'),
    quiz('analogRead gives 0 to 1023, but analogWrite wants 0 to 255. What converts it?', ['delay()', 'map()', 'Serial.println()'], 1, 'map(reading, 0, 1023, 0, 255) rescales one range to the other.'),
    run('Drag the knob slider and watch the LED and the serial numbers change.'),
    {
      instructions: ['Make it work backwards: swap the last two numbers in map() so it ends 255, 0.', 'Press Run and turn the knob.'],
      task: { kind: 'code', checks: [{ re: /map\s*\([^)]*,\s*255\s*,\s*0\s*\)/, hint: 'The map() line should end with 255, 0).' }] },
      hints: ['Change map(reading, 0, 1023, 0, 255) to map(reading, 0, 1023, 255, 0).'],
      solution: DIMMER_SKETCH.replace('map(reading, 0, 1023, 0, 255)', 'map(reading, 0, 1023, 255, 0)'),
    },
  ],

  'night-light': [
    quiz('In bright light, a light sensor’s resistance goes…', ['Up', 'Down', 'It stays the same'], 1, 'More light means less resistance, so more voltage reaches A0 in this circuit.'),
    quiz('Why does the light sensor need a 10 kΩ resistor with it?', ['To protect the LED', 'To make a voltage divider the Arduino can read', 'To slow it down'], 1, 'Two resistors in a row split the voltage. As the sensor changes, so does the voltage in the middle.'),
    build('Wire the light sensor and 10 kΩ resistor as a divider into A0, and an LED on pin 9.'),
    quiz('The LED turns on when…', ['light is above the threshold', 'light is below the threshold', 'the button is pressed'], 1, 'if (light < threshold) means it’s dark, so the LED turns on.'),
    run('Drag the light slider down to "dark" and watch the LED turn on.'),
    {
      instructions: ['Make it fade instead of switching: use analogWrite(ledPin, map(light, 0, 1023, 255, 0));', 'Press Run and move the light slider.'],
      task: { kind: 'code', checks: [{ re: /analogWrite\s*\(\s*ledPin\s*,\s*map\s*\(\s*light\s*,\s*0\s*,\s*1023\s*,\s*255\s*,\s*0\s*\)\s*\)/, hint: 'Use analogWrite(ledPin, map(light, 0, 1023, 255, 0)); in loop().' }] },
      hints: ['You can replace the whole if/else with one analogWrite line.'],
      solution: NIGHT_SKETCH.replace(/  if \(light < threshold\) \{[\s\S]*?\n  \}\n/, '  analogWrite(ledPin, map(light, 0, 1023, 255, 0));\n'),
    },
  ],

  thermometer: [
    quiz('At 0 °C, what voltage does a TMP36 put out?', ['0 V', '0.5 V', '5 V'], 1, 'The TMP36 starts at 0.5 V for 0 °C and adds 10 mV per degree.'),
    build('Wire the TMP36 (flat side facing you): left leg to 5V, middle leg to A0, right leg to GND. Add a warning LED with a 220 Ω resistor on pin 13.'),
    quiz('Why is tempC a float and not an int?', ['floats are faster', 'It needs decimals like 21.5', 'int cannot be printed'], 1, 'int only holds whole numbers. A float keeps the part after the point.'),
    run('Drag the temperature slider and watch the serial monitor.'),
    {
      instructions: ['Print Fahrenheit too: add float tempF = tempC * 9.0 / 5.0 + 32.0;', 'Print it with Serial.print or Serial.println, then press Run.'],
      task: {
        kind: 'code',
        checks: [
          { re: /float\s+tempF\s*=\s*tempC\s*\*\s*9(\.0)?\s*\/\s*5(\.0)?\s*\+\s*32/, hint: 'Add the line float tempF = tempC * 9.0 / 5.0 + 32.0;' },
          { re: /Serial\.print(ln)?\s*\(\s*tempF/, hint: 'Print it: Serial.println(tempF);' },
        ],
      },
      hints: ['Put the new lines straight after the line that works out tempC.'],
      solution: THERMO_SKETCH.replace('  Serial.println(" C");', '  Serial.println(" C");\n  float tempF = tempC * 9.0 / 5.0 + 32.0;\n  Serial.print(tempF);\n  Serial.println(" F");'),
    },
  ],

  'pi-blink': [
    quiz('What runs the code in this project?', ['An Arduino Uno', 'A Raspberry Pi running Python', 'The LED itself'], 1, 'Same LED and button, but now Python on a Pi drives them through GPIO pins.'),
    quiz('The LED is on GPIO17. Which physical header pin is that?', ['Pin 17', 'Pin 11', 'Pin 3'], 1, 'GPIO numbers are not header pin numbers. GPIO17 is header pin 11.'),
    quiz('What does button.is_pressed give you?', ['True or False', 'A number from 0 to 1023', 'The time it was pressed'], 0, 'gpiozero handles the pull-up for you and just says True while it’s held.'),
    run('Hold the button: the LED stays lit. Let go: it blinks.', true),
    {
      instructions: ['Make it event-driven: set button.when_pressed = led.on and button.when_released = led.off.', 'Replace the while loop with pause() and add from signal import pause. Run it, press the button and release it.'],
      task: {
        kind: 'code',
        checks: [
          { re: /button\.when_pressed\s*=\s*led\.on\b/, hint: 'Add button.when_pressed = led.on (no brackets after on).' },
          { re: /button\.when_released\s*=\s*led\.off\b/, hint: 'Add button.when_released = led.off' },
          { re: /pause\s*\(\s*\)/, hint: 'Finish with pause() so the script keeps running.' },
        ],
      },
      solution: `# Light the LED while the button is held, without a loop
from gpiozero import LED, Button
from signal import pause

led = LED(17)
button = Button(2)

button.when_pressed = led.on
button.when_released = led.off

pause()
`,
    },
  ],

  'servo-dial': [
    quiz('What does dial.write(90) do?', ['Spins the servo 90 times', 'Moves the arm to 90 degrees', 'Waits 90 ms'], 1, 'A hobby servo turns to the angle you write, from 0 to 180.'),
    build('Wire the servo (brown to GND, red to 5V, orange to pin 9) and the potentiometer’s middle leg to A0.'),
    quiz('map(reading, 0, 1023, 0, 180) turns a knob reading of 512 into about…', ['45', '90', '180'], 1, '512 is about halfway, and halfway between 0 and 180 is 90.'),
    run('Drag the knob slider and watch the servo arm follow.'),
    {
      instructions: ['Make it sweep by itself: in loop() use for (int a = 0; a <= 180; a += 2) { dial.write(a); delay(15); }', 'Press Run.'],
      task: { kind: 'code', checks: [{ re: /for\s*\(\s*int\s+\w+\s*=\s*0\s*;[^)]*180[^)]*\)\s*\{[^}]*dial\.write\s*\(/, hint: 'Write a for loop from 0 to 180 with dial.write inside it.' }] },
      solution: SERVO_SKETCH.replace(/void loop\(\) \{[\s\S]*$/, 'void loop() {\n  for (int a = 0; a <= 180; a += 2) {\n    dial.write(a);\n    delay(15);\n  }\n}\n'),
    },
  ],

  fan: [
    quiz('Why can’t pin 9 run the motor directly?', ['A motor can draw far more than the pin rating', 'Motors only work on Pi', 'Pin 9 is input only'], 0, 'D9 controls a transistor. The motor’s much larger current comes from a suitable supply.'),
    quiz('What is the diode across the motor for?', ['To make it spin faster', 'To soak up the voltage spike when it switches off', 'To light up'], 1, 'A motor is a coil. Switching it off kicks back a spike, and the diode gives it a safe path.'),
    build('Wire the transistor: pin 9 through 1 kΩ to the base, emitter to GND, motor between 5V and the collector, with the diode across the motor. Add a TMP36 on 5V, A0 and GND.'),
    quiz('What does constrain(speed, 0, 255) do?', ['Keeps speed between 0 and 255', 'Sets speed to 0', 'Waits 255 ms'], 0, 'map() can go past 255 when it’s hot. constrain clips it back into range.'),
    run('Drag the temperature above 24 °C and watch the fan spin up.'),
  ],

  weather: [
    quiz('How many wires does I2C use for data?', ['One', 'Two: SDA and SCL', 'Eight'], 1, 'Every device shares the same two wires and has its own address.'),
    build('Wire the simulated 5 V compatible BME280 and the LCD. Both power inputs go to 5 V, GND to GND, SDA to A4 and SCL to A5.'),
    quiz('Where do libraries like LiquidCrystal_I2C come from in the Arduino IDE?', ['You write them yourself', 'Tools › Manage Libraries', 'They come on the board'], 1, 'The Library Manager downloads and installs them. In the simulator they’re already there.'),
    quiz('Why does the code divide readPressure() by 100?', ['To turn pascals into hectopascals', 'To make it faster', 'To round it'], 0, 'The sensor gives pascals. Weather maps use hPa, which is 100 Pa.'),
    run('Watch the LCD show temperature, humidity and pressure. Move the sliders to change the weather.'),
    {
      instructions: ['Add a forecast: if pressure is below 1000, print "Rain?" on the second row.', 'Press Run and drag the pressure slider below 1000 hPa.'],
      task: {
        kind: 'code',
        checks: [
          { re: /if\s*\(\s*pressure\s*<\s*1000/, hint: 'Add if (pressure < 1000) { … } in loop().' },
          { re: /lcd\.print\s*\(\s*"Rain\?"\s*\)/, hint: 'Inside the if, use lcd.print("Rain?");' },
        ],
      },
      hints: ['Put it after the line that prints " hPa". The cursor is already on row 1.'],
      solution: WEATHER_SKETCH.replace('  lcd.print(" hPa");', '  lcd.print(" hPa");\n  if (pressure < 1000) {\n    lcd.setCursor(11, 1);\n    lcd.print("Rain?");\n  }'),
    },
  ],

  'reaction-timer': [
    quiz('Why does this game use an interrupt?', ['To catch the press the instant it happens', 'To make the LED brighter', 'Because loop() is not allowed'], 0, 'An interrupt runs onPress() right away, even while loop() is busy waiting.'),
    build('Build the Button-controlled LED circuit: LED on pin 13, button between pin 2 and GND.'),
    quiz('What does millis() return?', ['The time since the board started, in ms', 'A random number', 'The button state'], 0, 'Subtract two millis() readings to find how long something took.'),
    run('Wait for the LED, then press the button as fast as you can.', true),
    {
      instructions: ['Keep a best score: add a global unsigned long best = 99999;', 'After a press, if the time is smaller than best, save it and print it. Press Run and play.'],
      task: {
        kind: 'code',
        checks: [
          { re: /unsigned\s+long\s+best\s*=/, hint: 'Add unsigned long best = 99999; near the top, outside any function.' },
          { re: /best\s*=\s*pressedAt\s*-\s*litAt/, hint: 'Inside if (pressed), save the new time with best = pressedAt - litAt;' },
          { re: /Serial\.print(ln)?\s*\(\s*best/, hint: 'Print it: Serial.println(best);' },
        ],
      },
      hints: ['Inside if (pressed) { … }, add: if (pressedAt - litAt < best) { best = pressedAt - litAt; }'],
      solution: REACTION_SKETCH.replace('volatile bool pressed = false;', 'volatile bool pressed = false;\nunsigned long best = 99999;').replace('    Serial.println(" ms");', '    Serial.println(" ms");\n    if (pressedAt - litAt < best) {\n      best = pressedAt - litAt;\n    }\n    Serial.print("Best: ");\n    Serial.println(best);'),
    },
  ],

  'pi-dashboard': [
    quiz('What does Flask let your Pi do?', ['Run a web page other devices can open', 'Read the BME280', 'Blink faster'], 0, 'Flask is a small web server. Each @app.route function returns a page.'),
    quiz('The BME280 talks to the Pi over…', ['USB', 'I2C (SDA on GPIO2, SCL on GPIO3)', 'Wi-Fi'], 1, 'Same I2C bus as the Arduino weather station, on the Pi’s pins 3 and 5.'),
    quiz('How do you install the BME280 library on a real Pi?', ['pip install adafruit-circuitpython-bme280', 'Download it from the Arduino IDE', 'It is built into Python'], 0, 'pip installs Python packages. On newer Pi OS you do it inside a virtual environment.'),
    quiz('Which function answers when you visit /raw?', ['home()', 'raw()', 'app.run()'], 1, 'The @app.route("/raw") line above raw() connects that address to it.'),
    run('In the simulated browser, press Refresh to request new readings.'),
    {
      instructions: ['Add a new page at /hot that returns "Yes" when it’s over 25 °C and "No" otherwise.', 'Run it and visit /hot. Refresh at 20 °C and 30 °C to test both answers.'],
      task: {
        kind: 'code',
        checks: [
          { re: /@app\.route\s*\(\s*["']\/hot["']\s*\)/, hint: 'Add @app.route("/hot") above a new function.' },
          { re: /return\s+["']Yes["']|["']Yes["']\s+if/, hint: 'Return "Yes" when bme.temperature > 25.' },
        ],
      },
      hints: ['Put it above app.run(...) so it is registered before the server starts.'],
      solution: PI_DASH_SKETCH.replace('app.run(', '@app.route("/hot")\ndef hot():\n    if bme.temperature > 25:\n        return "Yes"\n    return "No"\n\napp.run('),
    },
  ],
}
