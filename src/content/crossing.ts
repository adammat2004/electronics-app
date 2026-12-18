import type { Step } from './blink'

export const CROSSING_ID = 'crossing'

export const CROSSING_SKETCH = `// Pedestrian crossing: a traffic light that listens while it waits
const int red = 12;
const int amber = 11;
const int green = 10;
const int buttonPin = 2;

// The states the crossing can be in
const int GREEN = 0;
const int AMBER = 1;
const int RED = 2;

int state = GREEN;
unsigned long changedAt = 0;  // when the current light came on
bool waiting = false;         // true once someone presses WAIT

void lights(int r, int a, int g) {
  digitalWrite(red, r);
  digitalWrite(amber, a);
  digitalWrite(green, g);
}

void setup() {
  pinMode(red, OUTPUT);
  pinMode(amber, OUTPUT);
  pinMode(green, OUTPUT);
  pinMode(buttonPin, INPUT_PULLUP);
  lights(LOW, LOW, HIGH);
}

void loop() {
  unsigned long now = millis();

  // 1. Check the button on every pass: no delay() means we never miss it
  if (digitalRead(buttonPin) == LOW) {
    waiting = true;
  }

  // 2. Change state when enough time has passed
  if (state == GREEN && waiting && now - changedAt > 3000) {
    state = AMBER;
    changedAt = now;
    lights(LOW, HIGH, LOW);
  } else if (state == AMBER && now - changedAt > 1500) {
    state = RED;
    changedAt = now;
    waiting = false;
    lights(HIGH, LOW, LOW);
  } else if (state == RED && now - changedAt > 4000) {
    state = GREEN;
    changedAt = now;
    lights(LOW, LOW, HIGH);
  }
}
`

export const CROSSING_STEPS: Step[] = [
  {
    title: 'Why delay() is deaf',
    body: 'The traffic light sketch spends almost all its time inside delay(). While it waits, it can’t read anything, so a button press during a 3 second delay is simply missed. To listen and wait at the same time, stop waiting and start checking the clock.',
  },
  {
    title: 'Add a WAIT button',
    body: 'This is the traffic light circuit plus a push button on pin 2, wired to GND like in Button-controlled LED. INPUT_PULLUP keeps the pin HIGH until you press.',
    buildBody: 'Build the traffic light (red on 12, amber on 11, green on 10, each with a 220 Ω resistor), then add a push button across the gap at columns 24–26. Wire one side to pin 2 and the other to the ground rail.',
  },
  {
    title: 'Check the clock, don’t wait',
    body: 'millis() gives the milliseconds since the board started. Save it when a light changes (changedAt), then on every pass ask: has it been long enough? now - changedAt > 3000 is only true after 3 seconds, but loop() keeps running thousands of times a second, reading the button every time.',
    tip: 'Use unsigned long for times. An int runs out at 32,767, which is only 33 seconds of millis().',
  },
  {
    title: 'A state machine',
    body: 'The variable state remembers which light is showing: GREEN, AMBER or RED. Each pass, loop() only looks at the rule for the current state, and changes state when its condition is met. This pattern, a state machine, runs everything from washing machines to games.',
    tip: 'Real buttons bounce: one press makes several quick on-off flickers. Here it doesn’t matter, because waiting = true just stays true. When you count presses, ignore changes within about 50 ms of the last one. That is called debouncing.',
  },
  {
    title: 'Cross the road',
    body: 'Press Run. The light stays green until you press WAIT. Then it goes amber, red for the walkers, and back to green. Try pressing during red: nothing happens until green comes round again and 3 seconds have passed.',
    buildBody: 'Upload the sketch, press the button and watch the sequence. The press is caught straight away however long the light has been green.',
  },
  {
    title: 'Challenge: red and amber',
    body: 'In the UK and Ireland, red and amber show together before green. Add a fourth state, RED_AMBER = 3, between RED and GREEN that shows lights(HIGH, HIGH, LOW) for 1.5 seconds.',
  },
]
