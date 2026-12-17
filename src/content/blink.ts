export const BLINK_ID = 'blink-led'

export const BLINK_SKETCH = `// Blink an LED on pin 13
const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, HIGH);  // LED on
  delay(1000);                 // wait 1 second
  digitalWrite(ledPin, LOW);   // LED off
  delay(1000);
}
`

export interface Step {
  title: string
  body: string
  buildBody?: string // replaces body in build-for-real mode
  tip?: string
  buildTip?: string
  theoryLink?: boolean
}

export const BLINK_STEPS: Step[] = [
  {
    title: 'Meet the parts',
    body: 'You need an Arduino Uno, a breadboard, a red LED, a 220 Ω resistor and two jumper wires. The LED has a long leg (anode, +) and a short leg (cathode, −).',
    tip: 'Not sure which part is which? Parts & glossary has a description of each one.',
  },
  {
    title: 'Pick the resistor',
    body: 'From Ohm’s law: (5 V − 2 V) ÷ 0.02 A = 150 Ω. A 220 Ω resistor is the nearest common size above that, so the LED stays safe.',
    buildBody: 'Find the 220 Ω resistor in your kit: its bands read red, red, brown (then gold). From Ohm’s law, (5 V − 2 V) ÷ 0.02 A = 150 Ω, so 220 Ω keeps the LED safe.',
    theoryLink: true,
  },
  {
    title: 'Wire it up',
    body: 'A red wire joins pin 13 to column 2. The resistor runs from column 2 to column 6, where the LED’s long leg sits. The LED’s short leg is in column 7, which a black wire joins to the ground (−) rail. A second black wire joins the rail to GND.',
    buildBody: 'Unplug the USB cable first. Match the diagram: pin 13 to column 2, resistor from column 2 to column 6, LED long leg in column 6 and short leg in column 7, column 7 to the − rail, and the − rail to GND.',
    tip: 'LED backwards? It just won’t light. Flip it round; no harm done.',
  },
  {
    title: 'Read the sketch',
    body: 'setup() runs once and makes pin 13 an output. loop() runs forever: switch the pin on, wait, switch it off, wait. delay() counts in milliseconds, so 1000 is one second.',
  },
  {
    title: 'Run it',
    body: 'Press Run. The LED should blink on for one second, then off for one second. The highlighted line in the code shows what the board is doing right now.',
    buildBody: 'Plug in the USB cable, open the Arduino IDE, pick Tools › Board › Arduino Uno and the right port, paste the sketch and click Upload. Within a few seconds the LED should blink once a second.',
    buildTip: 'Nothing happening? Check the LED direction and that the resistor and LED leg share a breadboard row.',
  },
  {
    title: 'Change the speed',
    body: 'Edit both delay() numbers in the code and press Run again. Smaller numbers blink faster. How small can you go before it looks always on?',
    buildBody: 'Change both delay() numbers, then upload again. Smaller numbers blink faster. How small can you go before it looks always on?',
    tip: 'That effect is called persistence of vision. It is how PWM dimming works in Level 2.',
  },
]
