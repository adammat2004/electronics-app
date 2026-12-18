import type { Step } from './blink'

export const SHIFT_ID = 'shift-register'

export const SHIFT_SKETCH = `// Eight LEDs from three pins with a 74HC595 shift register
const int dataPin = 11;   // DS: the next bit
const int clockPin = 12;  // SH_CP: shift the bits along
const int latchPin = 8;   // ST_CP: copy them to the LEDs

void setup() {
  pinMode(dataPin, OUTPUT);
  pinMode(clockPin, OUTPUT);
  pinMode(latchPin, OUTPUT);
}

// Send one byte: each bit lights one LED
void show(byte pattern) {
  digitalWrite(latchPin, LOW);
  shiftOut(dataPin, clockPin, MSBFIRST, pattern);
  digitalWrite(latchPin, HIGH);
}

void loop() {
  for (int n = 0; n < 256; n++) {
    show(n);      // count from 0 to 255 in binary
    delay(250);
  }
}
`

export const SHIFT_STEPS: Step[] = [
  {
    title: 'Running out of pins',
    body: 'An Uno has 14 digital pins. Eight LEDs, a display and a few buttons use them up fast. A 74HC595 shift register takes 8 bits one at a time over 3 wires, then switches 8 outputs (Q0 to Q7) all at once. You can chain more of them on the same 3 pins.',
    buildBody: 'You need a 74HC595, eight LEDs, eight 1 kΩ resistors and about 20 jumper wires. Push the chip across the middle gap with its notch on the left.',
  },
  {
    title: 'Wire the chip',
    body: 'With the notch on the left, pin 1 is bottom left and pins count anticlockwise. VCC (16) and MR (10) go to 5V, GND (8) and OE (13) go to GND. DS (14) is data from pin 11, SH_CP (11) is the clock from pin 12, ST_CP (12) is the latch from pin 8. Q0 to Q7 each drive an LED through a 1 kΩ resistor.',
    buildBody: 'Top row from the notch: VCC, Q0, DS, OE, ST_CP, SH_CP, MR, Q7′. Bottom row: Q1–Q7, GND. Wire each Q pin to an LED’s long leg, and each short leg through 1 kΩ to the ground rail.',
    tip: '1 kΩ keeps each LED at about 3 mA. The whole chip shouldn’t supply more than about 70 mA, so eight LEDs at 15 mA each would be too much.',
  },
  {
    title: 'Shift, then latch',
    body: 'shiftOut() puts each bit on the data pin and pulses the clock, so the bits march into the chip one by one. The LEDs don’t change yet. When the latch pin goes HIGH, the chip copies all 8 bits to its outputs in one go, so you never see a half-sent pattern.',
  },
  {
    title: 'Count in binary',
    body: 'Press Run. show(n) sends the number n, and each LED shows one bit: Q0 is worth 1, Q1 is 2, Q2 is 4, all the way to Q7 = 128. Watch the right-hand LEDs flicker fastest, just like the ones column in normal counting.',
    buildBody: 'Upload the sketch and watch the LEDs count from 0 to 255. If the order looks backwards, your LEDs are wired Q7 first. Swap MSBFIRST for LSBFIRST.',
  },
  {
    title: 'Challenge: light chaser',
    body: 'Make a single light run along the row. 1 << i means “1 moved left i places”: 1, 2, 4, 8… so show(1 << i) lights only LED i. Change the loop to go from 0 to 7 and show(1 << i) each time.',
  },
]
