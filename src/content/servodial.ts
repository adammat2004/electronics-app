import type { Step } from './blink'

export const SERVO_ID = 'servo-dial'

export const SERVO_SKETCH = `// Servo dial: turn the knob and the servo follows
#include <Servo.h>

Servo dial;
const int potPin = A0;

void setup() {
  dial.attach(9);        // servo signal wire on pin 9
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(potPin);             // 0 to 1023
  int angle = map(reading, 0, 1023, 0, 180);    // 0 to 180 degrees
  dial.write(angle);
  Serial.println(angle);
  delay(50);
}
`

export const SERVO_STEPS: Step[] = [
  {
    title: 'Meet the servo',
    body: 'A servo is a motor with a gearbox and a position sensor inside. You don’t switch it on and off: you tell it an angle, from 0 to 180 degrees, and it turns there and holds. Its three wires are brown (GND), red (+5 V) and orange (signal).',
    tip: 'Inside, the servo reads a pulse every 20 ms. A 1 ms pulse means 0°, 2 ms means 180°. The Servo library makes those pulses for you.',
  },
  {
    title: 'Wire it up',
    body: 'The potentiometer is wired as in the Dimmer project: ends to 5V and GND, middle to A0. The servo’s connector sits in three columns: brown goes to the − rail, red to the + rail, and an orange wire joins its signal to pin 9.',
    buildBody: 'Push three male-to-male jumper wires into the servo’s connector. Brown to GND, red to 5V, orange to pin 9. Wire the pot like the Dimmer: ends to 5V and GND, middle to A0.',
    buildTip: 'A servo can draw a lot of current when it starts moving. If your Arduino resets, power the servo from a separate 5 V supply (and join the grounds).',
    theoryLink: true,
  },
  {
    title: 'Read the sketch',
    body: '#include <Servo.h> loads the Servo library, and Servo dial; makes a servo called dial. dial.attach(9) says which pin it’s on. In loop(), map() turns the 0–1023 reading into 0–180 degrees and dial.write(angle) moves the servo.',
  },
  {
    title: 'Run it',
    body: 'Press Run and drag the knob slider. The servo horn swings to match, and the Serial monitor shows the angle.',
    buildBody: 'Upload the sketch and turn the knob. The servo should follow it smoothly. Open the Serial Monitor to see the angle.',
    buildTip: 'Servo jitters or buzzes at the ends? Change the map to 10, 170: cheap servos can’t quite reach 0 and 180.',
  },
  {
    title: 'Make it your own',
    body: 'Make a sweep: replace the code in loop() with for (int a = 0; a <= 180; a += 2) { dial.write(a); delay(15); }. Or turn the servo into a gauge by mapping the TMP36 temperature to an angle.',
  },
]
