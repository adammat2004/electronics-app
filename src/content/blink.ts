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
}

export const BLINK_STEPS: Step[] = [
  {
    title: 'Meet the LED',
    body: 'You’ll program an Arduino Uno to blink a tiny light called an LED. Current enters its long leg (the anode, +) and leaves its short leg (the cathode, −). Find both in the close-up.',
    buildBody: 'Gather an Arduino Uno, USB cable, breadboard, red LED, 220 Ω resistor and three jumper wires. Find the long leg of the LED (the anode, +) and the short leg (the cathode, −).',
    tip: 'On a standard round LED with trimmed legs, look for a flat spot on the rim next to the cathode. Check the part’s datasheet if unsure.',
  },
  {
    title: 'Limit the current',
    body: 'The Uno supplies about 5 volts. The red LED drops about 2 V, leaving 3 V across the resistor. Ohm’s law gives current in amps when you divide those 3 volts by resistance in ohms (Ω). Try each value on the meter.',
    buildBody: 'Find a 220 Ω resistor with red, red, brown and gold bands. With 5 V from the board and about 2 V across the red LED, the remaining 3 V divided by 220 Ω gives about 14 mA.',
    tip: 'One amp (A) is 1,000 milliamps (mA). A large resistor reduces current. A very small one could damage the LED or pin.',
  },
  {
    title: 'Wire it up',
    body: 'The breadboard joins the five holes a–e in each numbered column. Use these strips to connect parts without soldering. Follow the marked holes or use the placement buttons.',
    buildBody: 'With USB unplugged, wire pin 13 to a2. Put the resistor in c2 and c6. Put the LED’s long leg in e6 and short leg in e7. Connect a7 to the top − rail and that rail to GND.',
    tip: 'Trace the loop from pin 13 through the resistor and LED back to ground (GND). Disconnect power before correcting a reversed LED.',
  },
  {
    title: 'Read the sketch',
    body: 'An Arduino program is called a sketch. setup() runs once to set pin 13 as an output. loop() repeats the same four actions. Set the pin HIGH (on), wait, set it LOW (off), then wait again. delay() counts milliseconds, with 1,000 in a second.',
  },
  {
    title: 'Run it',
    body: 'The highlighted line in the code shows what the board is doing. Look for the two pauses in loop() and compare each one with the LED.',
    buildBody: 'Plug in the USB cable. Choose Arduino Uno and its port in the Arduino IDE. Paste the sketch and click Upload. Check for one second on, then one second off.',
    buildTip: 'If it stays dark, unplug USB and check polarity. The resistor and the long LED leg should share a breadboard strip.',
  },
  {
    title: 'Change the speed',
    body: 'Both pauses control the length of one blink. At 1,000 ms on and 1,000 ms off the cycle takes two seconds. Try 200 ms for each and predict how many times it will blink in two seconds.',
    buildBody: 'Shorten both pauses. Upload the new sketch and time five flashes. With two 200 ms pauses, five cycles take two seconds.',
    tip: 'Keep both numbers above zero. Very short flashes can appear continuous to your eyes.',
  },
]
