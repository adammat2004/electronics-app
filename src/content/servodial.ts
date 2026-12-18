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
    tip: 'The Servo library sends a repeated pulse. Its width requests a position. The usable pulse widths and travel depend on your servo.',
  },
  {
    title: 'Wire it up',
    body: 'The potentiometer is wired as in the Dimmer project: ends to 5V and GND, middle to A0. The servo’s connector sits in three columns: brown goes to the − rail, red to the + rail, and an orange wire joins its signal to pin 9.',
    buildBody: 'With power off, connect the servo’s power leads to a separate regulated 5 V supply rated for its stall current. Join supply negative to Arduino GND. Connect the signal to D9. The dial’s ends go to Arduino 5 V and GND, its middle leg to A0.',
    buildTip: 'Keep the two positive supplies separate. Check wire colours against your servo’s datasheet and leave the arm clear.',
  },
  {
    title: 'Read the sketch',
    body: '#include <Servo.h> loads the Servo library, and Servo dial; makes a servo called dial. dial.attach(9) says which pin it’s on. In loop(), map() turns the 0–1023 reading into 0–180 degrees and dial.write(angle) moves the servo.',
  },
  {
    title: 'Run it',
    body: 'Press Run and drag the knob slider. The servo horn swings to match, and the Serial monitor shows the angle.',
    buildBody: 'Check your servo’s travel limits and narrow the map() range if needed. Start with the knob centred and the arm unloaded. Upload, apply servo power, then turn the dial slowly while watching the arm.',
    buildTip: 'Disconnect power if the servo binds or buzzes at a stop. Reduce the commanded travel before retrying.',
  },
  {
    title: 'Make it your own',
    body: 'Make a sweep: replace the code in loop() with for (int a = 0; a <= 180; a += 2) { dial.write(a); delay(15); }. Or turn the servo into a gauge by mapping the TMP36 temperature to an angle.',
  },
]
