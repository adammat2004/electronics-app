import type { Step } from './blink'

export const FADER_ID = 'fader'

export const FADER_SKETCH = `// Fade an LED up and down with PWM
const int ledPin = 9;   // a ~ pin, so it can do PWM

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  for (int b = 0; b <= 255; b += 5) {    // get brighter
    analogWrite(ledPin, b);
    delay(30);
  }
  for (int b = 255; b >= 0; b -= 5) {    // get dimmer
    analogWrite(ledPin, b);
    delay(30);
  }
}
`

export const FADER_STEPS: Step[] = [
  {
    title: 'Move the LED to pin 9',
    body: 'Same LED and resistor as Blink, but the wire now goes to pin 9 instead of 13. Pin 13 can only be fully on or off.',
    buildBody: 'Take your Blink circuit and move the wire from pin 13 to pin 9. Nothing else changes.',
  },
  {
    title: 'Why pin 9?',
    body: 'Look closely at the Uno: pins 3, 5, 6, 9, 10 and 11 have a ~ next to the number. Only those pins can do PWM, which is how analogWrite fakes in-between brightness.',
    theoryLink: true,
  },
  {
    title: 'Read the sketch',
    body: 'analogWrite(pin, value) sets brightness from 0 (off) to 255 (full). The first for loop counts b up from 0 to 255 in steps of 5; the second counts back down.',
    tip: 'for (start; keep going while…; change each time) is the shape of every for loop.',
  },
  {
    title: 'Run it',
    body: 'Press Run and watch the LED breathe in and out. The highlighted line jumps between analogWrite and delay as b changes.',
    buildBody: 'Upload the sketch. The LED should slowly brighten, then dim, over and over.',
    buildTip: 'LED just blinks instead of fading? Check the wire is on pin 9, not 8.',
  },
  {
    title: 'Make it your own',
    body: 'Change delay(30) to delay(5) for a fast pulse, or b += 5 to b += 51 for five visible steps. Then try ledPin = 13 and read the warning.',
    tip: 'Each full fade takes about (256 ÷ step) × delay milliseconds per direction.',
  },
]
