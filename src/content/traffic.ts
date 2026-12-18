import type { Step } from './blink'

export const TRAFFIC_ID = 'traffic-light'

export const TRAFFIC_SKETCH = `// A traffic light: green, amber, red, repeat
const int red = 12;
const int amber = 11;
const int green = 10;

void setup() {
  pinMode(red, OUTPUT);
  pinMode(amber, OUTPUT);
  pinMode(green, OUTPUT);
}

void loop() {
  digitalWrite(green, HIGH);   // go
  delay(3000);
  digitalWrite(green, LOW);

  digitalWrite(amber, HIGH);   // stop if you safely can
  delay(1000);
  digitalWrite(amber, LOW);

  digitalWrite(red, HIGH);     // stop
  delay(3000);
  digitalWrite(red, LOW);
}
`

export const TRAFFIC_STEPS: Step[] = [
  {
    title: 'Three LEDs, three pins',
    body: 'Each LED gets its own pin and its own 220 Ω resistor: red on pin 12, amber on 11, green on 10. Each one is a copy of the Blink circuit.',
    buildBody: 'You need red, yellow and green LEDs, three 220 Ω resistors and seven jumper wires. Build three copies of the Blink circuit side by side.',
    tip: 'Every LED needs its own resistor. Sharing one makes them fight over the current.',
  },
  {
    title: 'Wire them up',
    body: 'Each LED sits in its own group of columns (2–7, 9–14, 16–21) so nothing touches by accident. Every short leg goes to the ground rail.',
    buildBody: 'Use columns 2–7 for red, 9–14 for amber and 16–21 for green, leaving a gap between groups. Connect each short leg to the − rail, then wire that rail to Arduino GND.',
  },
  {
    title: 'Name your pins',
    body: 'The sketch starts with const int red = 12; and so on. Names make the code read like the real thing: digitalWrite(green, HIGH) instead of digitalWrite(10, HIGH).',
  },
  {
    title: 'Run the sequence',
    body: 'Press Run. Green for 3 seconds, amber for 1, red for 3, then round again. Follow the highlighted line to see why each light comes on.',
    buildBody: 'Upload the sketch and watch the sequence: green, amber, red, repeat.',
  },
  {
    title: 'Challenge: red and amber',
    body: 'In some countries red and amber show together before green. Add digitalWrite(amber, HIGH); before the last delay, and turn both off after it.',
    tip: 'Later you can add a push button for a pedestrian crossing, using what you learned in Button-controlled LED.',
  },
]
