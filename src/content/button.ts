import type { Step } from './blink'

export const BUTTON_ID = 'button-led'

export const BUTTON_SKETCH = `// Light the LED while the button is held
const int buttonPin = 2;
const int ledPin = 13;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);  // HIGH until pressed
  pinMode(ledPin, OUTPUT);
}

void loop() {
  int state = digitalRead(buttonPin);
  if (state == LOW) {        // pressed: pin 2 joined to GND
    digitalWrite(ledPin, HIGH);
  } else {
    digitalWrite(ledPin, LOW);
  }
}
`

export const BUTTON_STEPS: Step[] = [
  {
    title: 'Start from Blink',
    body: 'Keep the LED and resistor from Blink an LED on pin 13. This project adds a push button so you decide when the LED is on.',
    buildBody: 'Keep the LED and 220 Ω resistor wired to pin 13 from Blink an LED. You also need a push button and two more jumper wires.',
  },
  {
    title: 'Place the button',
    body: 'The button sits across the middle channel with legs in columns 14 and 16. Pressing it joins column 14 to column 16.',
    buildBody: 'Push the button into the board across the middle channel, legs in columns 14 and 16. If it doesn’t sit flat, turn it 90°.',
    tip: 'Buttons have four legs but only two sides. Legs facing each other across the channel are always joined.',
  },
  {
    title: 'Wire pin 2 and ground',
    body: 'A blue wire joins pin 2 to column 14. A short black wire joins column 16 to the ground rail. Now pressing the button connects pin 2 to GND.',
    buildBody: 'Connect pin 2 to column 14 with one wire, and column 16 to the − rail with another. Pressing the button now joins pin 2 to GND.',
  },
  {
    title: 'Read the sketch',
    body: 'INPUT_PULLUP turns on a resistor inside the Arduino that holds pin 2 HIGH. Pressing the button pulls it LOW. So the code turns the LED on when it reads LOW.',
    theoryLink: true,
  },
  {
    title: 'Run it and press',
    body: 'Press Run, then hold the button: click and hold it in the picture, or use the Hold button below. The LED should light only while you hold it.',
    buildBody: 'Upload the sketch and press the button on your breadboard. The LED should light only while you hold it.',
    buildTip: 'LED stays on? Check the button is across the channel. LED never lights? Check the wire goes to pin 2, not pin 3.',
  },
  {
    title: 'Make it a switch',
    body: 'Challenge: swap HIGH and LOW inside the if, so the LED is on until you press. Then try reading the button with plain INPUT instead of INPUT_PULLUP and see what happens.',
    tip: 'With plain INPUT the pin floats when the button is up, so it reads random values. That is exactly why pull-up resistors exist.',
  },
]
