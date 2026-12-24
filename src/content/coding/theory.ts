import type { Lang } from '../../sim/coding'
import type { Exercise } from './types'

/** The coding exercise in each theory lesson that has one. */
export const THEORY_EXERCISES: Record<string, { lang: Lang; exercise: Exercise }> = {
  'digital-pins': {
    lang: 'cpp',
    exercise: {
      task: ['Run the sketch. It gives one short flash, over and over.', 'Change it so it repeats two short flashes of 200 ms and then a long one of 600 ms. Leave the LED off for 200 ms between flashes.'],
      led: true,
      starter: 'void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(200);\n  digitalWrite(13, LOW);\n  delay(200);\n}',
      solution: 'void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(200);\n  digitalWrite(13, LOW);\n  delay(200);\n\n  digitalWrite(13, HIGH);\n  delay(200);\n  digitalWrite(13, LOW);\n  delay(200);\n\n  digitalWrite(13, HIGH);\n  delay(600);\n  digitalWrite(13, LOW);\n  delay(200);\n}',
      hint: 'One flash is four lines: HIGH, delay, LOW, delay. Copy all four lines twice, then change the delay after the third HIGH.',
      tests: [{ flashes: [200, 200, 600, 200, 200, 600], say: 'The pattern should be short, short, long. Check the delay after each HIGH.' }],
      well: 'HIGH, LOW and some timing are all you need to send a signal.',
    },
  },
  pullups: {
    lang: 'cpp',
    exercise: {
      task: ['The LED should light only while the button is held. Run the sketch, hold the button and see what happens instead.', 'Fix the two mistakes: the pin has nothing to hold it HIGH, and the test is the wrong way round.'],
      rig: 'button',
      starter: 'void setup() {\n  pinMode(13, OUTPUT);\n  pinMode(2, INPUT);\n}\n\nvoid loop() {\n  if (digitalRead(2) == HIGH) {\n    digitalWrite(13, HIGH);\n  } else {\n    digitalWrite(13, LOW);\n  }\n  delay(10);\n}',
      solution: 'void setup() {\n  pinMode(13, OUTPUT);\n  pinMode(2, INPUT_PULLUP);\n}\n\nvoid loop() {\n  if (digitalRead(2) == LOW) {\n    digitalWrite(13, HIGH);\n  } else {\n    digitalWrite(13, LOW);\n  }\n  delay(10);\n}',
      hint: 'Use `INPUT_PULLUP` in setup(). Then remember that a pressed button connects the pin to ground.',
      tests: [
        { code: /pinMode\s*\(\s*2\s*,\s*INPUT_PULLUP\s*\)/, say: 'Pin 2 is still floating. Switch on its built-in pull-up in setup().' },
        { held: [[300, 900]], at: [[200, 0], [600, 255], [1200, 0]], say: 'The LED should be off until the button is held, and go off again when you let go.' },
      ],
      well: 'Hold the button and try it. This is how nearly every Arduino button is wired and read.',
    },
  },
  pwm: {
    lang: 'cpp',
    exercise: {
      task: ['The LED is stuck at full brightness. Make it step up instead: a quarter bright, then half bright, then full, for 500 ms each.', 'Use `analogWrite(9, value)` with a value from 0 to 255.'],
      rig: 'fade',
      starter: 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  analogWrite(9, 255);\n  delay(500);\n}',
      solution: 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  analogWrite(9, 64);\n  delay(500);\n  analogWrite(9, 128);\n  delay(500);\n  analogWrite(9, 255);\n  delay(500);\n}',
      hint: 'Half of 255 is about 128. A quarter is half of that again.',
      tests: [{ pin: 9, at: [[250, 64], [750, 128], [1250, 255], [1750, 64]], say: 'The LED should go through about 64, 128 and 255, staying at each for 500 ms.' }],
      well: 'Add more steps and you have a smooth fade, which is what the LED fader project does with a loop.',
    },
  },
  'analog-read': {
    lang: 'cpp',
    exercise: {
      task: ['Run the sketch and turn the knob to see the readings change.', 'Make the LED on pin 9 come on when the reading is above 700, and go off when it isn’t. Keep printing the reading.'],
      rig: 'dial',
      starter: 'void setup() {\n  pinMode(9, OUTPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int reading = analogRead(A0);\n  Serial.println(reading);\n\n  delay(200);\n}',
      solution: 'void setup() {\n  pinMode(9, OUTPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int reading = analogRead(A0);\n  Serial.println(reading);\n\n  if (reading > 700) {\n    digitalWrite(9, HIGH);\n  } else {\n    digitalWrite(9, LOW);\n  }\n\n  delay(200);\n}',
      hint: 'Compare with `if (reading > 700)`, then use `digitalWrite` in both the if and the else.',
      tests: [
        { pin: 9, analog: { 14: 850 }, at: [[500, 255]], say: 'With a reading of 850, the LED should be on.' },
        { pin: 9, analog: { 14: 700 }, at: [[500, 0]], say: 'With a reading of exactly 700, the LED should be off.' },
        { pin: 9, analog: { 14: 300 }, at: [[500, 0]], has: '300', say: 'With a reading of 300, the LED should be off and 300 should be printed.' },
      ],
      well: 'Turn the knob past about 68% and watch it switch. Swap the knob for a light sensor and you have a night light.',
    },
  },
  millis: {
    lang: 'cpp',
    exercise: {
      task: ['This blink spends all its time waiting. Rewrite `loop()` so the LED still changes every 300 ms, with no `delay()` at all.', 'Use `last` to remember when the LED last changed, and `on` to remember whether it is lit.'],
      led: true,
      starter: 'unsigned long last = 0;\nbool on = false;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(300);\n  digitalWrite(13, LOW);\n  delay(300);\n}',
      solution: 'unsigned long last = 0;\nbool on = false;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  if (millis() - last >= 300) {\n    last = millis();\n    on = !on;\n    digitalWrite(13, on);\n  }\n}',
      hint: 'Inside `if (millis() - last >= 300) { ... }` do three things: store the new time in `last`, flip `on` with `on = !on;`, and write it to the pin.',
      tests: [
        { code: /\bdelay\s*\(/, not: true, say: 'There is still a delay() in the sketch.' },
        { flashes: [300, 300, 300], say: 'The LED should stay on for 300 ms each time. Check that you store the new time in last whenever it changes.' },
      ],
      well: 'The LED looks the same, but now loop() is free to check a button thousands of times a second.',
    },
  },
  interrupts: {
    lang: 'cpp',
    exercise: {
      task: ['Each quick tap should switch the LED on or off. Run the sketch and tap: most taps are lost during `delay(1000)`.', 'Write a function called `onPress` that flips `on` and writes it to pin 13. Attach it to pin 2 in `setup()`, then remove the polling from `loop()`.'],
      rig: 'button',
      starter: 'volatile bool on = false;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n  pinMode(2, INPUT_PULLUP);\n}\n\nvoid loop() {\n  if (digitalRead(2) == LOW) {\n    on = !on;\n    digitalWrite(13, on);\n  }\n  delay(1000);  // busy with something slow\n}',
      solution: 'volatile bool on = false;\n\nvoid onPress() {\n  on = !on;\n  digitalWrite(13, on);\n}\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n  pinMode(2, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(2), onPress, FALLING);\n}\n\nvoid loop() {\n  delay(1000);  // busy with something slow\n}',
      hint: 'The line for setup() is `attachInterrupt(digitalPinToInterrupt(2), onPress, FALLING);`. Write `onPress` without brackets there.',
      tests: [
        { code: /attachInterrupt\s*\(/, say: 'Nothing is attached to pin 2 yet. Use attachInterrupt in setup().' },
        { code: /delay\s*\(\s*1000\s*\)/, say: 'Keep the delay(1000) in loop(). The point is to catch taps in spite of it.' },
        { held: [[500, 600], [1700, 1800]], at: [[300, 0], [1600, 255], [2900, 0]], say: 'One quick tap should switch the LED on, and the next should switch it off. Use FALLING so it runs once per press.' },
      ],
      well: 'Tap as fast as you like. The slow loop() no longer matters.',
    },
  },
  'python-gpio': {
    lang: 'python',
    exercise: {
      task: ['Run the script. The LED blinks and ignores the button.', 'Change the loop so the LED is lit only while the button is held. `button.is_pressed` is True while it’s down.'],
      rig: 'pi',
      starter: 'from gpiozero import LED, Button\nfrom time import sleep\n\nled = LED(17)\nbutton = Button(2)\n\nwhile True:\n    led.on()\n    sleep(0.5)\n    led.off()\n    sleep(0.5)',
      solution: 'from gpiozero import LED, Button\nfrom time import sleep\n\nled = LED(17)\nbutton = Button(2)\n\nwhile True:\n    if button.is_pressed:\n        led.on()\n    else:\n        led.off()\n    sleep(0.05)',
      hint: 'Put `if button.is_pressed:` first inside the loop, with `led.on()` indented under it. Then add `else:` with `led.off()`. Finish with a short sleep.',
      tests: [{ pin: 17, held: [[500, 1500]], at: [[300, 0], [1200, 255], [1900, 0]], say: 'The LED should be off, light while the button is held, then go off when you let go.' }],
      well: 'gpiozero already switched on the button’s pull-up and turned “LOW” into “pressed” for you.',
    },
  },
  binary: {
    lang: 'cpp',
    exercise: {
      task: ['`pattern` controls eight lights. Switch **bit 3 on** and **bit 0 off**, and leave every other bit as it was.', 'It must work for any starting pattern, so don’t just write in the answer.'],
      starter: 'byte pattern = 0b00000101;\n\nvoid setup() {\n  Serial.begin(9600);\n  // change pattern here\n\n  Serial.println(pattern);\n}\n\nvoid loop() {\n}',
      solution: 'byte pattern = 0b00000101;\n\nvoid setup() {\n  Serial.begin(9600);\n  pattern = pattern | 0b1000;\n  pattern = pattern & ~0b0001;\n\n  Serial.println(pattern);\n}\n\nvoid loop() {\n}',
      hint: '`|` with a 1 switches a bit on. `& ~` with a 1 switches it off. You need one line of each.',
      tests: [
        { out: '12', say: '0b00000101 should become 0b00001100, which is 12.' },
        { vars: { pattern: '0b00000000' }, out: '8', say: 'Only bit 3 should be on, which is 8.' },
        { vars: { pattern: '0b11111111' }, out: '254', say: 'Every bit except bit 0 should be on, which is 254.' },
        { vars: { pattern: '0b00001000' }, out: '8', say: 'Bit 3 was on already and should stay on.' },
      ],
      well: 'You’ll use this whenever one byte controls several things, such as a shift register.',
    },
  },
  'logic-gates': {
    lang: 'cpp',
    exercise: {
      task: ['Finish the night light. Print `ON` when it’s dark **and** someone is moving **and** it hasn’t been switched off. Otherwise print `OFF`.', 'Replace `true` in the if with one condition that uses all three variables.'],
      starter: 'bool dark = true;\nbool moving = false;\nbool switchedOff = false;\n\nvoid setup() {\n  Serial.begin(9600);\n  if (true) {\n    Serial.println("ON");\n  } else {\n    Serial.println("OFF");\n  }\n}\n\nvoid loop() {\n}',
      solution: 'bool dark = true;\nbool moving = false;\nbool switchedOff = false;\n\nvoid setup() {\n  Serial.begin(9600);\n  if (dark && moving && !switchedOff) {\n    Serial.println("ON");\n  } else {\n    Serial.println("OFF");\n  }\n}\n\nvoid loop() {\n}',
      hint: 'Join them with `&&`, and put `!` in front of the one that must be false.',
      tests: [
        { vars: { dark: 'true', moving: 'true', switchedOff: 'false' }, out: 'ON', say: 'All three conditions are met, so the light should be on.' },
        { vars: { dark: 'true', moving: 'false', switchedOff: 'false' }, out: 'OFF', say: 'Nobody is moving.' },
        { vars: { dark: 'false', moving: 'true', switchedOff: 'false' }, out: 'OFF', say: 'It’s daylight.' },
        { vars: { dark: 'true', moving: 'true', switchedOff: 'true' }, out: 'OFF', say: 'Someone has switched the light off.' },
      ],
      well: 'That one line is an AND gate with three inputs and a NOT gate on one of them.',
    },
  },
  'digital-filters': {
    lang: 'cpp',
    exercise: {
      task: ['Run the sketch. It prints ten readings from a tank that’s steady at about 40 cm.', 'Before the loop, start a `float level` at the first reading.', 'In the loop, move `level` a fifth (`0.2`) of the way towards each reading, and print `level` instead of the reading.'],
      starter: 'int readings[] = {40, 43, 38, 41, 36, 44, 40, 39, 42, 37};\n\nvoid setup() {\n  Serial.begin(9600);\n\n  for (int i = 0; i < 10; i++) {\n    Serial.println(readings[i]);\n  }\n}\n\nvoid loop() {\n}',
      solution: 'int readings[] = {40, 43, 38, 41, 36, 44, 40, 39, 42, 37};\n\nvoid setup() {\n  Serial.begin(9600);\n\n  float level = readings[0];\n  for (int i = 0; i < 10; i++) {\n    level += 0.2 * (readings[i] - level);\n    Serial.println(level);\n  }\n}\n\nvoid loop() {\n}',
      hint: '`level += 0.2 * (readings[i] - level);` moves it a fifth of the way. Declare `float level = readings[0];` above the loop.',
      tests: [
        { out: '40.00\n40.60\n40.08\n40.26\n39.41\n40.33\n40.26\n40.01\n40.41\n39.73', say: 'The first lines should be 40.00, 40.60 and 40.08. Update level first, then print it.' },
        { vars: { readings: '{10, 20, 20, 20, 20, 20, 20, 20, 20, 20}' }, has: '12.00', say: 'After a jump from 10 to 20, the first step should only reach 12. Start level at the first reading.' },
      ],
      well: 'The readings jump by 8 and the filtered level by less than 2, all from one line of code.',
    },
  },
}
