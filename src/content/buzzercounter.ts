import type { Step } from './blink'

export const BUZZER_COUNTER_ID = 'buzzer-counter'

export const BUZZER_COUNTER_SKETCH = `// Count button presses on a 7-segment display, with a beep
const int buttonPin = 2;
const int buzzerPin = 12;
const int segPins[7] = {3, 4, 5, 6, 7, 8, 9};  // segments a to g

// Which segments light for each digit. Bit 0 is segment a, bit 6 is g.
const byte digits[10] = {
  0b0111111,  // 0
  0b0000110,  // 1
  0b1011011,  // 2
  0b1001111,  // 3
  0b1100110,  // 4
  0b1101101,  // 5
  0b1111101,  // 6
  0b0000111,  // 7
  0b1111111,  // 8
  0b1101111   // 9
};

int count = 0;

// Light the segments for one digit
void show(int n) {
  for (int s = 0; s < 7; s++) {
    digitalWrite(segPins[s], bitRead(digits[n], s));
  }
}

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  for (int s = 0; s < 7; s++) {
    pinMode(segPins[s], OUTPUT);
  }
  show(count);
}

void loop() {
  if (digitalRead(buttonPin) == LOW) {
    count = count + 1;
    if (count > 9) {
      count = 0;
    }
    show(count);
    tone(buzzerPin, 880, 100);  // 880 Hz for 100 ms
    delay(300);                 // so one press counts once
  }
}
`

export const BUZZER_COUNTER_STEPS: Step[] = [
  {
    title: 'Seven LEDs in one package',
    body: 'A 7-segment display is seven bar-shaped LEDs, named a to g, going clockwise from the top with g in the middle. Light the right ones and you get any digit from 0 to 9. In a common-cathode display all seven short legs are joined to one COM pin, which goes to GND.',
    buildBody: 'You need a common-cathode 7-segment display (such as a 5161AS), a push button, a piezo buzzer, a 220 Ω resistor and about 12 jumper wires. Push the display across the middle gap of the breadboard with its decimal point at the bottom right.',
    tip: 'If nothing lights on your display, it may be common-anode. Then COM goes to 5V and every segment lights when its pin is LOW.',
  },
  {
    title: 'Wire the display',
    body: 'Segments a to g go to pins 3 to 9. The COM pin goes to GND through one 220 Ω resistor. That is the quick way: an 8 looks a little dimmer than a 1 because seven segments share that resistor. For even brightness, give each segment its own resistor instead.',
    buildBody: 'Top pins left to right are g, f, COM, a, b. Bottom pins are e, d, COM, c, dp. Wire a→3, b→4, c→5, d→6, e→7, f→8, g→9. Put the 220 Ω resistor from either COM pin to the ground rail.',
  },
  {
    title: 'Digits as binary patterns',
    body: 'The digits list stores each digit as a 7-bit number: one bit per segment. 0b0000110 has only bits 1 and 2 set, so only segments b and c light, which draws a 1. show() uses bitRead(pattern, s) to pick out bit s and write it to segment s.',
    tip: 'A list (array) is written with square brackets: segPins[0] is the first item, segPins[6] the last.',
  },
  {
    title: 'Count and beep',
    body: 'Press Run, then press the button a few times. Each press adds one, wraps from 9 back to 0, and plays a short beep with tone(pin, frequency, duration). The piezo clicks back and forth 880 times a second, which you hear as a high A.',
    buildBody: 'Upload the sketch. The display shows 0. Each press counts up and beeps. The piezo’s + leg goes to pin 12 and its other leg to GND.',
  },
  {
    title: 'Challenge: rising pitch',
    body: 'Make the beep higher as the count goes up, so you can hear the number. Use the count in the frequency, for example tone(buzzerPin, 440 + count * 110, 100);.',
    tip: 'Human hearing goes from about 20 Hz to 20,000 Hz. Piezo buzzers are loudest between about 2,000 and 4,000 Hz.',
  },
]
