import { follows, near, numbersIn, type Recording } from '../../sim/marker'
import { BLINK_SKETCH as BLINK } from '../blink'
import { BUTTON_SKETCH } from '../button'
import { BUZZER_COUNTER_SKETCH } from '../buzzercounter'
import { CROSSING_SKETCH } from '../crossing'
import { DIMMER_SKETCH } from '../dimmer'
import { FADER_SKETCH } from '../fader'
import { FAN_SKETCH } from '../fan'
import { NIGHT_SKETCH } from '../nightlight'
import { REACTION_SKETCH } from '../reaction'
import { SERVO_SKETCH } from '../servodial'
import { SHIFT_SKETCH } from '../shiftreg'
import { THERMO_SKETCH } from '../thermometer'
import { TRAFFIC_SKETCH } from '../traffic'
import { WEATHER_SKETCH } from '../weather'
import { BLANK_SKETCH, edit, type ProjectChallenges } from './types'

const LED = 13
const LIGHTS = [12, 11, 10] // red, amber, green

const DIGITS = [0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110, 0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111]
/** The digit on the 7-segment display, or -1 for a shape that isn't one. */
const digit = (r: Recording, t: number) =>
  DIGITS.indexOf([3, 4, 5, 6, 7, 8, 9].reduce((sum, pin, bit) => sum + (r.isOn(pin, t) ? 1 << bit : 0), 0))
const presses = (n: number, every = 800): [number, number][] => Array.from({ length: n }, (_, i) => [500 + i * every, 620 + i * every])
/** Does one list contain the other, in a row? */
const contains = (list: (string | number)[], part: (string | number)[]) => list.some((_, i) => part.every((x, k) => list[i + k] === x))
const count = (list: number[], value: number, within: number) => list.filter(x => near(x, value, within)).length

/** When a fade first gets to full, starts falling, and reaches the bottom. */
function fadeTimes(r: Recording) {
  const all = r.levels(9)
  const top = all.findIndex(x => x.v >= 250)
  if (top < 1) return null
  let bottom = top
  while (bottom > 0 && all[bottom - 1].v < all[bottom].v) bottom--
  const fall = all.findIndex((x, i) => i > top && x.v < 245)
  const end = all.findIndex((x, i) => i > top && x.v <= 5)
  if (fall < 0 || end < 0) return null
  return { up: all[top].t - all[bottom].t, hold: all[fall].t - all[top].t, down: all[end].t - all[fall].t }
}

export const ARDUINO_CHALLENGES: Record<string, ProjectChallenges> = {
  'blink-led': {
    first: [{
      name: 'Timed several blinks', ms: 6000,
      pass: r => { const p = r.pattern(LED); return p.length >= 4 && p.every(x => x < 1000) },
      say: 'Both the on time and the off time should be shorter than 1000 ms, and longer than 0.',
    }],
    more: [
      {
        title: 'Challenge: heartbeat',
        body: 'A heart beats twice, then rests. Copy that rhythm with the LED. Each flash is a digitalWrite, a delay, another digitalWrite and another delay.',
        instructions: ['Flash on for 100 ms, off for 100 ms, then on for 100 ms again.', 'Stay off for 700 ms, then let loop() start again.'],
        hints: ['You need four delays now: 100, 100, 100 and 700.', 'Copy the four lines in loop() and paste them below themselves. Then change the numbers.'],
        solution: edit(BLINK, ['  digitalWrite(ledPin, HIGH);  // LED on\n  delay(1000);                 // wait 1 second\n  digitalWrite(ledPin, LOW);   // LED off\n  delay(1000);', '  digitalWrite(ledPin, HIGH);  // first beat\n  delay(100);\n  digitalWrite(ledPin, LOW);\n  delay(100);\n  digitalWrite(ledPin, HIGH);  // second beat\n  delay(100);\n  digitalWrite(ledPin, LOW);\n  delay(700);                  // rest']),
        tests: [
          { name: 'Two quick flashes', ms: 3000, pass: r => follows(r.pattern(LED), [100, 100, 100]), say: 'Start with two flashes of 100 ms, with 100 ms of darkness between them.' },
          { name: 'A rest of 700 ms, then again', ms: 4000, pass: r => follows(r.pattern(LED), [100, 100, 100, 700, 100, 100, 100, 700]), say: 'After the second flash, keep the LED off for 700 ms before the next heartbeat.' },
        ],
      },
      {
        title: 'Challenge: speed up',
        body: 'Typing every delay by hand gets tiring. A for loop can change the delay for you: each time round, make the wait 100 ms shorter.',
        instructions: ['Blink with 500 ms on and 500 ms off. Then use 400, 300, 200 and 100 ms.', 'Use a for loop, so you only write the blink once.', 'Then let it start again from 500.'],
        hints: ['A loop can count down: for (int wait = 500; wait >= 100; wait -= 100) { … }', 'Inside the loop, use delay(wait); in both places.'],
        solution: `// Blink faster and faster, then start again
const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  for (int wait = 500; wait >= 100; wait -= 100) {
    digitalWrite(ledPin, HIGH);
    delay(wait);
    digitalWrite(ledPin, LOW);
    delay(wait);
  }
}
`,
        tests: [
          { name: 'Each blink is 100 ms shorter', ms: 4000, pass: r => follows(r.pattern(LED), [500, 500, 400, 400, 300, 300, 200, 200, 100]), say: 'The on and off times should go 500, 400, 300, 200, 100. Use the same number for on and off.' },
          { name: 'It starts again from 500', ms: 5000, pass: r => near(r.pattern(LED)[10], 500, 40), say: 'After the 100 ms blink, go back to 500 ms.' },
        ],
      },
      {
        title: 'Write it yourself: lighthouse',
        body: 'Every lighthouse has its own pattern, so sailors know which one they see. Write the whole sketch for yours, starting from an empty page.',
        instructions: ['The LED is on pin 13.', 'Give one long flash of 1500 ms, then two short flashes of 300 ms.', 'Leave 300 ms of darkness between flashes, and 2000 ms before the pattern repeats.'],
        hints: ['Every sketch that uses an LED needs pinMode(13, OUTPUT); in setup().', 'In loop() you need three flashes. Each one is HIGH, delay, LOW, delay.', 'The six delays are 1500, 300, 300, 300, 300 and 2000.'],
        starter: BLANK_SKETCH,
        solution: `// Lighthouse: one long flash, two short ones
const int ledPin = 13;

void flash(int ms) {
  digitalWrite(ledPin, HIGH);
  delay(ms);
  digitalWrite(ledPin, LOW);
  delay(300);
}

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  flash(1500);
  flash(300);
  flash(300);
  delay(1700);  // flash() has already waited 300 ms
}
`,
        tests: [
          { name: 'One long flash', ms: 8000, pass: r => near(r.pattern(LED)[0], 1500, 60), say: 'The first flash should last 1500 ms.' },
          { name: 'Two short flashes', ms: 8000, pass: r => follows(r.pattern(LED), [1500, 300, 300, 300, 300], 60), say: 'After the long flash, add two flashes of 300 ms, with 300 ms of darkness before each one.' },
          { name: 'Dark, then the pattern repeats', ms: 14000, pass: r => follows(r.pattern(LED), [1500, 300, 300, 300, 300, 2000, 1500], 60), say: 'Wait 2000 ms in the dark after the last flash. Then start again with the long flash.' },
        ],
      },
    ],
  },

  'button-led': {
    first: [
      { name: 'Button not pressed', ms: 1000, pass: r => r.isOn(LED, 900), say: 'The LED should be on while nobody touches the button.' },
      { name: 'Button held down', ms: 2500, press: [[1000, 2000]], pass: r => !r.isOn(LED, 1500) && r.isOn(LED, 2400), say: 'Pressing the button should switch the LED off. Letting go should switch it back on.' },
    ],
    more: [
      {
        title: 'Challenge: blink while held',
        body: 'You can put more than one line inside an if. While the button is down, make the LED flash like an indicator light.',
        instructions: ['While the button is held, blink the LED: 200 ms on, 200 ms off.', 'Keep the LED off when the button isn’t pressed.'],
        hints: ['Put a whole blink inside the first pair of braces.', 'You need digitalWrite HIGH, delay(200), digitalWrite LOW, delay(200).'],
        solution: edit(BUTTON_SKETCH, ['    digitalWrite(ledPin, HIGH);\n', '    digitalWrite(ledPin, HIGH);\n    delay(200);\n    digitalWrite(ledPin, LOW);\n    delay(200);\n']),
        tests: [
          { name: 'Button not pressed', ms: 1000, pass: r => !r.spans(LED).length, say: 'The LED should stay off until the button is pressed.' },
          { name: 'Button held down', ms: 3500, press: [[500, 3000]], pass: r => follows(r.pattern(LED), [200, 200, 200, 200, 200, 200]), say: 'While the button is down, switch the LED on for 200 ms and off for 200 ms, over and over.' },
          { name: 'Button let go', ms: 4500, press: [[500, 2000]], pass: r => !r.isOn(LED, 2600) && !r.isOn(LED, 4400), say: 'The LED should go off and stay off after the button is released.' },
        ],
      },
      {
        title: 'Challenge: press on, press off',
        body: 'A bedside lamp doesn’t need you to hold the switch. For that, the sketch has to notice the moment the button goes down, and remember whether the light is on.',
        instructions: ['The first press switches the LED on. The next press switches it off.', 'Holding the button down must count as one press.'],
        hints: ['Make two variables at the top: bool lit = false; and int last = HIGH;', 'A new press is when state is LOW and last was HIGH. Then flip the light with lit = !lit;', 'At the end of loop(), save last = state; and add delay(20); so a bouncing contact counts once.'],
        solution: `// Press for on, press again for off
const int buttonPin = 2;
const int ledPin = 13;

bool lit = false;
int last = HIGH;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  int state = digitalRead(buttonPin);
  if (state == LOW && last == HIGH) {  // it has only just gone down
    lit = !lit;
    digitalWrite(ledPin, lit);
  }
  last = state;
  delay(20);  // let the contacts settle
}
`,
        tests: [
          { name: 'One press', ms: 2500, press: [[500, 650]], pass: r => !r.isOn(LED, 400) && r.isOn(LED, 1200) && r.isOn(LED, 2400), say: 'After one press the LED should come on and stay on.' },
          { name: 'A second press', ms: 3500, press: [[500, 650], [2000, 2150]], pass: r => r.isOn(LED, 1500) && !r.isOn(LED, 3000), say: 'The second press should switch the LED off again.' },
          { name: 'Button held for two seconds', ms: 4000, press: [[500, 2500]], pass: r => r.spans(LED).length === 1 && r.isOn(LED, 1500) && r.isOn(LED, 3500), say: 'One long press should count once. Compare this reading with the last one, and only act when it changes from HIGH to LOW.' },
        ],
      },
      {
        title: 'Write it yourself: press counter',
        body: 'Shops count visitors with a button by the door. Write a sketch that counts presses and prints the total.',
        instructions: ['The button is on pin 2 and joins it to GND. The LED is on pin 13.', 'On each press, print the new total on its own line, like Presses: 1', 'Light the LED while the button is down.'],
        hints: ['setup() needs pinMode(2, INPUT_PULLUP), pinMode(13, OUTPUT) and Serial.begin(9600).', 'Keep int count = 0; at the top. If you make it inside loop(), it starts from 0 every time.', 'Remember the last reading, as in the previous challenge, so a long press counts once.'],
        starter: BLANK_SKETCH,
        solution: `// Count button presses
const int buttonPin = 2;
const int ledPin = 13;

int count = 0;
int last = HIGH;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int state = digitalRead(buttonPin);
  digitalWrite(ledPin, state == LOW);

  if (state == LOW && last == HIGH) {
    count++;
    Serial.print("Presses: ");
    Serial.println(count);
  }
  last = state;
  delay(20);
}
`,
        tests: [
          { name: 'Three presses', ms: 4000, press: presses(3), pass: r => /1\D+2\D+3\s*$/.test(r.serial), say: 'Three presses should print 1, then 2, then 3, each on its own line.', show: 'serial' },
          { name: 'The label', ms: 1500, press: presses(1), pass: r => /presses: *1/i.test(r.serial), say: 'Print the words Presses: before the number.', show: 'serial' },
          { name: 'One long press', ms: 4000, press: [[500, 3000]], pass: r => numbersIn(r.serial).at(-1) === 1, say: 'Holding the button down should count once, not again and again.', show: 'serial' },
          { name: 'The LED', ms: 3000, press: [[1000, 2000]], pass: r => !r.isOn(LED, 800) && r.isOn(LED, 1500) && !r.isOn(LED, 2500), say: 'The LED should be on while the button is down, and off otherwise.' },
        ],
      },
    ],
  },

  fader: {
    first: [{
      name: 'Timed one fade up and down', ms: 6000,
      pass: r => { const f = fadeTimes(r); return !!f && r.levels(9).length > 20 && f.up < 1400 && f.down < 1400 },
      say: 'Each fade should take less time than before, both on the way up and on the way down. Shorten both delays.',
    }],
    more: [
      {
        title: 'Challenge: never quite off',
        body: 'A sleeping laptop has a light that breathes but never goes fully dark. You can do that by changing where each loop starts and ends.',
        instructions: ['Fade between 20 and 255, instead of 0 and 255.', 'Change both loops.'],
        hints: ['The first loop should start with int b = 20.', 'The second loop should stop at 20: b >= 20.'],
        solution: edit(FADER_SKETCH, ['int b = 0;', 'int b = 20;'], ['b >= 0;', 'b >= 20;']),
        tests: [
          { name: 'Reaches full brightness', ms: 5000, pass: r => r.levels(9).some(x => x.v >= 250), say: 'The LED should still reach full brightness.' },
          { name: 'Never drops below 20', ms: 9000, pass: r => { const v = r.levels(9).map(x => x.v); return Math.min(...v.slice(v.findIndex(x => x > 0))) >= 20 }, say: 'The brightness went below 20. Check where the second loop stops.' },
          { name: 'Still gets dim', ms: 9000, pass: r => { const v = r.levels(9).map(x => x.v); return Math.min(...v.slice(v.findIndex(x => x >= 250))) <= 30 }, say: 'The LED should still dim to about 20 before it brightens again.' },
        ],
      },
      {
        title: 'Challenge: breathe',
        body: 'Real breathing isn’t even. It’s a quick breath in, a short pause, then a slow breath out. Each loop can have its own delay.',
        instructions: ['Fade up in about 1 second.', 'Hold full brightness for about half a second.', 'Fade down in about 3 seconds.'],
        hints: ['Counting from 0 to 255 in fives takes 52 steps. 1000 ms ÷ 52 is about 20 ms a step.', 'Put delay(500); between the two loops.', '3000 ms ÷ 52 is about 58 ms a step.'],
        solution: edit(FADER_SKETCH, ['    analogWrite(ledPin, b);\n    delay(30);\n  }\n  for (int b = 255;', '    analogWrite(ledPin, b);\n    delay(20);\n  }\n  delay(500);                            // hold\n  for (int b = 255;'], ['delay(30)', 'delay(58)']),
        tests: [
          { name: 'Breathe in: about 1 s', ms: 9000, pass: r => near(fadeTimes(r)?.up, 1000, 300), say: 'Fading up should take about 1000 ms. Work out the delay from the number of steps.' },
          { name: 'Hold: about half a second', ms: 9000, pass: r => near(fadeTimes(r)?.hold, 550, 250), say: 'Stay at full brightness for about 500 ms before fading down.' },
          { name: 'Breathe out: about 3 s', ms: 9000, pass: r => near(fadeTimes(r)?.down, 2900, 700), say: 'Fading down should take about 3000 ms.' },
        ],
      },
      {
        title: 'Write it yourself: four-level lamp',
        body: 'Some lamps have a few set brightness levels. An array is a good place to keep them, because you can loop over it. Write the whole sketch.',
        instructions: ['The LED is on pin 9.', 'Step through the brightness levels 0, 64, 128 and 255.', 'Stay on each level for half a second. Then start again from 0.'],
        hints: ['Store the levels at the top: int levels[4] = {0, 64, 128, 255};', 'Loop over them with for (int i = 0; i < 4; i++), and use levels[i].', 'analogWrite(9, levels[i]); then delay(500);'],
        starter: BLANK_SKETCH,
        solution: `// A lamp that steps through four levels
const int ledPin = 9;
const int levels[4] = {0, 64, 128, 255};

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  for (int i = 0; i < 4; i++) {
    analogWrite(ledPin, levels[i]);
    delay(500);
  }
}
`,
        tests: [
          { name: 'The four levels in order', ms: 5000, pass: r => contains(r.levels(9).map(x => x.v), [0, 64, 128, 255, 0]), say: 'Pin 9 should go 0, 64, 128, 255, then back to 0. Use analogWrite for each one.' },
          { name: 'Half a second on each', ms: 5000, pass: r => { const l = r.levels(9); return l.length > 5 && l.slice(1, 6).every((x, i, a) => !i || near(x.t - a[i - 1].t, 500, 40)) }, say: 'Each level should last 500 ms.' },
        ],
      },
    ],
  },

  'traffic-light': {
    first: [
      { name: 'Red and amber together', ms: 12000, pass: r => contains(r.combos(LIGHTS).map(s => s.v), ['100', '110']), say: 'After red has been on by itself, switch amber on as well, and leave red on.' },
      { name: 'Then only green', ms: 14000, pass: r => contains(r.combos(LIGHTS).map(s => s.v), ['100', '110', '001']), say: 'Turn both red and amber off before green comes on.' },
      { name: 'Amber still follows green', ms: 14000, pass: r => contains(r.combos(LIGHTS).map(s => s.v), ['001', '010', '100']), say: 'The rest of the sequence should stay the same: green, amber, red.' },
    ],
    more: [
      {
        title: 'Challenge: broken lights',
        body: 'When traffic lights have a fault, they show a flashing amber light to tell drivers to take care. Turn yours into that.',
        instructions: ['Flash amber: 500 ms on, 500 ms off.', 'Keep red and green off the whole time.'],
        hints: ['You only need four lines in loop().', 'It’s the Blink sketch, but with amber instead of ledPin.'],
        solution: edit(TRAFFIC_SKETCH.slice(0, TRAFFIC_SKETCH.indexOf('void loop()')), ['green, amber, red, repeat', 'fault mode']) + `void loop() {
  digitalWrite(amber, HIGH);
  delay(500);
  digitalWrite(amber, LOW);
  delay(500);
}
`,
        tests: [
          { name: 'Amber flashes', ms: 5000, pass: r => follows(r.pattern(11), [500, 500, 500, 500]), say: 'Amber should be on for 500 ms, then off for 500 ms, over and over.' },
          { name: 'Red and green stay off', ms: 9000, pass: r => !r.spans(12).length && !r.spans(10).length, say: 'Red or green came on. Take those lines out of loop().' },
        ],
      },
      {
        title: 'Challenge: hurry up',
        body: 'In some countries the green light flashes before it changes, so drivers know it’s about to end. Use a for loop for the flashes, so you don’t copy the same lines three times.',
        instructions: ['After green has been on for 3 seconds, make it go off and on three times. Use 300 ms for each.', 'Then carry on with amber for 1 second and red for 3 seconds.'],
        hints: ['Put the loop straight after delay(3000), while green is still on.', 'for (int i = 0; i < 3; i++) { … } runs its body three times.', 'Inside: green LOW, delay(300), green HIGH, delay(300).'],
        solution: edit(TRAFFIC_SKETCH, ['  digitalWrite(green, HIGH);   // go\n  delay(3000);\n', '  digitalWrite(green, HIGH);   // go\n  delay(3000);\n  for (int i = 0; i < 3; i++) {  // about to change\n    digitalWrite(green, LOW);\n    delay(300);\n    digitalWrite(green, HIGH);\n    delay(300);\n  }\n']),
        tests: [
          { name: 'Green steady, then three flashes', ms: 9000, pass: r => { const p = r.pattern(10).slice(0, 7); return p.length === 7 && near(p[0], 3000, 350) && p.slice(1).every(x => near(x, 300, 40)) }, say: 'Green should stay on for 3 seconds, then go off and on three times, with 300 ms for each.' },
          { name: 'Amber, then red', ms: 12000, pass: r => { const s = r.combos(LIGHTS); const i = s.findIndex(x => x.v === '010'); return i === 4 && near(s[4].ms, 1000, 50) && s[5]?.v === '100' && near(s[5].ms, 3000, 50) }, say: 'After the third flash, show amber for 1 second and red for 3 seconds. Only one light should be on at a time.' },
        ],
      },
      {
        title: 'Write it yourself: race start',
        body: 'Use the same three LEDs for a race. All three start lit, then they go out one by one until only green is left. Write the whole sketch.',
        instructions: ['Red is on pin 12, amber on pin 11 and green on pin 10.', 'Start with all three on for 1 second.', 'Turn red off and wait 1 second. Then turn amber off.', 'Leave green on alone for 3 seconds, then start again.'],
        hints: ['Set all three pins to OUTPUT in setup().', 'You can switch three LEDs on with three digitalWrite lines and no delay between them.', 'The delays in loop() are 1000, 1000 and 3000.'],
        starter: BLANK_SKETCH,
        solution: `// Race start: lights go out one by one
const int red = 12;
const int amber = 11;
const int green = 10;

void setup() {
  pinMode(red, OUTPUT);
  pinMode(amber, OUTPUT);
  pinMode(green, OUTPUT);
}

void loop() {
  digitalWrite(red, HIGH);
  digitalWrite(amber, HIGH);
  digitalWrite(green, HIGH);
  delay(1000);
  digitalWrite(red, LOW);
  delay(1000);
  digitalWrite(amber, LOW);
  delay(3000);
}
`,
        tests: [
          { name: 'All three on for a second', ms: 3000, pass: r => { const s = r.combos(LIGHTS)[0]; return s?.v === '111' && near(s.ms, 1000, 50) }, say: 'Begin with red, amber and green all on for 1 second.' },
          { name: 'Red goes out, then amber', ms: 8000, pass: r => { const s = r.combos(LIGHTS); return s[1]?.v === '011' && near(s[1].ms, 1000, 50) && s[2]?.v === '001' }, say: 'Turn red off first. A second later, turn amber off.' },
          { name: 'Green for three seconds, then again', ms: 9000, pass: r => { const s = r.combos(LIGHTS); return near(s[2]?.ms, 3000, 50) && s[3]?.v === '111' }, say: 'Green should stay on alone for 3 seconds. Then all three should light again.' },
        ],
      },
    ],
  },

  'buzzer-counter': {
    first: [
      { name: 'Four presses', ms: 4500, press: presses(4), pass: r => r.tones(12).length >= 4, say: 'Every press should still beep.' },
      { name: 'Each beep is higher', ms: 4500, press: presses(4), pass: r => { const hz = r.tones(12).map(x => x.hz); return hz.every((x, i) => !i || x > hz[i - 1]) }, say: 'The beep should get higher as the count goes up. Use count to work out the frequency.' },
    ],
    more: [
      {
        title: 'Challenge: count down',
        body: 'Turn the counter into a countdown. The display should start at 9 and lose one on every press.',
        instructions: ['Start at 9.', 'Take one away on each press.', 'After 0, go back to 9.'],
        hints: ['Change where count starts, and use count - 1.', 'The check at the end changes too: if (count < 0), set it to 9.'],
        solution: edit(BUZZER_COUNTER_SKETCH, ['int count = 0;', 'int count = 9;'], ['count = count + 1;\n    if (count > 9) {\n      count = 0;', 'count = count - 1;\n    if (count < 0) {\n      count = 9;']),
        tests: [
          { name: 'Before any press', ms: 400, pass: r => digit(r, 350) === 9, say: 'The display should show 9 when it starts.' },
          { name: 'Two presses', ms: 2500, press: presses(2), pass: r => digit(r, 1100) === 8 && digit(r, 2400) === 7, say: 'One press should show 8, and the next one 7.' },
          { name: 'Ten presses', ms: 9500, press: presses(10), pass: r => digit(r, 500 + 8 * 800 + 400) === 0 && digit(r, 9400) === 9, say: 'After nine presses the display shows 0. The tenth press should take it back to 9.' },
        ],
      },
      {
        title: 'Challenge: one press, one count',
        body: 'Hold the button down in the original sketch and the count keeps climbing. That’s because it only checks if the button is down, not if it has just gone down.',
        instructions: ['Make a press count once, however long the button is held.', 'It should still count quick presses.'],
        hints: ['Remember the last reading in a variable at the top: int last = HIGH;', 'Count only when the button reads LOW and last is HIGH.', 'Another way: after counting, wait for the button to come up with while (digitalRead(buttonPin) == LOW) { delay(10); }'],
        solution: edit(BUZZER_COUNTER_SKETCH, ['int count = 0;', 'int count = 0;\nint last = HIGH;'], ['  if (digitalRead(buttonPin) == LOW) {', '  int state = digitalRead(buttonPin);\n  if (state == LOW && last == HIGH) {  // just gone down'], ['    delay(300);                 // so one press counts once\n  }\n', '  }\n  last = state;\n  delay(20);                    // let the contacts settle\n']),
        tests: [
          { name: 'Held for two seconds', ms: 3500, press: [[500, 2500]], pass: r => digit(r, 1000) === 1 && digit(r, 3400) === 1, say: 'The count went past 1 during a single long press.' },
          { name: 'Three quick presses', ms: 2500, press: presses(3, 300), pass: r => digit(r, 2400) === 3, say: 'Three presses, 0.3 seconds apart, should show 3.' },
          { name: 'A beep for each press', ms: 3000, press: presses(2), pass: r => r.tones(12).length === 2, say: 'Each press should give one beep.' },
        ],
      },
      {
        title: 'Write it yourself: electronic dice',
        body: 'Build a dice from the same circuit. The table of segment patterns is filled in for you, because it’s only data. Everything else is yours.',
        instructions: ['The button is on pin 2 and the buzzer is on pin 12.', 'On each press, show a random number from 1 to 6.', 'Beep once for each roll.'],
        hints: ['random(1, 7) gives 1 to 6, because the last number is never picked.', 'Set all seven segment pins to OUTPUT with a loop in setup().', 'To show n: for (int s = 0; s < 7; s++) digitalWrite(segPins[s], bitRead(digits[n], s));'],
        starter: `// Electronic dice: write the rest yourself
const int segPins[7] = {3, 4, 5, 6, 7, 8, 9};  // segments a to g

// Which segments light for each digit. Bit 0 is segment a, bit 6 is g.
const byte digits[10] = {
  0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110,  // 0 to 4
  0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111   // 5 to 9
};

void setup() {

}

void loop() {

}
`,
        solution: `// Electronic dice
const int buttonPin = 2;
const int buzzerPin = 12;
const int segPins[7] = {3, 4, 5, 6, 7, 8, 9};  // segments a to g

// Which segments light for each digit. Bit 0 is segment a, bit 6 is g.
const byte digits[10] = {
  0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110,  // 0 to 4
  0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111   // 5 to 9
};

int last = HIGH;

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
}

void loop() {
  int state = digitalRead(buttonPin);
  if (state == LOW && last == HIGH) {
    show(random(1, 7));
    tone(buzzerPin, 660, 80);
  }
  last = state;
  delay(20);
}
`,
        tests: [
          { name: 'One roll', ms: 2000, press: presses(1), pass: r => { const d = digit(r, 1200); return d >= 1 && d <= 6 }, say: 'After a press, the display should show a number from 1 to 6.' },
          { name: 'One beep', ms: 2000, press: presses(1), pass: r => r.tones(12).length === 1, say: 'Play one tone on pin 12 for each press.' },
          { name: 'Thirty rolls', ms: 26_000, press: presses(30), pass: r => { const seen = Array.from({ length: 30 }, (_, i) => digit(r, 1200 + i * 800)); return seen.every(d => d >= 1 && d <= 6) && new Set(seen).size >= 3 }, say: 'Every roll should be from 1 to 6, and they shouldn’t all be the same. Pick a new random number on each press.' },
        ],
      },
    ],
  },

  crossing: {
    first: [
      { name: 'Nobody waiting', ms: 6000, pass: r => r.combos(LIGHTS).length === 1 && r.isOn(10, 5900), say: 'With no press, the light should stay green.' },
      { name: 'WAIT pressed', ms: 14_000, press: [[500, 700]], pass: r => contains(r.combos(LIGHTS).map(s => s.v), ['001', '010', '100', '110', '001']), say: 'After a press the lights should go amber, red, red with amber, then green.' },
      { name: 'Red and amber timing', ms: 14_000, press: [[500, 700]], pass: r => near(r.combos(LIGHTS).find(s => s.v === '110')?.ms, 1500, 100), say: 'Red and amber should be on together for 1500 ms.' },
    ],
    more: [
      {
        title: 'Challenge: please wait',
        body: 'People press the button again and again when nothing seems to happen. Give them a sign that it heard them, using the small LED built into the Arduino on pin 13.',
        instructions: ['Light the LED on pin 13 as soon as WAIT is pressed.', 'Switch it off when the traffic light turns red.'],
        hints: ['The variable waiting already holds exactly what you need.', 'Set pin 13 to OUTPUT in setup(). Then add digitalWrite(13, waiting); at the end of loop().'],
        solution: edit(CROSSING_SKETCH, ['  lights(LOW, LOW, HIGH);\n}\n\nvoid loop', '  pinMode(LED_BUILTIN, OUTPUT);\n  lights(LOW, LOW, HIGH);\n}\n\nvoid loop'], ['  // 2. Change', '  digitalWrite(LED_BUILTIN, waiting);  // yes, we heard you\n\n  // 2. Change']),
        tests: [
          { name: 'Nobody waiting', ms: 4000, pass: r => !r.spans(LED).length, say: 'Pin 13 should stay off until someone presses WAIT.' },
          { name: 'WAIT pressed', ms: 3000, press: [[1000, 1200]], pass: r => r.isOn(LED, 1100) && r.isOn(LED, 2500), say: 'Pin 13 should come on straight away and stay on after the button is released.' },
          { name: 'Red light', ms: 9000, press: [[1000, 1200]], pass: r => { const red = r.spans(12)[0]; return !!red && !r.isOn(LED, red.from + 60) && !r.isOn(LED, 8900) }, say: 'Pin 13 should go off when the traffic light turns red.' },
        ],
      },
      {
        title: 'Challenge: flashing amber',
        body: 'Some crossings flash amber after red. It tells drivers they can go if nobody is crossing. Flashing without delay() needs a second timer, or a little maths with millis().',
        instructions: ['After red, add a state where only amber flashes for 2 seconds: 250 ms on, 250 ms off. Then go green.', 'Don’t use delay(). A press during the flashing must still count.'],
        hints: ['Add const int FLASHING = 3; and a rule for it, like the other states.', 'Whole numbers help here: (now - changedAt) / 250 goes 0, 1, 2, 3… It’s even when amber should be on.', 'In loop(): if (state == FLASHING) { digitalWrite(amber, (now - changedAt) / 250 % 2 == 0); }'],
        solution: edit(CROSSING_SKETCH, ['const int RED = 2;\n', 'const int RED = 2;\nconst int FLASHING = 3;\n'], [`  } else if (state == RED && now - changedAt > 4000) {
    state = GREEN;
    changedAt = now;
    lights(LOW, LOW, HIGH);
  }
`, `  } else if (state == RED && now - changedAt > 4000) {
    state = FLASHING;
    changedAt = now;
    lights(LOW, HIGH, LOW);
  } else if (state == FLASHING && now - changedAt > 2000) {
    state = GREEN;
    changedAt = now;
    lights(LOW, LOW, HIGH);
  }

  // 3. Even quarter-seconds are on, odd ones are off
  if (state == FLASHING) {
    digitalWrite(amber, (now - changedAt) / 250 % 2 == 0);
  }
`]),
        tests: [
          { name: 'Amber flashes after red', ms: 14_000, press: [[500, 700]], pass: r => { const red = r.spans(12)[0]; const f = red ? r.spans(11).filter(s => s.from >= red.to - 30) : []; return f.length >= 3 && f.slice(0, 3).every(s => near(s.ms, 250, 40)) }, say: 'After red goes off, amber should flash: 250 ms on, 250 ms off.' },
          { name: 'Green after two seconds', ms: 14_000, press: [[500, 700]], pass: r => { const red = r.spans(12)[0]; const g = r.spans(10)[1]; return !!red && !!g && near(g.from - red.to, 2000, 300) && !r.isOn(11, g.from + 40) }, say: 'After about 2 seconds of flashing, amber should go off and green should come on.' },
          { name: 'Pressed during the flashing', ms: 20_000, press: [[500, 700], [9200, 9280]], pass: r => r.spans(12).length === 2, say: 'A press while amber was flashing got lost. Something is blocking loop(), such as a delay().' },
        ],
      },
      {
        title: 'Write it yourself: night crossing',
        body: 'At night there’s no reason to make people wait. Write a crossing that reacts at once but never forgets a press. This is a full state machine, so plan the states on paper first.',
        instructions: ['Red is on pin 12, amber on 11, green on 10 and the button on 2.', 'Green stays on until WAIT is pressed. Then show amber for 1 second and red for 3 seconds, then green again.', 'Green must last at least 2 seconds before it can change. A press during red or early green isn’t lost.'],
        hints: ['You need three things in variables: the state, when it began, and whether someone is waiting.', 'Read the button on every pass of loop(): if (digitalRead(2) == LOW) waiting = true;', 'The green rule is: waiting, and at least 2000 ms since green began.', 'Clear waiting when red begins, so a press during red still counts.'],
        starter: BLANK_SKETCH,
        solution: `// Night crossing: quick to answer, never forgets
const int red = 12;
const int amber = 11;
const int green = 10;
const int buttonPin = 2;

const int GREEN = 0;
const int AMBER = 1;
const int RED = 2;

int state = GREEN;
unsigned long since = 0;
bool waiting = false;

void go(int next, int r, int a, int g) {
  state = next;
  since = millis();
  digitalWrite(red, r);
  digitalWrite(amber, a);
  digitalWrite(green, g);
}

void setup() {
  pinMode(red, OUTPUT);
  pinMode(amber, OUTPUT);
  pinMode(green, OUTPUT);
  pinMode(buttonPin, INPUT_PULLUP);
  go(GREEN, LOW, LOW, HIGH);
}

void loop() {
  if (digitalRead(buttonPin) == LOW) {
    waiting = true;
  }

  unsigned long time = millis() - since;
  if (state == GREEN && waiting && time >= 2000) {
    go(AMBER, LOW, HIGH, LOW);
  } else if (state == AMBER && time >= 1000) {
    waiting = false;
    go(RED, HIGH, LOW, LOW);
  } else if (state == RED && time >= 3000) {
    go(GREEN, LOW, LOW, HIGH);
  }
}
`,
        tests: [
          { name: 'Nobody waiting', ms: 6000, pass: r => { const s = r.combos(LIGHTS); return s.length === 1 && s[0].v === '001' && s[0].from < 200 }, say: 'Green should be on from the start and stay on while nobody presses.' },
          { name: 'Pressed after three seconds', ms: 9500, press: [[3000, 3150]], pass: r => { const a = r.spans(11)[0]; return !!a && near(a.from, 3000, 120) }, say: 'Green has been on for more than 2 seconds, so amber should come on as soon as WAIT is pressed.' },
          { name: 'Amber 1 s, red 3 s, green', ms: 9500, press: [[3000, 3150]], pass: r => { const s = r.combos(LIGHTS); return s.map(x => x.v).join() === '001,010,100,001' && near(s[1].ms, 1000, 80) && near(s[2].ms, 3000, 80) }, say: 'Show amber for 1 second, red for 3 seconds, then green. Only one light at a time.' },
          { name: 'Pressed again during red', ms: 16_000, press: [[3000, 3150], [5000, 5100]], pass: r => { const g = r.spans(10)[1]; return r.spans(12).length === 2 && !!g && near(g.ms, 2000, 150) }, say: 'A press during red should be remembered. Green should come back for 2 seconds, then change again.' },
        ],
      },
    ],
  },

  'shift-register': {
    first: [{
      name: 'Watched the row of LEDs', ms: 8000, pass: r => contains(r.shifts(11), [1, 2, 4, 8, 16, 32, 64, 128]),
      say: 'One light should move along the row: 1, 2, 4, 8, 16, 32, 64, 128. Each one is 1 << i.',
    }],
    more: [
      {
        title: 'Challenge: there and back',
        body: 'Make the light bounce. It runs along the row, turns round at the end and runs back, like the scanner on a film robot.',
        instructions: ['Move one light from bit 0 up to bit 7, then back down to bit 0.', 'Keep it bouncing for ever. Wait about 100 ms on each step.'],
        hints: ['Use two loops: one counting up and one counting down.', 'The second loop can be for (int i = 6; i > 0; i--), so the end lights don’t show twice.'],
        solution: edit(SHIFT_SKETCH, [`  for (int n = 0; n < 256; n++) {
    show(n);      // count from 0 to 255 in binary
    delay(250);
  }`, `  for (int i = 0; i < 8; i++) {  // there
    show(1 << i);
    delay(100);
  }
  for (int i = 6; i > 0; i--) {  // and back
    show(1 << i);
    delay(100);
  }`]),
        tests: [
          { name: 'There', ms: 6000, pass: r => contains(r.shifts(11), [1, 2, 4, 8, 16, 32, 64, 128]), say: 'The light should first move up from 1 to 128, one LED at a time.' },
          { name: 'And back', ms: 9000, pass: r => contains(r.shifts(11), [64, 128, 64, 32, 16, 8, 4, 2, 1, 2]), say: 'After 128, the light should step back down: 64, 32, 16, 8, 4, 2, 1. Then it goes up again.' },
        ],
      },
      {
        title: 'Challenge: fill the bar',
        body: 'A volume meter lights every LED up to the level, not just one. In binary that’s a row of 1s, and there’s a neat way to add one more each time.',
        instructions: ['Light one LED, then two, then three, up to all eight.', 'Wait about 200 ms on each step, then start again.'],
        hints: ['The patterns are 1, 3, 7, 15, 31, 63, 127, 255. Each one is one less than a power of 2.', 'That makes the pattern for n LEDs (1 << n) - 1.', 'You could also keep a byte and add one bit each time with bitSet(bar, i);'],
        solution: edit(SHIFT_SKETCH, [`  for (int n = 0; n < 256; n++) {
    show(n);      // count from 0 to 255 in binary
    delay(250);
  }`, `  for (int n = 1; n <= 8; n++) {
    show((1 << n) - 1);  // n ones in a row
    delay(200);
  }`]),
        tests: [
          { name: 'The bar fills', ms: 6000, pass: r => contains(r.shifts(11), [1, 3, 7, 15, 31, 63, 127, 255]), say: 'The patterns should be 1, 3, 7, 15, 31, 63, 127, 255. Each step keeps the old LEDs lit and adds the next one.' },
          { name: 'Then it starts again', ms: 9000, pass: r => { const s = r.shifts(11).filter(Boolean); return contains(s, [255, 1, 3]) }, say: 'After all eight are lit, start again with one LED.' },
        ],
      },
      {
        title: 'Write it yourself: launch counter',
        body: 'Write a binary countdown from nothing. You’ll need the three pins, the latch and shiftOut().',
        instructions: ['Data is pin 11, clock is pin 12 and latch is pin 8.', 'Count down from 10 to 0 in binary, one number each second.', 'Then flash all eight LEDs on and off three times.'],
        hints: ['To send a byte: latch LOW, shiftOut(11, 12, MSBFIRST, pattern), latch HIGH.', 'Put those three lines in a function called show(), because you use them in three places.', 'All eight on is 255. All off is 0.'],
        starter: BLANK_SKETCH,
        solution: `// Count down in binary, then flash
const int dataPin = 11;
const int clockPin = 12;
const int latchPin = 8;

void show(byte pattern) {
  digitalWrite(latchPin, LOW);
  shiftOut(dataPin, clockPin, MSBFIRST, pattern);
  digitalWrite(latchPin, HIGH);
}

void setup() {
  pinMode(dataPin, OUTPUT);
  pinMode(clockPin, OUTPUT);
  pinMode(latchPin, OUTPUT);
}

void loop() {
  for (int n = 10; n >= 0; n--) {
    show(n);
    delay(1000);
  }
  for (int i = 0; i < 3; i++) {
    show(255);
    delay(200);
    show(0);
    delay(200);
  }
}
`,
        tests: [
          { name: 'Counts from 10 to 0', ms: 14_000, pass: r => contains(r.shifts(11), [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), say: 'The LEDs should show 10, 9, 8 and so on down to 0 in binary.' },
          { name: 'One number a second', ms: 14_000, pass: r => { const s = r.runs(p => p[11]?.shift ?? -1); const i = s.findIndex(x => x.v === 10); return i >= 0 && s.slice(i, i + 10).every(x => near(x.ms, 1000, 60)) }, say: 'Each number should stay for 1 second.' },
          { name: 'Three flashes', ms: 16_000, pass: r => contains(r.shifts(11), [1, 0, 255, 0, 255, 0, 255]), say: 'After 0, switch all eight LEDs on and off three times. All on is 255.' },
        ],
      },
    ],
  },

  dimmer: {
    first: [
      { name: 'Knob at the bottom', ms: 1000, look: { pot: 0 }, pass: r => r.level(9, 900) >= 245, say: 'With the knob at 0, the LED should be fully bright.' },
      { name: 'Knob at the top', ms: 1000, look: { pot: 1 }, pass: r => r.level(9, 900) <= 10, say: 'With the knob all the way up, the LED should be off.' },
      { name: 'Knob in the middle', ms: 1000, look: { pot: .5 }, pass: r => near(r.level(9, 900), 128, 20), say: 'Halfway round, the LED should be about half bright.' },
    ],
    more: [
      {
        title: 'Challenge: dead zones',
        body: 'Cheap knobs rarely reach exactly 0 or 1023, so the LED never goes fully off. Leave some slack at both ends.',
        instructions: ['Turn the LED fully off when the reading is 100 or less.', 'Make it fully bright at 900 or more.', 'Fade smoothly in between.'],
        hints: ['map() can start from any two numbers: map(reading, 100, 900, 0, 255)', 'Outside that range map() goes below 0 and above 255. constrain(brightness, 0, 255) cuts it off.'],
        solution: edit(DIMMER_SKETCH, ['map(reading, 0, 1023, 0, 255);   // 0 to 255', 'map(reading, 100, 900, 0, 255);  // slack at both ends\n  brightness = constrain(brightness, 0, 255);']),
        tests: [
          { name: 'Knob at 5%', ms: 1000, look: { pot: .05 }, pass: r => r.level(9, 900) === 0, say: 'The reading is about 51, so the LED should be completely off.' },
          { name: 'Knob at 93%', ms: 1000, look: { pot: .93 }, pass: r => r.level(9, 900) === 255, say: 'The reading is about 951, so the LED should be at 255.' },
          { name: 'Knob in the middle', ms: 1000, look: { pot: .49 }, pass: r => near(r.level(9, 900), 128, 15), say: 'Between 100 and 900 the brightness should still follow the knob.' },
        ],
      },
      {
        title: 'Challenge: quiet, please',
        body: 'The sketch prints ten readings a second, even when nobody touches the knob. Useful programs only speak up when something changes.',
        instructions: ['Only print the reading when it has moved by more than 10 since the last one you printed.', 'The LED should still follow the knob all the time.'],
        hints: ['Keep the last printed reading in a variable at the top: int lastPrinted = -100;', 'abs(reading - lastPrinted) tells you how far it moved, in either direction.', 'When you print, also save it: lastPrinted = reading;'],
        solution: edit(DIMMER_SKETCH, ['void setup', 'int lastPrinted = -100;\n\nvoid setup'], ['  Serial.println(reading);\n', '  if (abs(reading - lastPrinted) > 10) {\n    Serial.println(reading);\n    lastPrinted = reading;\n  }\n']),
        tests: [
          { name: 'Nobody touches the knob', ms: 5000, look: { pot: .5 }, pass: r => numbersIn(r.serial).length <= 1, say: 'The knob didn’t move for 5 seconds, so there should be one line at most.', show: 'serial' },
          { name: 'Knob turned up', ms: 5000, look: { pot: .2 }, change: [{ at: 2000, pot: .8 }], pass: r => near(numbersIn(r.said(1900)).at(-1), 818, 6) && numbersIn(r.said(1900)).length === 1, say: 'Turning the knob should print the new reading once.', show: 'serial' },
          { name: 'Knob turned down', ms: 5000, look: { pot: .8 }, change: [{ at: 2000, pot: .2 }], pass: r => near(numbersIn(r.said(1900)).at(-1), 205, 6), say: 'It should print when the reading goes down too. Use abs() so the direction doesn’t matter.', show: 'serial' },
          { name: 'The LED still follows', ms: 4000, look: { pot: .2 }, change: [{ at: 2000, pot: .22 }], pass: r => near(r.level(9, 1900), 51, 5) && near(r.level(9, 3900), 56, 3), say: 'Keep analogWrite outside the if, so the LED follows even small turns.' },
        ],
      },
      {
        title: 'Write it yourself: blink-rate dial',
        body: 'Use the same circuit in a new way. This time the knob sets how fast the LED blinks, not how bright it is.',
        instructions: ['The knob is on A0 and the LED is on pin 9.', 'With the knob at 0, blink with 100 ms on and 100 ms off. All the way up, use 1000 ms for each.', 'Spread everything in between evenly.'],
        hints: ['analogRead(A0) gives 0 to 1023. You want 100 to 1000.', 'int wait = map(analogRead(A0), 0, 1023, 100, 1000);', 'Then blink once using delay(wait) twice.'],
        starter: BLANK_SKETCH,
        solution: `// The knob sets how fast the LED blinks
const int potPin = A0;
const int ledPin = 9;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  int wait = map(analogRead(potPin), 0, 1023, 100, 1000);
  digitalWrite(ledPin, HIGH);
  delay(wait);
  digitalWrite(ledPin, LOW);
  delay(wait);
}
`,
        tests: [
          { name: 'Knob at the bottom', ms: 2500, look: { pot: 0 }, pass: r => follows(r.pattern(9), [100, 100, 100, 100, 100, 100], 25), say: 'With the knob at 0, the LED should blink with 100 ms on and 100 ms off.' },
          { name: 'Knob at the top', ms: 9000, look: { pot: 1 }, pass: r => follows(r.pattern(9), [1000, 1000, 1000, 1000], 60), say: 'With the knob all the way up, use 1000 ms on and 1000 ms off.' },
          { name: 'Knob in the middle', ms: 6000, look: { pot: .5 }, pass: r => follows(r.pattern(9), [550, 550, 550, 550], 60), say: 'Halfway round should give about 550 ms on and 550 ms off. Use map().' },
          { name: 'Knob turned while it runs', ms: 9000, look: { pot: 0 }, change: [{ at: 4000, pot: 1 }], pass: r => near(r.pattern(9)[0], 100, 25) && near(r.pattern(9).at(-1), 1000, 60), say: 'Turning the knob should change the speed. Read the knob inside loop().' },
        ],
      },
    ],
  },

  'night-light': {
    first: [
      { name: 'In the dark', ms: 1500, look: { light: 0 }, pass: r => r.level(9, 1400) >= 230, say: 'In the dark the LED should be nearly at full brightness.' },
      { name: 'In bright light', ms: 1500, look: { light: 1 }, pass: r => r.level(9, 1400) <= 25, say: 'In bright light the LED should be almost off.' },
      { name: 'In a dim room', ms: 1500, look: { light: .5 }, pass: r => { const v = r.level(9, 1400); return v > 100 && v < 200 }, say: 'In between, the LED should be partly lit. Use analogWrite, not digitalWrite.' },
    ],
    more: [
      {
        title: 'Challenge: no more flicker',
        body: 'At dusk the reading wobbles around 400 and the lamp flickers. The cure is two thresholds with a gap between them. Inside the gap, the lamp keeps doing what it was doing.',
        instructions: ['Switch the LED on when the reading drops below 350.', 'Switch it off when the reading rises above 500.', 'Between 350 and 500, leave it as it is.'],
        hints: ['You don’t need an else. Use two separate ifs.', 'If neither if is true, nothing is written to the pin, so it stays the same.'],
        solution: edit(NIGHT_SKETCH, ['const int threshold = 400;   // readings below this count as dark', 'const int darkBelow = 350;\nconst int brightAbove = 500;'], ['  if (light < threshold) {\n    digitalWrite(ledPin, HIGH);\n  } else {', '  if (light < darkBelow) {\n    digitalWrite(ledPin, HIGH);\n  }\n  if (light > brightAbove) {']),
        tests: [
          { name: 'Dark, then bright', ms: 4000, look: { light: .2 }, change: [{ at: 2000, light: .9 }], pass: r => r.isOn(9, 1900) && !r.isOn(9, 3900), say: 'The LED should be on in the dark and off in bright light.' },
          { name: 'From dark to dusk', ms: 5000, look: { light: .2 }, change: [{ at: 2000, light: .5 }], pass: r => r.isOn(9, 1900) && r.isOn(9, 4900), say: 'The reading went from dark up to about 427. That isn’t above 500, so the LED should stay on.' },
          { name: 'From bright to dusk', ms: 5000, look: { light: .9 }, change: [{ at: 2000, light: .5 }], pass: r => !r.isOn(9, 1900) && !r.isOn(9, 4900), say: 'The reading fell from bright to about 427. That isn’t below 350, so the LED should stay off.' },
        ],
      },
      {
        title: 'Challenge: ignore shadows',
        body: 'Someone walks past the sensor and the lamp blinks on for a moment. Make it wait until the dark has lasted a while.',
        instructions: ['Only switch the LED on when it has been dark for 2 seconds in a row.', 'Switch it off as soon as it gets bright.', 'Keep 400 as the threshold.'],
        hints: ['Save the time it was last bright: unsigned long lastBright = 0;', 'When light is 400 or more, set lastBright = millis(); and switch the LED off.', 'Otherwise, switch the LED on if millis() - lastBright > 2000.'],
        solution: edit(NIGHT_SKETCH, ['void setup', 'unsigned long lastBright = 0;\n\nvoid setup'], ['  if (light < threshold) {\n    digitalWrite(ledPin, HIGH);\n  } else {\n    digitalWrite(ledPin, LOW);\n  }', '  if (light >= threshold) {\n    lastBright = millis();\n    digitalWrite(ledPin, LOW);\n  } else if (millis() - lastBright > 2000) {\n    digitalWrite(ledPin, HIGH);  // dark for long enough\n  }']),
        tests: [
          { name: 'A one-second shadow', ms: 8000, look: { light: .9 }, change: [{ at: 3000, light: .1 }, { at: 4000, light: .9 }], pass: r => !r.spans(9).length, say: 'It was only dark for 1 second, so the LED should stay off.' },
          { name: 'Night falls', ms: 8000, look: { light: .9 }, change: [{ at: 3000, light: .1 }], pass: r => !r.isOn(9, 4500) && r.isOn(9, 5700) && r.isOn(9, 7900), say: 'After 2 seconds of darkness the LED should come on, and stay on.' },
          { name: 'Three shadows in a row', ms: 11_000, look: { light: .9 }, change: [{ at: 3000, light: .1 }, { at: 4400, light: .9 }, { at: 4900, light: .1 }, { at: 6300, light: .9 }, { at: 6800, light: .1 }, { at: 8200, light: .9 }], pass: r => !r.spans(9).length, say: 'The LED came on after several short shadows. Start the 2 seconds again every time it gets bright.' },
          { name: 'Morning', ms: 9000, look: { light: .1 }, change: [{ at: 6000, light: .9 }], pass: r => r.isOn(9, 5900) && !r.isOn(9, 6500), say: 'The LED should go off as soon as it gets bright.' },
        ],
      },
      {
        title: 'Write it yourself: light meter',
        body: 'Photographers use a light meter to choose a camera setting. Write one that names the light level and shows it on the LED.',
        instructions: ['The light sensor is on A0 and the LED is on pin 9.', 'Below 300: print Dark and set the LED to 255.', 'From 300 to 700: print Dim and set the LED to 60.', 'Above 700: print Bright and switch the LED off.', 'Do this about twice a second.'],
        hints: ['Three choices need if, else if and else.', 'In the else if you already know the reading is 300 or more, so you only have to check that it’s 700 or less.', 'Use analogWrite(9, 255), analogWrite(9, 60) and analogWrite(9, 0).'],
        starter: BLANK_SKETCH,
        solution: `// Light meter
const int sensorPin = A0;
const int ledPin = 9;

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(sensorPin);

  if (light < 300) {
    Serial.println("Dark");
    analogWrite(ledPin, 255);
  } else if (light <= 700) {
    Serial.println("Dim");
    analogWrite(ledPin, 60);
  } else {
    Serial.println("Bright");
    analogWrite(ledPin, 0);
  }
  delay(500);
}
`,
        tests: [
          { name: 'In the dark', ms: 2000, look: { light: .2 }, pass: r => /dark/i.test(r.serial) && !/dim|bright/i.test(r.serial) && r.level(9, 1900) === 255, say: 'The reading is about 96. Print Dark and set the LED to 255.', show: 'serial' },
          { name: 'In a dim room', ms: 2000, look: { light: .5 }, pass: r => /dim/i.test(r.serial) && !/dark|bright/i.test(r.serial) && near(r.level(9, 1900), 60, 2), say: 'The reading is about 427. Print Dim and set the LED to 60.', show: 'serial' },
          { name: 'In bright light', ms: 2000, look: { light: 1 }, pass: r => /bright/i.test(r.serial) && !/dark|dim/i.test(r.serial) && r.level(9, 1900) === 0, say: 'The reading is about 969. Print Bright and switch the LED off.', show: 'serial' },
          { name: 'The light changes', ms: 4000, look: { light: .1 }, change: [{ at: 2000, light: 1 }], pass: r => /dark/i.test(r.said(0, 2000)) && /bright/i.test(r.said(2600)), say: 'Read the sensor again on every pass of loop(), so it notices the change.', show: 'serial' },
        ],
      },
    ],
  },

  thermometer: {
    first: [
      { name: 'Room at 20 °C', ms: 3000, look: { temp: 20 }, pass: r => count(numbersIn(r.serial), 67.8, 1.2) > 0, say: '20 °C is about 68 °F. That number should appear in the serial monitor.', show: 'serial' },
      { name: 'Room at 30 °C', ms: 3000, look: { temp: 30 }, pass: r => count(numbersIn(r.serial), 86.3, 1.2) > 0, say: '30 °C is about 86 °F. Check the sum: multiply by 9, divide by 5, then add 32.', show: 'serial' },
      { name: 'Still prints Celsius', ms: 3000, look: { temp: 30 }, pass: r => count(numbersIn(r.serial), 30.2, .6) > 0, say: 'Keep printing the temperature in Celsius as well.', show: 'serial' },
    ],
    more: [
      {
        title: 'Challenge: record high',
        body: 'Weather reports give the hottest temperature of the day. To find it, remember the highest value so far, and replace it when you see a bigger one.',
        instructions: ['After each reading, also print the highest temperature so far, like Max: 28.45', 'It must never go down.'],
        hints: ['Keep it in a global variable that starts very low: float highest = -100;', 'if (tempC > highest) { highest = tempC; }', 'Print it with Serial.print("Max: "); and Serial.println(highest);'],
        solution: edit(THERMO_SKETCH, ['void setup', 'float highest = -100;\n\nvoid setup'], ['  Serial.println(" C");\n', '  Serial.println(" C");\n\n  if (tempC > highest) {\n    highest = tempC;\n  }\n  Serial.print("Max: ");\n  Serial.println(highest);\n']),
        tests: [
          { name: 'Steady at 21 °C', ms: 3000, look: { temp: 21 }, pass: r => near(maxShown(r), 21, 1), say: 'Print Max: followed by the highest reading so far.', show: 'serial' },
          { name: 'Up to 30 °C, then down to 15 °C', ms: 9000, look: { temp: 20 }, change: [{ at: 3000, temp: 30 }, { at: 6000, temp: 15 }], pass: r => near(maxShown(r), 30, 1), say: 'After the room cools to 15 °C, Max should still be about 30.', show: 'serial' },
          { name: 'Below zero', ms: 3000, look: { temp: -5 }, pass: r => near(maxShown(r), -5, 1), say: 'At −5 °C the highest reading is about −5. If yours says 0, start the variable at a much lower number.', show: 'serial' },
        ],
      },
      {
        title: 'Challenge: two alarms',
        body: 'A steady light means take a look. A flashing light means act now. Give the thermometer both.',
        instructions: ['Below 25 °C, keep the LED off.', 'From 25 to 30 °C, keep it on without any flicker.', 'Above 30 °C, flash it: 250 ms on, 250 ms off.'],
        hints: ['Check for the hottest case first: if (tempC > 30) … else if (tempC > 25) … else …', 'The flash can live inside the first if: HIGH, delay(250), LOW, delay(250).', 'Take away the delay(500) at the end, or move it into the other two branches. Otherwise the LED stays off too long between flashes.'],
        solution: edit(THERMO_SKETCH, [`  if (tempC > 25) {
    digitalWrite(ledPin, HIGH);   // too warm
  } else {
    digitalWrite(ledPin, LOW);
  }
  delay(500);
`, `  if (tempC > 30) {
    digitalWrite(ledPin, HIGH);   // far too hot: flash
    delay(250);
    digitalWrite(ledPin, LOW);
    delay(250);
  } else if (tempC > 25) {
    digitalWrite(ledPin, HIGH);   // warm: steady
    delay(500);
  } else {
    digitalWrite(ledPin, LOW);
    delay(500);
  }
`]),
        tests: [
          { name: 'Room at 20 °C', ms: 3000, look: { temp: 20 }, pass: r => !r.spans(LED).length, say: 'The LED should stay off.' },
          { name: 'Room at 27 °C', ms: 4000, look: { temp: 27 }, pass: r => { const s = r.spans(LED); return s.length === 1 && s[0].from < 700 && r.isOn(LED, 3900) }, say: 'The LED should come on and stay on, without flashing.' },
          { name: 'Room at 35 °C', ms: 4000, look: { temp: 35 }, pass: r => follows(r.pattern(LED), [250, 250, 250, 250, 250, 250], 50), say: 'The LED should flash with 250 ms on and 250 ms off. Look for an extra delay().' },
        ],
      },
      {
        title: 'Write it yourself: frost alarm',
        body: 'Gardeners want to know before the frost arrives. Write a thermometer that warns when it’s nearly freezing. You’ll do the sensor maths yourself.',
        instructions: ['The TMP36 is on A0 and the LED is on pin 13.', 'Once a second, print the temperature with one decimal, like Temp: 2.1', 'Below 3 °C, switch the LED on and print Frost! as well.', 'At 3 °C or more, keep the LED off.'],
        hints: ['A reading of 1023 means 5 V. So volts = reading * 5.0 / 1023.0.', 'The TMP36 gives 0.5 V at 0 °C and 0.01 V more for each degree: tempC = (volts - 0.5) * 100.', 'Serial.println(tempC, 1) prints one decimal.'],
        starter: BLANK_SKETCH,
        solution: `// Frost alarm
const int sensorPin = A0;
const int ledPin = 13;

float readTemperature() {
  float volts = analogRead(sensorPin) * 5.0 / 1023.0;
  return (volts - 0.5) * 100.0;
}

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float tempC = readTemperature();
  Serial.print("Temp: ");
  Serial.println(tempC, 1);

  if (tempC < 3) {
    digitalWrite(ledPin, HIGH);
    Serial.println("Frost!");
  } else {
    digitalWrite(ledPin, LOW);
  }
  delay(1000);
}
`,
        tests: [
          { name: 'A mild 12 °C', ms: 5500, look: { temp: 12 }, pass: r => near(numbersIn(r.serial)[0], 12, .6) && !/frost/i.test(r.serial) && !r.spans(LED).length, say: 'Print a temperature close to 12, with no warning and the LED off.', show: 'serial' },
          { name: 'One decimal, once a second', ms: 5500, look: { temp: 12 }, pass: r => { const lines = r.serial.trim().split('\n').filter(l => /temp/i.test(l)); return lines.length >= 5 && lines.length <= 6 && lines.every(l => /temp: *-?\d+\.\d\b/i.test(l)) }, say: 'Print one line a second, like Temp: 12.1. Give Serial.print a second value to set the decimals.', show: 'serial' },
          { name: 'A cold 1 °C', ms: 3500, look: { temp: 1 }, pass: r => /frost/i.test(r.serial) && r.isOn(LED, 3400), say: 'Below 3 °C the LED should be on, and Frost! should appear.', show: 'serial' },
          { name: 'It warms up again', ms: 6000, look: { temp: -4 }, change: [{ at: 3000, temp: 8 }], pass: r => r.isOn(LED, 2900) && !r.isOn(LED, 5900) && !/frost/i.test(r.said(4200)), say: 'When it warms up, the LED should go off and the warning should stop.', show: 'serial' },
        ],
      },
    ],
  },

  'servo-dial': {
    first: [
      { name: 'Nobody touches the knob', ms: 9000, look: { pot: .3 }, pass: r => { const a = r.angles(9).map(x => x.v); return a.includes(0) && a.some(x => x >= 176) }, say: 'The arm should sweep from 0 to 180 by itself, without the knob.' },
      { name: 'A smooth sweep', ms: 9000, look: { pot: .3 }, pass: r => { const a = r.angles(9).map(x => x.v); const from = a.indexOf(0); return new Set(a.slice(from, a.findIndex((x, i) => i > from && x >= 176))).size >= 20 }, say: 'Move in small steps with a short delay, so the arm sweeps instead of jumping.' },
    ],
    more: [
      {
        title: 'Challenge: safe limits',
        body: 'Real machines have parts that bump into each other. Keep the arm inside a safe range, and turn it the opposite way to the knob.',
        instructions: ['With the knob at 0, point the arm at 150 degrees.', 'With the knob all the way up, point it at 30 degrees.', 'Everything else goes in between.'],
        hints: ['You only have to change the last two numbers of map().', 'map() can run backwards: map(reading, 0, 1023, 150, 30)'],
        solution: edit(SERVO_SKETCH, ['map(reading, 0, 1023, 0, 180);    // 0 to 180 degrees', 'map(reading, 0, 1023, 150, 30);   // backwards, inside safe limits']),
        tests: [
          { name: 'Knob at the bottom', ms: 1500, look: { pot: 0 }, pass: r => near(r.pin(9, 1400)?.servo, 150, 2), say: 'The arm should point at 150 degrees.' },
          { name: 'Knob at the top', ms: 1500, look: { pot: 1 }, pass: r => near(r.pin(9, 1400)?.servo, 30, 2), say: 'The arm should point at 30 degrees.' },
          { name: 'Knob in the middle', ms: 1500, look: { pot: .5 }, pass: r => near(r.pin(9, 1400)?.servo, 90, 3), say: 'Halfway round, the arm should point at about 90 degrees.' },
        ],
      },
      {
        title: 'Challenge: gently does it',
        body: 'Spin the knob fast and the arm jerks round. Robots look better, and last longer, when they move at a steady speed. Move one degree at a time towards the target.',
        instructions: ['Keep the current angle in a variable.', 'On each pass, move 1 degree closer to where the knob points, then wait 15 ms.', 'Stop when the arm gets there.'],
        hints: ['Rename the map() result to target, and keep int angle = 90; at the top.', 'if (angle < target) angle++; and if (angle > target) angle--;', 'Change delay(50) to delay(15).'],
        solution: `// Servo dial: a smooth arm that chases the knob
#include <Servo.h>

Servo dial;
const int potPin = A0;
int angle = 90;  // where the arm is now

void setup() {
  dial.attach(9);
}

void loop() {
  int target = map(analogRead(potPin), 0, 1023, 0, 180);
  if (angle < target) angle++;
  if (angle > target) angle--;
  dial.write(angle);
  delay(15);
}
`,
        tests: [
          { name: 'Knob turned quickly', ms: 9000, look: { pot: 0 }, change: [{ at: 4000, pot: 1 }], pass: r => { const a = r.angles(9).filter(x => x.t >= 3500).map(x => x.v); return a.length > 30 && a.every((x, i) => !i || Math.abs(x - a[i - 1]) <= 5) }, say: 'The arm jumped. Change the angle by 1 degree on each pass instead of writing the target straight away.' },
          { name: 'It gets there', ms: 9000, look: { pot: 0 }, change: [{ at: 4000, pot: 1 }], pass: r => near(r.pin(9, 3900)?.servo, 0, 2) && near(r.pin(9, 8900)?.servo, 180, 2), say: 'The arm should reach the angle that the knob asks for: 0 at the bottom and 180 at the top.' },
          { name: 'Then stays still', ms: 9000, look: { pot: .25 }, pass: r => r.angles(9).filter(x => x.t > 6000).length === 0, say: 'When the arm reaches the target, it should stop moving.' },
        ],
      },
      {
        title: 'Write it yourself: greenhouse vent',
        body: 'A greenhouse vent has three positions. Write a sketch that uses the knob to choose one, and says which it is.',
        instructions: ['The servo signal is on pin 9 and the knob is on A0.', 'Lowest third of the knob: 0 degrees, print Closed.', 'Middle third: 90 degrees, print Half.', 'Top third: 180 degrees, print Open.', 'Print the word only when the position changes.'],
        hints: ['Start with #include <Servo.h> and Servo vent; at the top, then vent.attach(9); in setup().', 'The knob gives 0 to 1023, so reading / 342 is 0, 1 or 2.', 'Keep int lastPosition = -1; and only move and print when the position is different.'],
        starter: BLANK_SKETCH,
        solution: `// Greenhouse vent with three positions
#include <Servo.h>

Servo vent;
const int potPin = A0;
int lastPosition = -1;

void setup() {
  vent.attach(9);
  Serial.begin(9600);
}

void loop() {
  int position = analogRead(potPin) / 342;  // 0, 1 or 2
  if (position != lastPosition) {
    vent.write(position * 90);
    if (position == 0) {
      Serial.println("Closed");
    } else if (position == 1) {
      Serial.println("Half");
    } else {
      Serial.println("Open");
    }
    lastPosition = position;
  }
  delay(50);
}
`,
        tests: [
          { name: 'Knob at 10%', ms: 2000, look: { pot: .1 }, pass: r => r.pin(9, 1900)?.servo === 0 && /closed/i.test(r.serial), say: 'Point the servo at 0 degrees and print Closed.', show: 'serial' },
          { name: 'Knob at 50%', ms: 2000, look: { pot: .5 }, pass: r => near(r.pin(9, 1900)?.servo, 90, 1) && /half/i.test(r.serial), say: 'Point the servo at 90 degrees and print Half.', show: 'serial' },
          { name: 'Knob at 90%', ms: 2000, look: { pot: .9 }, pass: r => near(r.pin(9, 1900)?.servo, 180, 1) && /open/i.test(r.serial), say: 'Point the servo at 180 degrees and print Open.', show: 'serial' },
          { name: 'Prints only on a change', ms: 8000, look: { pot: .1 }, change: [{ at: 3000, pot: .15 }, { at: 5000, pot: .9 }], pass: r => (r.serial.match(/closed/gi) ?? []).length === 1 && (r.serial.match(/open/gi) ?? []).length === 1, say: 'Each word should appear once, when the vent moves. Compare the new position with the last one.', show: 'serial' },
        ],
      },
    ],
  },

  fan: {
    more: [
      {
        title: 'Challenge: quieter room',
        body: 'The fan starts at 24 °C, which is too soon if you’re trying to sleep. Change when it starts, and keep the speeds that go with it.',
        instructions: ['Start the fan above 28 °C, instead of 24.', 'It should start at 120 and reach full speed at 35 °C.'],
        hints: ['The number 24 appears twice in loop().', 'One is in the if. The other is the first number in map() after tempC.'],
        solution: edit(FAN_SKETCH, ['tempC > 24', 'tempC > 28'], ['map(tempC, 24, 35,', 'map(tempC, 28, 35,']),
        tests: [
          { name: 'Room at 26 °C', ms: 2000, look: { temp: 26 }, pass: r => !r.isOn(9, 1900), say: 'The fan should be off until it gets above 28 °C.' },
          { name: 'Room at 29 °C', ms: 2000, look: { temp: 29 }, pass: r => near(r.level(9, 1900), 140, 15), say: 'Just above 28 °C the fan should run slowly, a little over 120. Change the number in map() too.' },
          { name: 'Room at 38 °C', ms: 2000, look: { temp: 38 }, pass: r => r.level(9, 1900) === 255, say: 'Above 35 °C the fan should be at full speed.' },
        ],
      },
      {
        title: 'Challenge: kick start',
        body: 'A motor needs more push to start than to keep turning. Many fans get a short burst of full power, then settle down to the speed you want.',
        instructions: ['When the fan goes from stopped to running, write 255 for 300 ms first.', 'Then drop to the normal speed.', 'Don’t kick it again while it’s already running.'],
        hints: ['You have to remember the last speed: int lastSpeed = 0; at the top.', 'A start is when speed > 0 and lastSpeed == 0.', 'After the usual analogWrite, save lastSpeed = speed;'],
        solution: edit(FAN_SKETCH, ['void setup', 'int lastSpeed = 0;\n\nvoid setup'], ['  analogWrite(fanPin, speed);\n', '  if (speed > 0 && lastSpeed == 0) {\n    analogWrite(fanPin, 255);   // a push to get it turning\n    delay(300);\n  }\n  analogWrite(fanPin, speed);\n  lastSpeed = speed;\n']),
        tests: [
          { name: 'Room at 20 °C', ms: 3000, look: { temp: 20 }, pass: r => !r.spans(9).length, say: 'A cool room shouldn’t start the fan at all.' },
          { name: 'It warms up to 27 °C', ms: 6000, look: { temp: 20 }, change: [{ at: 2000, temp: 27 }], pass: r => { const on = r.levels(9).filter(x => x.v > 0); return on[0]?.v === 255 && near(on[1]?.t - on[0].t, 300, 60) }, say: 'The fan should start with 255 for 300 ms.' },
          { name: 'Then the normal speed', ms: 6000, look: { temp: 20 }, change: [{ at: 2000, temp: 27 }], pass: r => near(r.level(9, 5900), 156, 15) && r.levels(9).filter(x => x.v === 255).length === 1, say: 'After the kick the fan should settle at its normal speed, about 156. It shouldn’t get another kick.' },
        ],
      },
      {
        title: 'Challenge: make up your mind',
        body: 'Near 24 °C the fan keeps starting and stopping. Thermostats solve this with a gap: one temperature to start at, and a lower one to stop at.',
        instructions: ['Start the fan above 26 °C.', 'Keep it going until the room is below 23 °C.', 'Any speed will do while it runs.'],
        hints: ['Keep bool running = false; at the top.', 'if (tempC > 26) running = true; and if (tempC < 23) running = false;', 'Then: int speed = running ? 200 : 0;'],
        solution: `// Fan controller with a gap between start and stop
const int sensorPin = A0;
const int fanPin = 9;
bool running = false;

void setup() {
  pinMode(fanPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float volts = analogRead(sensorPin) * (5.0 / 1023.0);
  float tempC = (volts - 0.5) * 100.0;

  if (tempC > 26) running = true;
  if (tempC < 23) running = false;

  int speed = running ? 200 : 0;
  analogWrite(fanPin, speed);

  Serial.print(tempC);
  Serial.print(" C   fan ");
  Serial.println(speed);
  delay(500);
}
`,
        tests: [
          { name: 'From 20 °C up to 24.5 °C', ms: 5000, look: { temp: 20 }, change: [{ at: 2000, temp: 24.5 }], pass: r => !r.spans(9).length, say: 'It never went above 26 °C, so the fan should stay off.' },
          { name: 'Up to 29 °C', ms: 5000, look: { temp: 20 }, change: [{ at: 2000, temp: 29 }], pass: r => r.level(9, 4900) >= 60, say: 'Above 26 °C the fan should be running.' },
          { name: 'Back down to 24.5 °C', ms: 7000, look: { temp: 29 }, change: [{ at: 3000, temp: 24.5 }], pass: r => r.level(9, 6900) >= 60, say: 'The room hasn’t dropped below 23 °C yet, so the fan should keep running.' },
          { name: 'Down to 21 °C', ms: 8000, look: { temp: 29 }, change: [{ at: 3000, temp: 24.5 }, { at: 5000, temp: 21 }], pass: r => !r.isOn(9, 7900), say: 'Below 23 °C the fan should stop.' },
        ],
      },
      {
        title: 'Write it yourself: three-speed fan',
        body: 'Write a simpler controller from an empty page: off, low and high. You’ll need the temperature sum from the sensor’s datasheet again.',
        instructions: ['The TMP36 is on A0 and the transistor is on pin 9.', 'Below 22 °C: off. From 22 to 28 °C: half power, 128. Above 28 °C: full power, 255.', 'Twice a second, print Off, Low or High.'],
        hints: ['volts = analogRead(A0) * 5.0 / 1023.0, and tempC = (volts - 0.5) * 100.', 'Use float for both, or you lose the part after the point.', 'Three choices need if, else if and else. Print and write the speed in each one.'],
        starter: BLANK_SKETCH,
        solution: `// Three-speed fan
const int sensorPin = A0;
const int fanPin = 9;

void setup() {
  pinMode(fanPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float volts = analogRead(sensorPin) * 5.0 / 1023.0;
  float tempC = (volts - 0.5) * 100.0;

  if (tempC < 22) {
    analogWrite(fanPin, 0);
    Serial.println("Off");
  } else if (tempC <= 28) {
    analogWrite(fanPin, 128);
    Serial.println("Low");
  } else {
    analogWrite(fanPin, 255);
    Serial.println("High");
  }
  delay(500);
}
`,
        tests: [
          { name: 'Room at 18 °C', ms: 2000, look: { temp: 18 }, pass: r => !r.isOn(9, 1900) && /off/i.test(r.serial) && !/low|high/i.test(r.serial), say: 'The fan should be off, and the message should be Off.', show: 'serial' },
          { name: 'Room at 25 °C', ms: 2000, look: { temp: 25 }, pass: r => near(r.level(9, 1900), 128, 2) && /low/i.test(r.serial) && !/off|high/i.test(r.serial), say: 'Write 128 to pin 9 and print Low.', show: 'serial' },
          { name: 'Room at 33 °C', ms: 2000, look: { temp: 33 }, pass: r => r.level(9, 1900) === 255 && /high/i.test(r.serial) && !/off|low/i.test(r.serial), say: 'Write 255 to pin 9 and print High.', show: 'serial' },
          { name: 'It cools down', ms: 5000, look: { temp: 33 }, change: [{ at: 2000, temp: 18 }], pass: r => r.isOn(9, 1900) && !r.isOn(9, 4900), say: 'When it cools down, the fan should stop. Read the sensor on every pass of loop().' },
        ],
      },
    ],
  },

  weather: {
    first: [
      { name: 'Pressure at 1020 hPa', ms: 6000, look: { pressure: 1020 }, pass: r => !/rain/i.test(r.screen()) && /1020/.test(r.screen()), say: 'In good weather the LCD should show the pressure, with no rain warning.', show: 'lcd' },
      { name: 'Pressure at 985 hPa', ms: 6000, look: { pressure: 985 }, pass: r => /rain\?/i.test(r.screen().split('\n')[1] ?? ''), say: 'Below 1000 hPa, Rain? should appear on the second row.', show: 'lcd' },
      { name: 'The pressure still shows', ms: 6000, look: { pressure: 985 }, pass: r => /985/.test(r.screen()), say: 'Keep the pressure on the screen next to the warning. Move the cursor past it first.', show: 'lcd' },
    ],
    more: [
      {
        title: 'Challenge: taking turns',
        body: 'Sixteen characters fill up fast. When there’s no room for everything, screens take turns. Show the temperature in Celsius, then in Fahrenheit.',
        instructions: ['On the first row, switch between Celsius and Fahrenheit each time the screen updates.', 'Show them with one decimal, like 20.0 C and 68.0 F.', 'Keep the pressure on the second row.'],
        hints: ['Keep bool showF = false; at the top, and flip it at the end of loop() with showF = !showF;', 'Fahrenheit is temp * 9.0 / 5.0 + 32.', 'Only the two lines that print temp and " C  " go inside the if and else.'],
        solution: edit(WEATHER_SKETCH, ['Adafruit_BME280 bme;\n', 'Adafruit_BME280 bme;\nbool showF = false;\n'], ['  lcd.print(temp, 1);\n  lcd.print(" C  ");\n', '  if (showF) {\n    lcd.print(temp * 9.0 / 5.0 + 32, 1);\n    lcd.print(" F  ");\n  } else {\n    lcd.print(temp, 1);\n    lcd.print(" C  ");\n  }\n  showF = !showF;\n']),
        tests: [
          { name: 'Celsius', ms: 12_000, look: { temp: 20 }, pass: r => r.lcd.some(x => /20\.0 *C/.test(x.text)), say: 'The LCD should show 20.0 C part of the time.', show: 'lcd' },
          { name: 'Fahrenheit', ms: 12_000, look: { temp: 20 }, pass: r => r.lcd.some(x => /68\.0 *F/.test(x.text)), say: '20 °C is 68.0 F. It should appear part of the time.', show: 'lcd' },
          { name: 'They keep swapping', ms: 16_000, look: { temp: 20 }, pass: r => { const seen = r.lcd.map(x => /\d *C/.test(x.text) ? 'C' : /\d *F/.test(x.text) ? 'F' : '').filter(Boolean); return seen.filter((x, i) => x !== seen[i - 1]).length >= 5 }, say: 'The screen should keep swapping between the two. Flip a variable on each pass.' },
          { name: 'Pressure on the second row', ms: 8000, look: { pressure: 1013 }, pass: r => /1013/.test(r.screen().split('\n')[1] ?? ''), say: 'The second row should still show the pressure.', show: 'lcd' },
        ],
      },
      {
        title: 'Challenge: rising or falling',
        body: 'Forecasters care less about the pressure itself than about which way it’s going. Falling pressure means bad weather is on its way.',
        instructions: ['Remember the pressure from the last pass.', 'If it’s at least 1 hPa higher now, print Up after the pressure.', 'If it’s at least 1 hPa lower, print Down.', 'Otherwise print nothing.'],
        hints: ['Keep float lastPressure = 0; at the top.', 'The first pass has nothing to compare with. Skip it by checking lastPressure > 0.', 'Save lastPressure = pressure; at the very end, after you’ve compared them.'],
        solution: edit(WEATHER_SKETCH, ['Adafruit_BME280 bme;\n', 'Adafruit_BME280 bme;\nfloat lastPressure = 0;\n'], ['  lcd.print(" hPa");\n', '  lcd.print(" hPa");\n  if (lastPressure > 0) {\n    if (pressure >= lastPressure + 1) {\n      lcd.print(" Up");\n    } else if (pressure <= lastPressure - 1) {\n      lcd.print(" Down");\n    }\n  }\n  lastPressure = pressure;\n']),
        tests: [
          { name: 'Steady pressure', ms: 9000, look: { pressure: 1010 }, pass: r => !r.lcd.some(x => /up|down/i.test(x.text)), say: 'The pressure didn’t change, so neither word should appear. Check the first pass too.', show: 'lcd' },
          { name: 'It rises by 8 hPa', ms: 10_000, look: { pressure: 1000 }, change: [{ at: 5000, pressure: 1008 }], pass: r => r.lcd.some(x => x.t >= 5000 && /up/i.test(x.text)) && !r.lcd.some(x => /down/i.test(x.text)), say: 'Up should appear after the pressure goes up.' },
          { name: 'It falls by 8 hPa', ms: 10_000, look: { pressure: 1020 }, change: [{ at: 5000, pressure: 1012 }], pass: r => r.lcd.some(x => x.t >= 5000 && /down/i.test(x.text)) && !r.lcd.some(x => /\bup/i.test(x.text)), say: 'Down should appear after the pressure drops.' },
          { name: 'Steady again', ms: 14_000, look: { pressure: 1020 }, change: [{ at: 5000, pressure: 1012 }], pass: r => /1012/.test(r.screen()) && !/up|down/i.test(r.screen()), say: 'Once the pressure settles, the word should disappear. Save the new pressure on every pass.', show: 'lcd' },
        ],
      },
      {
        title: 'Write it yourself: damp detector',
        body: 'Damp rooms grow mould. Write a display that shows the humidity and says what it means. The library lines are there, and the rest is up to you.',
        instructions: ['The LCD is at address 0x27 and the BME280 is at 0x76.', 'On the first row, show the humidity as a whole number, like Humidity 45%', 'On the second row, show Dry below 40, Comfy from 40 to 60, and Damp above 60.', 'Update it every second or two.'],
        hints: ['In setup(): lcd.init(); lcd.backlight(); and bme.begin(0x76);', 'float h = bme.readHumidity(); then lcd.print(h, 0) prints no decimals.', 'lcd.clear() at the start of each update, or old letters stay behind.', 'lcd.setCursor(0, 1) moves to the start of the second row.'],
        starter: `// Damp detector: write the rest yourself
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Adafruit_BME280.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
Adafruit_BME280 bme;

void setup() {

}

void loop() {

}
`,
        solution: `// Damp detector
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Adafruit_BME280.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
Adafruit_BME280 bme;

void setup() {
  lcd.init();
  lcd.backlight();
  bme.begin(0x76);
}

void loop() {
  float humidity = bme.readHumidity();

  lcd.clear();
  lcd.print("Humidity ");
  lcd.print(humidity, 0);
  lcd.print("%");

  lcd.setCursor(0, 1);
  if (humidity < 40) {
    lcd.print("Dry");
  } else if (humidity <= 60) {
    lcd.print("Comfy");
  } else {
    lcd.print("Damp");
  }
  delay(1000);
}
`,
        tests: [
          { name: 'Humidity at 50%', ms: 5000, look: { humidity: 50 }, pass: r => { const [a, b] = r.screen().split('\n'); return /\b50 *%/.test(a) && /comfy/i.test(b ?? '') }, say: 'Show 50% on the first row and Comfy on the second.', show: 'lcd' },
          { name: 'Humidity at 30%', ms: 5000, look: { humidity: 30 }, pass: r => { const [a, b] = r.screen().split('\n'); return /\b30 *%/.test(a) && /dry/i.test(b ?? '') }, say: 'Show 30% on the first row and Dry on the second.', show: 'lcd' },
          { name: 'From 50% to 80%', ms: 8000, look: { humidity: 50 }, change: [{ at: 4000, humidity: 80 }], pass: r => /\b80 *%/.test(r.screen()) && /^damp *$/im.test(r.screen()), say: 'After the change the second row should say only Damp. If you see extra letters, clear the screen first.', show: 'lcd' },
        ],
      },
    ],
  },

  'reaction-timer': {
    first: [
      { name: 'First round: 400 ms', ms: 6500, react: { pin: LED, after: [400] }, pass: r => count(numbersIn(r.serial), 400, 20) >= 2, say: 'After the first press, the best score is that first time. Print it as well.', show: 'serial' },
      { name: 'Three rounds: 400, 200, 300 ms', ms: 19_000, react: { pin: LED, after: [400, 200, 300] }, pass: r => count(numbersIn(r.serial), 200, 20) >= 2 && count(numbersIn(r.serial), 300, 20) === 1, say: 'The best score should be about 200 and stay there after the slower 300 ms round.', show: 'serial' },
    ],
    more: [
      {
        title: 'Challenge: catch the cheats',
        body: 'The sketch ignores a press that comes too early, so you can hammer the button and hope. The interrupt already saw it. Now use that.',
        instructions: ['If the button was pressed during the random wait, print Too soon!', 'Skip the rest of that round: don’t light the LED.', 'Then carry on with the next round.'],
        hints: ['Set pressed = false; before the random delay, not after it.', 'After the delay, check if (pressed).', 'return; leaves loop() early, and loop() then starts again.'],
        solution: edit(REACTION_SKETCH, ['  delay(random(2000, 5000));      // wait a random time\n  pressed = false;                // ignore any early presses\n', '  pressed = false;                // a fresh round\n  delay(random(2000, 5000));      // wait a random time\n  if (pressed) {\n    Serial.println("Too soon!");\n    return;                       // start again\n  }\n']),
        tests: [
          { name: 'An honest player', ms: 12_000, react: { pin: LED, after: [250, 250] }, pass: r => !/soon/i.test(r.serial) && count(numbersIn(r.serial), 250, 20) >= 1, say: 'A press after the light should give a time as before, with no complaint.', show: 'serial' },
          { name: 'A press during the wait', ms: 5000, press: [[700, 850]], pass: r => /too soon/i.test(r.serial), say: 'Print Too soon! when the button was pressed before the LED came on.', show: 'serial' },
          { name: 'No light for a cheat', ms: 5000, press: [[700, 850]], pass: r => { const at = r.prints.find(p => /soon/i.test(p.text))?.t ?? 0; return at > 0 && !r.spans(LED).some(s => s.from <= at + 500) }, say: 'After an early press, skip the round without lighting the LED.' },
          { name: 'The next round is fair', ms: 13_000, press: [[700, 850]], react: { pin: LED, after: [300] }, pass: r => (r.serial.match(/soon/gi) ?? []).length === 1 && count(numbersIn(r.serial), 300, 20) >= 1, say: 'After Too soon!, the next round should work normally. Set pressed back to false.', show: 'serial' },
        ],
      },
      {
        title: 'Challenge: average of five',
        body: 'One lucky press doesn’t prove much. Scientists repeat a measurement and take the average. Do the same with five rounds.',
        instructions: ['Add up the times of five successful rounds.', 'After the fifth, print the average, like Average: 312 ms', 'Then start a new set of five.'],
        hints: ['You need two globals: unsigned long total = 0; and int rounds = 0;', 'Inside if (pressed), add the time to total and add 1 to rounds.', 'When rounds == 5, print total / 5, then set both back to 0.'],
        solution: edit(REACTION_SKETCH, ['volatile bool pressed = false;\n', 'volatile bool pressed = false;\nunsigned long total = 0;\nint rounds = 0;\n'], ['    Serial.println(" ms");\n', '    Serial.println(" ms");\n    total += pressedAt - litAt;\n    rounds++;\n    if (rounds == 5) {\n      Serial.print("Average: ");\n      Serial.print(total / 5);\n      Serial.println(" ms");\n      total = 0;\n      rounds = 0;\n    }\n']),
        tests: [
          { name: 'Two rounds', ms: 11_500, react: { pin: LED, after: [200, 300] }, pass: r => !/average/i.test(r.serial), say: 'Don’t print an average until five rounds are done.', show: 'serial' },
          { name: 'Five rounds', ms: 30_000, react: { pin: LED, after: [200, 250, 300, 350, 400] }, pass: r => near(averages(r)[0], 300, 15), say: 'The five times were 200, 250, 300, 350 and 400 ms. Their average is 300.', show: 'serial' },
          { name: 'A second set of five', ms: 58_000, react: { pin: LED, after: [200, 200, 200, 200, 200, 400, 400, 400, 400, 400] }, pass: r => averages(r).length === 2 && near(averages(r)[1], 400, 15), say: 'The second set was slower, at 400 ms. Set the total and the count back to 0 after each average.', show: 'serial' },
        ],
      },
      {
        title: 'Write it yourself: stopwatch',
        body: 'Write a stopwatch with one button. Press to start, press again to stop. You can use an interrupt or read the button in loop().',
        instructions: ['The button is on pin 2 and the LED is on pin 13.', 'The first press starts the time and lights the LED.', 'The next press stops it, switches the LED off and prints the seconds with two decimals, like 2.50', 'It should work again and again.'],
        hints: ['Save the start with startedAt = millis(); and keep a bool running.', 'Notice the moment the button goes down by comparing it with the last reading.', 'Milliseconds divided by 1000.0 gives seconds. Serial.println(x, 2) prints two decimals.'],
        starter: BLANK_SKETCH,
        solution: `// One-button stopwatch
const int buttonPin = 2;
const int ledPin = 13;

bool running = false;
unsigned long startedAt = 0;
int last = HIGH;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int state = digitalRead(buttonPin);
  if (state == LOW && last == HIGH) {
    if (!running) {
      startedAt = millis();
    } else {
      Serial.println((millis() - startedAt) / 1000.0, 2);
    }
    running = !running;
    digitalWrite(ledPin, running);
  }
  last = state;
  delay(10);
}
`,
        tests: [
          { name: 'Start', ms: 2500, press: [[1000, 1120]], pass: r => !r.isOn(LED, 900) && r.isOn(LED, 1300) && r.isOn(LED, 2400), say: 'The first press should light the LED, and it should stay lit.' },
          { name: 'Stop after 2.5 seconds', ms: 5000, press: [[1000, 1120], [3500, 3620]], pass: r => near(numbersIn(r.serial).at(-1), 2.5, .06) && !r.isOn(LED, 4500), say: 'The second press should print about 2.50 and switch the LED off.', show: 'serial' },
          { name: 'Two decimals', ms: 5000, press: [[1000, 1120], [3500, 3620]], pass: r => /\d\.\d\d\b/.test(r.serial), say: 'Print the time with two decimals: Serial.println(seconds, 2);', show: 'serial' },
          { name: 'A second go', ms: 9000, press: [[1000, 1120], [3500, 3620], [5000, 5120], [6000, 6120]], pass: r => near(numbersIn(r.serial).at(-1), 1, .06), say: 'The second run lasted 1 second. Save a new start time whenever the stopwatch starts.', show: 'serial' },
        ],
      },
    ],
  },
}

function maxShown(r: Recording) {
  const all = [...r.serial.matchAll(/max\D*?(-?\d+(?:\.\d+)?)/gi)]
  return all.length ? Number(all.at(-1)![1]) : undefined
}
function averages(r: Recording) {
  return [...r.serial.matchAll(/average\D*(\d+)/gi)].map(m => Number(m[1]))
}
