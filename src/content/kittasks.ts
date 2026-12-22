import { build, quiz, run, type StepTask } from './taskhelpers'
import { GAUGE_SKETCH, LAMP_SKETCH, PARKING_SKETCH, ROVER_SKETCH, SECURITY_SKETCH, TURNTABLE_SKETCH } from './kitsketches'

export const KIT_TASKS: Record<string, StepTask[]> = {
  'parking-sensor': [
    quiz('An echo takes 1160 µs. How far away is the object?', ['10 cm', '20 cm', '40 cm'], 1, '1160 ÷ 58 = 20 cm. The sound travelled 40 cm in total, there and back.'),
    build('Wire the sensor to 5V, pin 7 (TRIG), pin 6 (ECHO) and GND. Put the buzzer between pin 12 and GND.', ['A passive piezo buzzer works either way round.']),
    quiz('What does pulseIn() give back if no echo returns in time?', ['0', '400', 'It waits forever'], 0, 'A result of 0 means “no answer”, not “touching the sensor”. That’s why the sketch checks cm > 0.'),
    run('Drag the distance slider from far away to close and listen to the beeps speed up.'),
    {
      instructions: ['In loop(), switch warningLed on when cm is above 0 and below 10. Switch it off otherwise.', 'Press Run and slide the distance below 10 cm.'],
      task: { kind: 'code', checks: [
        { re: /digitalWrite\s*\(\s*(warningLed|13|LED_BUILTIN)\s*,(?!\s*LOW)/, hint: 'Use digitalWrite(warningLed, …) to switch the light on.' },
        { re: /cm\s*<=?\s*10\b/, hint: 'Compare the distance with 10: cm < 10.' },
      ] },
      hints: ['An if and else works: if (cm > 0 && cm < 10) { … } else { … }', 'Or do it in one line: digitalWrite(warningLed, cm > 0 && cm < 10);'],
      solution: PARKING_SKETCH.replace('  if (cm > 0 && cm < 100) {', '  digitalWrite(warningLed, cm > 0 && cm < 10);\n\n  if (cm > 0 && cm < 100) {'),
    },
  ],
  'security-light': [
    quiz('What connects the Arduino’s circuit to the lamp’s circuit inside a relay?', ['A wire', 'Only magnetism', 'A resistor'], 1, 'The coil’s magnetic field moves the contact. No current passes between the two circuits, which keeps the lamp’s voltage away from the Arduino.'),
    build('Wire the PIR to pin 2 and the relay module to pin 7, both on 5V and GND. Then make the light sensor divider: 5V → sensor → A0 → 10 kΩ → GND.', ['The light sensor and the 10 kΩ resistor meet at A0.']),
    quiz('Someone moves at 1.0 s and again at 2.5 s. When does the 2-second timer switch the lamp off?', ['3.0 s', '4.5 s', '5.0 s'], 1, 'Each movement saves a new time, so the 2 seconds count from the last one: 2.5 + 2 = 4.5 s.'),
    run('Tick “Someone is walking past” to switch the lamp on. Untick it and wait for the lamp to go off.'),
    {
      instructions: ['Only react to motion when light is below 400.', 'Press Run. Walk past in the dark, then again with the light level turned up.'],
      task: { kind: 'code', checks: [
        { re: /\blight\s*<=?\s*400\b|\b400\s*>=?\s*light\b/, hint: 'Compare the light reading with 400: light < 400.' },
      ] },
      hints: ['Join two conditions with && so both have to be true.', 'Change the first if to: if (digitalRead(pirPin) == HIGH && light < 400) {'],
      solution: SECURITY_SKETCH.replace('if (digitalRead(pirPin) == HIGH) {', 'if (digitalRead(pirPin) == HIGH && light < 400) {'),
    },
  ],
  turntable: [
    quiz('How does a sketch know where a stepper motor is pointing?', ['The motor reports its angle', 'It counts the steps it has sent', 'It measures the current'], 1, 'Each pulse is one step, so counting pulses gives the position, as long as the motor never slips.'),
    quiz('A full turn is 2048 steps. How many steps apart are 8 stops?', ['128', '256', '512'], 1, '2048 ÷ 8 = 256 steps, which is 45°.'),
    quiz('Your motor hums but won’t turn. What do you check first?', ['The pin order in the sketch', 'The serial speed', 'The camera'], 0, 'With the coils in the wrong order the pulls cancel out. This motor needs IN1, IN3, IN2, IN4.'),
    run('Watch the table stop for each photo.'),
    {
      instructions: ['After the for loop, turn one full circle backwards.', 'Press Run and wait for the eighth photo.'],
      task: { kind: 'code', checks: [
        { re: /motor\.step\s*\(\s*-\s*(stepsPerTurn|2048)\s*\)/, hint: 'A negative number turns it backwards: motor.step(-stepsPerTurn);' },
      ] },
      hints: ['Add the line after the } that closes the for loop, but before the } that closes loop().'],
      solution: TURNTABLE_SKETCH.replace('    motor.step(stepsPerTurn / stops);\n  }\n', '    motor.step(stepsPerTurn / stops);\n  }\n  motor.step(-stepsPerTurn);  // unwind the cable\n'),
    },
  ],
  rover: [
    quiz('The left wheel goes forwards and the right wheel goes backwards. What does the rover do?', ['Drives straight', 'Spins to the right on the spot', 'Spins to the left on the spot'], 1, 'The left side pushes ahead while the right side pulls back, so the nose swings right.'),
    quiz('AIN1 is HIGH, AIN2 is LOW and PWMA gets analogWrite 128. What does the left motor do?', ['Full speed backwards', 'About half power forwards', 'Nothing'], 1, 'The two IN pins choose the direction and the PWM pin sets the power. 128 out of 255 is about half.'),
    quiz('What does drive(-150, -150) do?', ['Reverses in a straight line', 'Stops', 'Turns left'], 0, 'Both sides are negative, so both motors run backwards at the same speed.'),
    run('Watch the rover find its way round the room without touching anything.'),
    {
      instructions: ['After the stop, reverse with drive(-160, -160) for 300 ms. Then spin.', 'Press Run and watch it back away.'],
      task: { kind: 'code', checks: [
        { re: /drive\s*\(\s*-\s*\d+\s*,\s*-\s*\d+\s*\)\s*;\s*delay\s*\(/, hint: 'Reverse with two negative speeds, then wait: drive(-160, -160); delay(300);' },
      ] },
      hints: ['Put the two new lines between delay(200); and drive(160, -160);'],
      solution: ROVER_SKETCH.replace('    delay(200);\n', '    delay(200);\n    drive(-160, -160);  // back away\n    delay(300);\n'),
    },
  ],
  'oled-gauge': [
    quiz('Where is pixel (127, 0) on a 128 × 64 screen?', ['Top right', 'Bottom left', 'Bottom right'], 0, 'x is 127, the last column. y is 0, the top row. y counts downwards.'),
    build('Wire the screen: GND, VCC to 5V, SCL to A5 and SDA to A4. Put the potentiometer’s middle leg on A0 and its ends on 5V and GND.'),
    quiz('You forget display.display(). What do you see?', ['Nothing new on the screen', 'Everything upside down', 'Only the text'], 0, 'The drawing stays in memory. Nothing reaches the screen until display() sends it.'),
    run('Move the knob and watch the number and bar follow.'),
    {
      instructions: ['When percent is above 80, print HIGH near the top right.', 'Press Run and turn the knob up.'],
      task: { kind: 'code', checks: [
        { re: /percent\s*>=?\s*80/, hint: 'Check the level with if (percent > 80).' },
        { re: /display\.print(ln)?\s*\(\s*"HIGH"/, hint: 'Print the word with display.print("HIGH");' },
      ] },
      hints: ['Set the text size back to 1 and move the cursor first: display.setCursor(100, 0);', 'Put your code just before display.display();'],
      solution: GAUGE_SKETCH.replace('  display.display();  ', '  if (percent > 80) {\n    display.setTextSize(1);\n    display.setCursor(100, 0);\n    display.print("HIGH");\n  }\n\n  display.display();  '),
    },
  ],
  'wifi-lamp': [
    quiz('Your sensor outputs 5 V. Can it go straight to an ESP32 pin?', ['Yes', 'No, the pins only take 3.3 V'], 1, '5 V can damage the chip. Use a voltage divider or a level shifter.'),
    quiz('Why is the TMP36 on GPIO 34 and not GPIO 26?', ['GPIO 26 can’t read a voltage while Wi-Fi is on', 'GPIO 34 is faster', 'The wire is shorter'], 0, 'GPIO 26 shares its voltage reader with the radio. GPIO 34 doesn’t.'),
    quiz('A browser asks for /on. What happens on the board?', ['setup() runs again', 'turnOn() runs and sends a page back', 'Nothing until the next restart'], 1, 'handleClient() sees the request, finds the function you set for /on and runs it.'),
    { ...run('Wait for the page to load, then use its link to turn the lamp on and off.'), hints: ['The page appears in the browser below the circuit. Click “Turn on”.', 'You can also type /on in the address bar and press Refresh.'] },
    {
      instructions: ['Write a function called showTemp() that sends the temperature as "text/plain".', 'Add it in setup() for the address "/temp".', 'Press Run, then open /temp in the browser below.'],
      task: { kind: 'code', checks: [
        { re: /server\.on\s*\(\s*"\/temp"/, hint: 'Add a line in setup(): server.on("/temp", showTemp);' },
        { re: /"text\/plain"/, hint: 'Send it as plain text: server.send(200, "text/plain", …);' },
      ] },
      hints: ['server.send() needs text. String(readTemperature(), 1) turns the number into text with one decimal.', 'void showTemp() { server.send(200, "text/plain", String(readTemperature(), 1)); }'],
      solution: LAMP_SKETCH.replace('void setup() {', 'void showTemp() {\n  server.send(200, "text/plain", String(readTemperature(), 1));\n}\n\nvoid setup() {').replace('  server.begin();', '  server.on("/temp", showTemp);\n  server.begin();'),
    },
  ],
}
