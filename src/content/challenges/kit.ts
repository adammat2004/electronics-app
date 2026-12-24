import { near, numbersIn, type Recording } from '../../sim/marker'
import { GAUGE_SKETCH, LAMP_SKETCH, PARKING_SKETCH, ROVER_SKETCH, SECURITY_SKETCH, TURNTABLE_SKETCH } from '../kitsketches'
import { BLANK_SKETCH, edit, type ProjectChallenges } from './types'

const BUZZER = 12
const RELAY = 7
const LAMP = 26
const MOTOR = 8

/** Positions where the motor rests for a while, in steps. */
const rests = (r: Recording, atLeast = 300) => r.runs(p => p[MOTOR]?.steps ?? 0).filter(s => s.ms >= atLeast)
/** How much of a stretch of time a pin was on, from 0 to 1. */
const share = (r: Recording, pin: number, from: number, to: number) =>
  r.spans(pin).reduce((sum, s) => sum + Math.max(0, Math.min(to, s.to) - Math.max(from, s.from)), 0) / (to - from)
const body = (r: Recording, n: number) => r.pages[n]?.body.trim() ?? ''

/** Stretches where the rover did one thing, such as spinning left. */
const moves = (r: Recording) => {
  const kind = (l: number, x: number) => !l && !x ? 'stop' : l > 0 && x > 0 ? 'forward' : l < 0 && x < 0 ? 'back' : l > x ? 'right' : 'left'
  const out: { kind: string; from: number; ms: number }[] = []
  for (const s of r.robot) {
    const k = kind(s.left, s.right)
    const last = out.at(-1)
    if (last?.kind === k) last.ms = s.t - last.from
    else out.push({ kind: k, from: s.t, ms: 0 })
  }
  return out
}
const bumped = (r: Recording) => r.robot.filter(s => s.stuck).length / Math.max(1, r.robot.length)
const distance = (r: Recording) => r.robot.reduce((sum, s, i, all) => sum + (i ? Math.hypot(s.x - all[i - 1].x, s.y - all[i - 1].y) : 0), 0)

export const KIT_CHALLENGES: Record<string, ProjectChallenges> = {
  'parking-sensor': {
    first: [
      { name: 'Car 5 cm away', ms: 2000, look: { distance: 5 }, pass: r => share(r, 13, 1000, 2000) > .95, say: 'Closer than 10 cm, the warning light on pin 13 should be on.' },
      { name: 'Car 50 cm away', ms: 2000, look: { distance: 50 }, pass: r => !r.spans(13).length, say: 'At 50 cm the warning light should be off.' },
      { name: 'Car backs in, then leaves', ms: 6000, look: { distance: 60 }, change: [{ at: 2000, distance: 6 }, { at: 4000, distance: 80 }], pass: r => r.isOn(13, 3800) && !r.isOn(13, 5800), say: 'The light should go off again when the car moves away. Switch it LOW when nothing is close.' },
    ],
    more: [
      {
        title: 'Challenge: rising pitch',
        body: 'Beeps that get faster are good. Beeps that also get higher are hard to ignore. map() can turn a distance into a frequency, the same way it makes the delay.',
        instructions: ['Beep at 500 Hz when the car is 100 cm away.', 'Rise to 2000 Hz as the distance gets to 0.', 'Keep the beeps speeding up as before.'],
        hints: ['The frequency is the second value of tone().', 'It runs backwards: map(cm, 0, 100, 2000, 500)'],
        solution: edit(PARKING_SKETCH, ['    tone(buzzer, 1500, 60);              // a 60 ms beep', '    tone(buzzer, map(cm, 0, 100, 2000, 500), 60);  // closer = higher']),
        tests: [
          { name: 'Car 80 cm away', ms: 3000, look: { distance: 80 }, pass: r => near(r.tones(BUZZER)[0]?.hz, 800, 40), say: 'At 80 cm the beep should be about 800 Hz.' },
          { name: 'Car 20 cm away', ms: 3000, look: { distance: 20 }, pass: r => near(r.tones(BUZZER)[0]?.hz, 1700, 40), say: 'At 20 cm the beep should be about 1700 Hz.' },
          { name: 'Closer still means faster', ms: 6000, look: { distance: 80 }, change: [{ at: 3000, distance: 15 }], pass: r => { const n = (a: number, b: number) => r.tones(BUZZER).filter(x => x.from >= a && x.from < b).length; return n(3500, 6000) > n(0, 2500) * 1.5 }, say: 'The beeps should still come faster as the car gets closer.' },
        ],
      },
      {
        title: 'Challenge: stop now',
        body: 'Real parking sensors change to one long tone when you’re about to touch. That needs no gaps between beeps, and a way to make the noise stop.',
        instructions: ['Closer than 10 cm, play one tone without any gaps.', 'From 10 to 100 cm, beep as before.', 'Beyond 100 cm, be silent.'],
        hints: ['Without its third value, tone(buzzer, 1500) plays until you stop it.', 'noTone(buzzer) stops it. You need that when the car moves away.', 'Check for the closest case first: if (cm > 0 && cm < 10) … else if (cm > 0 && cm < 100) … else …'],
        solution: edit(PARKING_SKETCH, ['  if (cm > 0 && cm < 100) {', '  if (cm > 0 && cm < 10) {\n    tone(buzzer, 1500);                  // no time limit: keep going\n    delay(60);\n  } else if (cm > 0 && cm < 100) {'], ['  } else {\n    delay(200);', '  } else {\n    noTone(buzzer);\n    delay(200);']),
        tests: [
          { name: 'Car 6 cm away', ms: 3000, look: { distance: 6 }, pass: r => share(r, BUZZER, 1000, 3000) > .97, say: 'The tone should have no gaps. Leave out the length in tone(), or make each one longer than the delay after it.' },
          { name: 'Car 50 cm away', ms: 4000, look: { distance: 50 }, pass: r => { const n = r.tones(BUZZER).length; return n >= 4 && share(r, BUZZER, 1000, 4000) < .4 }, say: 'At 50 cm it should still beep, with gaps in between.' },
          { name: 'From 6 cm to 140 cm', ms: 5000, look: { distance: 6 }, change: [{ at: 2500, distance: 140 }], pass: r => share(r, BUZZER, 3200, 5000) === 0, say: 'The tone kept playing after the car left. Stop it with noTone(buzzer).' },
          { name: 'From 6 cm to 50 cm', ms: 6000, look: { distance: 6 }, change: [{ at: 2500, distance: 50 }], pass: r => share(r, BUZZER, 3500, 6000) < .4, say: 'When the car moves from 6 to 50 cm, the long tone should turn back into beeps.' },
        ],
      },
      {
        title: 'Write it yourself: hand counter',
        body: 'Use the sensor for something else. Count how many times a hand comes close, without touching anything. Write it all, including the ping.',
        instructions: ['TRIG is on pin 7, ECHO on pin 6 and the LED on pin 13.', 'When something comes closer than 20 cm, add one and print the total, like Count: 1', 'Count it once, however long it stays there.', 'Light the LED while something is closer than 20 cm.'],
        hints: ['A ping is: TRIG HIGH, delayMicroseconds(10), TRIG LOW. Then pulseIn(6, HIGH, 30000) gives the echo time in µs.', 'Divide the echo time by 58.0 to get centimetres. 0 means nothing answered.', 'Keep bool wasNear = false; at the top. Count when it’s near now and wasn’t near last time.', 'Wait about 60 ms between pings.'],
        starter: BLANK_SKETCH,
        solution: `// Count hands without touching
const int trigPin = 7;
const int echoPin = 6;
const int ledPin = 13;

int count = 0;
bool wasNear = false;

float readDistance() {
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  return pulseIn(echoPin, HIGH, 30000) / 58.0;
}

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float cm = readDistance();
  bool isNear = cm > 0 && cm < 20;

  if (isNear && !wasNear) {
    count++;
    Serial.print("Count: ");
    Serial.println(count);
  }
  digitalWrite(ledPin, isNear);
  wasNear = isNear;
  delay(60);
}
`,
        tests: [
          { name: 'Nothing nearby', ms: 2000, look: { distance: 90 }, pass: r => !/count: *[1-9]/i.test(r.serial) && !r.spans(13).length, say: 'At 90 cm nothing should be counted, and the LED should be off.', show: 'serial' },
          { name: 'One hand stays there', ms: 5000, look: { distance: 90 }, change: [{ at: 1000, distance: 12 }], pass: r => counts(r).join() === '1' && r.isOn(13, 4900), say: 'One hand should print Count: 1 once, and the LED should stay on.', show: 'serial' },
          { name: 'Three hands', ms: 8000, look: { distance: 90 }, change: [1000, 3000, 5000].flatMap(at => [{ at, distance: 12 }, { at: at + 1000, distance: 90 }]), pass: r => counts(r).join() === '1,2,3' && !r.isOn(13, 7500), say: 'Three hands should print 1, 2 and 3. The LED should go off between them.', show: 'serial' },
        ],
      },
    ],
  },

  'security-light': {
    first: [
      { name: 'Movement in the dark', ms: 4000, look: { light: .2 }, change: [{ at: 1000, motion: true }], pass: r => !r.isOn(RELAY, 900) && r.isOn(RELAY, 3000), say: 'In the dark, movement should switch the lamp on.' },
      { name: 'Movement in daylight', ms: 4000, look: { light: 1 }, change: [{ at: 1000, motion: true }], pass: r => !r.spans(RELAY).length, say: 'In daylight the relay should stay off. Check that light is below 400 as well.' },
      { name: 'They walk away', ms: 8000, look: { light: .2 }, change: [{ at: 1000, motion: true }, { at: 1500, motion: false }], pass: r => r.isOn(RELAY, 3000) && !r.isOn(RELAY, 7500), say: 'The lamp should still go off a few seconds after the last movement.' },
    ],
    more: [
      {
        title: 'Challenge: count the visitors',
        body: 'Was it a cat or a crowd? Keep a count of how many times the lamp has come on.',
        instructions: ['Each time the lamp switches on, add one and print the total, like Visitors: 1', 'More movement while the lamp is already on doesn’t count.'],
        hints: ['The sketch already has a place that runs only when the lamp comes on: if (!lampOn).', 'Put visitors++; and the two print lines in there.', 'Declare int visitors = 0; at the top.'],
        solution: edit(SECURITY_SKETCH, ['bool lampOn = false;\n', 'bool lampOn = false;\nint visitors = 0;\n'], ['      Serial.println("Motion! Lamp on");\n', '      Serial.println("Motion! Lamp on");\n      visitors++;\n      Serial.print("Visitors: ");\n      Serial.println(visitors);\n']),
        tests: [
          { name: 'One visitor', ms: 7000, change: [{ at: 1000, motion: true }, { at: 1500, motion: false }], pass: r => visitors(r).join() === '1', say: 'Print Visitors: 1 once, when the lamp comes on.', show: 'serial' },
          { name: 'Someone who hangs about', ms: 9000, change: [{ at: 1000, motion: true }, { at: 6000, motion: false }], pass: r => visitors(r).join() === '1', say: 'The lamp was on the whole time, so this is one visitor.', show: 'serial' },
          { name: 'Two visitors', ms: 15_000, change: [{ at: 1000, motion: true }, { at: 1300, motion: false }, { at: 9000, motion: true }, { at: 9300, motion: false }], pass: r => visitors(r).join() === '1,2', say: 'The lamp went off in between, so the second visitor should make it 2.', show: 'serial' },
        ],
      },
      {
        title: 'Challenge: stuck sensor',
        body: 'A branch waving in the wind could keep the lamp on all night. Add a limit, so one long disturbance can’t do that.',
        instructions: ['If the lamp has been on for 10 seconds, switch it off, even if there’s still movement.', 'Then ignore movement until the sensor has gone quiet.', 'After that, work normally again.'],
        hints: ['Save when the lamp came on: unsigned long onSince. Set it where the sketch prints Motion!', 'Keep bool blocked = false; for “ignore the sensor”. Set it to true when the 10 seconds are up.', 'When the PIR reads LOW, set blocked = false;', 'Only start the lamp if there’s movement and !blocked.'],
        solution: `// Security light with a 10-second limit
const int pirPin = 2;
const int relayPin = 7;
const unsigned long onTime = 2000;    // stay on this long after the last movement
const unsigned long maxTime = 10000;  // but never longer than this

unsigned long lastMotion = 0;
unsigned long onSince = 0;
bool lampOn = false;
bool blocked = false;  // true while a stuck sensor is ignored

void setup() {
  pinMode(pirPin, INPUT);
  pinMode(relayPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  bool motion = digitalRead(pirPin) == HIGH;

  if (!motion) {
    blocked = false;
  }
  if (motion && !blocked) {
    lastMotion = millis();
    if (!lampOn) {
      Serial.println("Motion! Lamp on");
      onSince = millis();
    }
    lampOn = true;
  }

  if (lampOn && millis() - lastMotion > onTime) {
    lampOn = false;
    Serial.println("All quiet, lamp off");
  }
  if (lampOn && millis() - onSince > maxTime) {
    lampOn = false;
    blocked = true;
    Serial.println("Sensor stuck, lamp off");
  }

  digitalWrite(relayPin, lampOn);
  delay(50);
}
`,
        tests: [
          { name: 'A short visit', ms: 9000, change: [{ at: 1000, motion: true }, { at: 1500, motion: false }], pass: r => { const s = r.spans(RELAY); return s.length === 1 && near(s[0].ms, 5000, 400) }, say: 'A normal visit should work as before. The lamp goes off 2 seconds after the sensor does.' },
          { name: 'Movement that never stops', ms: 25_000, change: [{ at: 1000, motion: true }], pass: r => { const s = r.spans(RELAY); return s.length >= 1 && near(s[0].ms, 10_000, 400) }, say: 'After 10 seconds the lamp should go off, even with movement.' },
          { name: 'It stays off', ms: 25_000, change: [{ at: 1000, motion: true }], pass: r => r.spans(RELAY).length === 1, say: 'The lamp came straight back on. Ignore the sensor until it reads LOW.' },
          { name: 'Quiet, then a new visitor', ms: 28_000, change: [{ at: 1000, motion: true }, { at: 14_000, motion: false }, { at: 20_000, motion: true }, { at: 20_500, motion: false }], pass: r => { const s = r.spans(RELAY); return s.length === 2 && near(s[1].from, 20_000, 200) }, say: 'Once the sensor has gone quiet, the next movement should switch the lamp on again.' },
        ],
      },
      {
        title: 'Write it yourself: corridor light',
        body: 'Write the light for a corridor that’s only used at night. You have done each part before. Now put them together without help.',
        instructions: ['The PIR is on pin 2, the relay on pin 7 and the light sensor on A0.', 'When there’s movement and the light reading is below 300, switch the relay on.', 'Keep it on until 5 seconds after the last movement.', 'Print On or Off once, each time it changes.'],
        hints: ['Set pin 2 to INPUT and pin 7 to OUTPUT, and start Serial.', 'Save lastMotion = millis(); every time you see movement in the dark.', 'Don’t use delay(5000), or you miss movement while it waits. Compare millis() - lastMotion with 5000.', 'If your lamp lights the sensor on a real build, it can switch itself off. Only check the light level when the lamp is off.'],
        starter: BLANK_SKETCH,
        solution: `// Corridor light
const int pirPin = 2;
const int relayPin = 7;
const int lightPin = A0;

bool on = false;
unsigned long lastMotion = 0;

void setup() {
  pinMode(pirPin, INPUT);
  pinMode(relayPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  bool dark = analogRead(lightPin) < 300;

  if (digitalRead(pirPin) == HIGH && (dark || on)) {
    lastMotion = millis();
    if (!on) {
      on = true;
      digitalWrite(relayPin, HIGH);
      Serial.println("On");
    }
  }
  if (on && millis() - lastMotion > 5000) {
    on = false;
    digitalWrite(relayPin, LOW);
    Serial.println("Off");
  }
  delay(20);
}
`,
        tests: [
          { name: 'Nobody there', ms: 3000, look: { light: .1 }, pass: r => !r.spans(RELAY).length, say: 'Without movement the relay should stay off.' },
          { name: 'Movement at night', ms: 13_000, look: { light: .1 }, change: [{ at: 1000, motion: true }, { at: 1500, motion: false }], pass: r => { const s = r.spans(RELAY); return s.length === 1 && near(s[0].from, 1000, 200) && near(s[0].ms, 8000, 400) }, say: 'The relay should come on at once and go off 5 seconds after the sensor goes quiet. The sensor holds its signal for 2.5 seconds after the movement.' },
          { name: 'Movement by day', ms: 5000, look: { light: .9 }, change: [{ at: 1000, motion: true }], pass: r => !r.spans(RELAY).length, say: 'The light reading is well above 300, so the relay should stay off.' },
          { name: 'A second person walks past', ms: 18_000, look: { light: .1 }, change: [{ at: 1000, motion: true }, { at: 1500, motion: false }, { at: 6000, motion: true }, { at: 6500, motion: false }], pass: r => { const s = r.spans(RELAY); return s.length === 1 && near(s[0].ms, 13_000, 500) }, say: 'New movement should start the 5 seconds again. A long delay() makes the sketch miss it.' },
          { name: 'The messages', ms: 13_000, look: { light: .1 }, change: [{ at: 1000, motion: true }, { at: 1500, motion: false }], pass: r => /^\s*on\s+off\s*$/i.test(r.serial), say: 'Print On once and Off once, when the lamp changes.', show: 'serial' },
        ],
      },
    ],
  },

  turntable: {
    first: [
      { name: 'Eight photos', ms: 10_000, pass: r => /Photo 8/.test(r.serial) && r.steps(MOTOR).some(s => s.v >= 2048), say: 'The table should still stop for eight photos and turn a full circle.', show: 'serial' },
      { name: 'Then all the way back', ms: 14_600, pass: r => { const top = r.steps(MOTOR).find(s => s.v >= 2048); return !!top && r.steps(MOTOR).some(s => s.t > top.t && s.v <= 0) }, say: 'After the eighth photo, turn 2048 steps backwards. A negative number does that.' },
      { name: 'No turning back early', ms: 9000, pass: r => { const v = r.steps(MOTOR).map(s => s.v); const top = v.findIndex(x => x >= 2048); return top > 0 && v.slice(0, top).every((x, i) => !i || x >= v[i - 1]) }, say: 'The table turned back before the eighth photo. Put the new line after the for loop, not inside it.' },
    ],
    more: [
      {
        title: 'Challenge: swing',
        body: 'For a product video you often want the object to swing from side to side. Then the cable never winds up at all.',
        instructions: ['Turn a quarter turn (512 steps) forwards and wait 1 second.', 'Turn a quarter turn back and wait 1 second.', 'Repeat for ever.'],
        hints: ['Four lines in loop() are enough: step, delay, step, delay.', 'A quarter is stepsPerTurn / 4.'],
        solution: edit(TURNTABLE_SKETCH.slice(0, TURNTABLE_SKETCH.indexOf('void loop()')), ['stop at eight evenly spaced angles', 'swing from side to side'], ['const int stops = 8;\n', '']) + `void loop() {
  motor.step(stepsPerTurn / 4);
  delay(1000);
  motor.step(-stepsPerTurn / 4);
  delay(1000);
}
`,
        tests: [
          { name: 'A quarter turn', ms: 6000, pass: r => rests(r).some(s => s.v === 512), say: 'The table should stop at 512 steps, which is a quarter turn.' },
          { name: 'There and back', ms: 14_000, pass: r => { const v = rests(r).map(s => s.v); return v.slice(v.indexOf(512)).slice(0, 4).join() === '512,0,512,0' }, say: 'It should go to 512, back to 0, then to 512 again.' },
          { name: 'One second at each end', ms: 14_000, pass: r => { const s = rests(r); const i = s.findIndex(x => x.v === 512); return s.slice(i, i + 3).every(x => near(x.ms, 1000, 60)) }, say: 'Wait 1 second at each end.' },
        ],
      },
      {
        title: 'Challenge: twelve stops',
        body: 'Change stops to 12 and look closely. 2048 ÷ 12 is 170.67, but a motor can’t take part of a step. The sketch turns 170 each time, so after twelve stops it’s 8 steps short. The error grows on every turn.',
        instructions: ['Take 12 photos per turn, numbered 1 to 12.', 'After the twelfth move, the motor must have turned exactly 2048 steps.', 'It must still be exact after two turns.'],
        hints: ['Work out where the table should be after each photo: (i + 1) * 2048 / 12. That’s a whole number close to the right spot.', 'Then move by the difference between that and where you are now.', 'int target = (i + 1) * 2048L / stops; motor.step(target - position); position = target;', 'Set position back to 0 at the start of each turn.'],
        solution: edit(TURNTABLE_SKETCH, ['eight', 'twelve'], ['const int stops = 8;', 'const int stops = 12;'], ['  for (int i', '  int position = 0;\n  for (int i'], ['    motor.step(stepsPerTurn / stops);\n', '    int target = (i + 1) * 2048L / stops;  // where it should end up\n    motor.step(target - position);\n    position = target;\n']),
        tests: [
          { name: 'Twelve photos', ms: 12_000, pass: r => /Photo 12\b/.test(r.serial) && !/Photo 13/.test(r.serial), say: 'The photos should be numbered up to 12.', show: 'serial' },
          { name: 'Evenly spaced', ms: 12_000, pass: r => rests(r).slice(0, 12).every((s, i) => near(s.v, i * 2048 / 12, 1.5)) && rests(r).length >= 12, say: 'Each stop should be within a step or so of its ideal place.' },
          { name: 'Exactly one turn', ms: 12_000, pass: r => rests(r)[12]?.v === 2048, say: 'After twelve moves the motor should be at 2048 steps, not 2040. Use the remainder instead of losing it.' },
          { name: 'Exactly two turns', ms: 24_000, pass: r => rests(r)[24]?.v === 4096, say: 'After the second turn it should be at 4096 steps.' },
        ],
      },
      {
        title: 'Write it yourself: slow out, fast back',
        body: 'Filmmakers like a slow turn to film and a quick turn back. Write the whole sketch with the Stepper library.',
        instructions: ['The motor takes 2048 steps per turn. List its pins as 8, 10, 9, 11.', 'Make one full turn forwards at 6 turns per minute.', 'Wait 2 seconds.', 'Turn one full circle back at 12 turns per minute, wait 2 seconds, and repeat.'],
        hints: ['The top needs #include <Stepper.h> and Stepper motor(2048, 8, 10, 9, 11);', 'You can call motor.setSpeed() as often as you like, also in loop().', 'A full turn at 6 turns per minute takes 10 seconds.'],
        starter: BLANK_SKETCH,
        solution: `// Slow out, fast back
#include <Stepper.h>

Stepper motor(2048, 8, 10, 9, 11);

void setup() {
}

void loop() {
  motor.setSpeed(6);
  motor.step(2048);
  delay(2000);
  motor.setSpeed(12);
  motor.step(-2048);
  delay(2000);
}
`,
        tests: [
          { name: 'Slow turn out', ms: 15_000, pass: r => { const top = r.steps(MOTOR).find(s => s.v === 2048); return !!top && near(top.t, 10_000, 500) }, say: 'The first full turn should take 10 seconds, which is 6 turns per minute. If the motor didn’t move, check the order of its pins.' },
          { name: 'A two-second pause', ms: 15_000, pass: r => near(rests(r).find(s => s.v === 2048)?.ms, 2000, 100), say: 'Wait 2 seconds before turning back.' },
          { name: 'Fast turn back', ms: 20_000, pass: r => { const at = rests(r).find(s => s.v === 2048); const home = at && r.steps(MOTOR).find(s => s.t > at.to && s.v === 0); return !!home && near(home.t - at.to, 5000, 300) }, say: 'The way back should take 5 seconds: 2048 steps backwards at 12 turns per minute.' },
          { name: 'Again from the start', ms: 32_000, pass: r => rests(r, 1500).filter(s => s.v === 2048).length === 2, say: 'It should repeat, and go slowly again on the way out. Set the speed before each move.' },
        ],
      },
    ],
  },

  rover: {
    first: [
      { name: 'It backs away', ms: 30_000, pass: r => { const b = moves(r).filter(m => m.kind === 'back'); return b.length > 0 && near(b[0].ms, 300, 60) }, say: 'The rover should reverse for 300 ms when it meets something. Both speeds are negative.' },
      { name: 'Then it spins', ms: 30_000, pass: r => { const m = moves(r).filter(x => x.kind !== 'stop'); const i = m.findIndex(x => x.kind === 'back'); return i > 0 && ['left', 'right'].includes(m[i + 1]?.kind) }, say: 'After reversing, it should spin before it drives on. Reverse first, then spin.' },
      { name: 'A minute without a bump', ms: 60_000, pass: r => bumped(r) < .05 && distance(r) > 300, say: 'The rover hit something, or hardly moved. Try the original numbers: stop for 200 ms, reverse for 300 ms, spin for 400 ms.' },
    ],
    more: [
      {
        title: 'Challenge: slow down first',
        body: 'Going flat out and then stopping dead is hard on the gears, and on the furniture. Slow down when something comes into view.',
        instructions: ['Drive at 180 when the way is clear for 60 cm or more.', 'Between 25 and 60 cm, drive at 100.', 'Under 25 cm, stop and turn as before.'],
        hints: ['Add an else if between the two branches you have.', 'By the time it’s checked, you know cm isn’t under 25. So it can be: else if (cm > 0 && cm < 60)'],
        solution: edit(ROVER_SKETCH, ['  } else {\n    drive(180, 180);    // the way is clear', '  } else if (cm > 0 && cm < 60) {\n    drive(100, 100);    // something ahead: take it slowly\n  } else {\n    drive(180, 180);    // the way is clear']),
        tests: [
          { name: 'Clear ahead', ms: 30_000, pass: r => { const f = forward(r, 70, 400); return f.length > 5 && f.every(p => near(p, 180, 12)) }, say: 'With more than 60 cm of space, both wheels should run at 180.' },
          { name: 'Something within 60 cm', ms: 30_000, pass: r => { const f = forward(r, 30, 52); return f.length > 5 && f.every(p => near(p, 100, 12)) }, say: 'Between 25 and 60 cm, both wheels should run at 100.' },
          { name: 'A minute without a bump', ms: 60_000, pass: r => bumped(r) < .05 && distance(r) > 250, say: 'The rover hit something, or got stuck. Check that it still stops and turns under 25 cm.' },
        ],
      },
      {
        title: 'Challenge: look both ways',
        body: 'The rover always turns right, even when there’s a wall there. Make it look left, look right, and then choose the side with more room.',
        instructions: ['When something is closer than 25 cm, stop. Spin left and measure the distance.', 'Spin back past the middle to the right, and measure again.', 'Drive off towards the side with more space.'],
        hints: ['At speed 160 the rover spins a quarter turn in about 390 ms. So spin left for 390, then right for 780.', 'Save the two results: float leftRoom = readDistance(); and later float rightRoom = readDistance();', 'After looking right, you already face right. You only have to move again if left was better: another 780 ms to the left.', 'Stop with drive(0, 0) for a moment before each measurement.'],
        solution: edit(ROVER_SKETCH, ['    drive(160, -160);   // spin to the right\n    delay(400);\n', '    drive(-160, 160);   // look left\n    delay(390);\n    drive(0, 0);\n    delay(100);\n    float leftRoom = readDistance();\n\n    drive(160, -160);   // look right\n    delay(780);\n    drive(0, 0);\n    delay(100);\n    float rightRoom = readDistance();\n\n    if (leftRoom > rightRoom) {\n      drive(-160, 160);  // left was better, so go back\n      delay(780);\n    }\n']),
        tests: [
          { name: 'It looks both ways', ms: 60_000, pass: r => { const stops = looks(r); return stops.length > 0 && stops.every(s => s.some(m => m.kind === 'left') && s.some(m => m.kind === 'right')) }, say: 'Between stopping and driving on, the rover should spin to both sides.' },
          { name: 'It picks the roomier side', ms: 60_000, pass: r => { const all = looks(r).map(s => choice(r, s)).filter(x => x !== null); return all.length > 0 && all.filter(Boolean).length / all.length >= .8 }, say: 'The rover drove off towards the side with less space. Compare the two distances before you choose.' },
          { name: 'A minute without a bump', ms: 60_000, pass: r => bumped(r) < .05 && distance(r) > 200, say: 'The rover hit something, or hardly moved. Check your spin times: a quarter turn takes about 390 ms at speed 160.' },
        ],
      },
      {
        title: 'Write it yourself: drive a square',
        body: 'No sensor this time. Drive the rover round a square and bring it back to where it started. Robot makers call this dead reckoning. It relies on good timing.',
        instructions: ['Left side: speed on pin 5, direction on pins 7 and 8. Right side: speed on pin 6, direction on pins 9 and 10.', 'Drive forwards for 1 second at speed 180, then turn a quarter turn. Do that four times.', 'Turn left each time, because there’s a bag in the way on the right.'],
        hints: ['Write drive(left, right) first, as in the original sketch. digitalWrite sets the direction and analogWrite sets the speed.', 'A quarter turn to the left at speed 160 is drive(-160, 160) for about 387 ms.', 'A for loop from 0 to 3 gives you the four sides.', 'Put it in setup() to do it once, or in loop() to keep going round.'],
        starter: BLANK_SKETCH,
        solution: `// Drive round a square
const int leftSpeed = 5;
const int left1 = 7;
const int left2 = 8;
const int rightSpeed = 6;
const int right1 = 9;
const int right2 = 10;

void drive(int left, int right) {
  digitalWrite(left1, left > 0);
  digitalWrite(left2, left < 0);
  analogWrite(leftSpeed, abs(left));
  digitalWrite(right1, right > 0);
  digitalWrite(right2, right < 0);
  analogWrite(rightSpeed, abs(right));
}

void setup() {
  pinMode(leftSpeed, OUTPUT);
  pinMode(left1, OUTPUT);
  pinMode(left2, OUTPUT);
  pinMode(rightSpeed, OUTPUT);
  pinMode(right1, OUTPUT);
  pinMode(right2, OUTPUT);

  for (int side = 0; side < 4; side++) {
    drive(180, 180);
    delay(1000);
    drive(-160, 160);
    delay(387);
  }
  drive(0, 0);
}

void loop() {
}
`,
        tests: [
          { name: 'The first side', ms: 3000, pass: r => { const f = moves(r).find(m => m.kind === 'forward'); return near(f?.ms, 1000, 80) }, say: 'Start by driving forwards for 1 second. Both wheels need the same speed.' },
          { name: 'Four sides', ms: 7000, pass: r => { const f = moves(r).filter(m => m.kind === 'forward' && m.ms > 500); return f.length >= 4 && moves(r).filter(m => m.kind === 'left').length >= 3 && !r.robot.some(s => s.stuck) }, say: 'Drive four sides, with a turn to the left after each one. Don’t touch anything.' },
          { name: 'Back where it started', ms: 7000, pass: r => { const x = r.robot.map(s => s.x), y = r.robot.map(s => s.y); if (Math.max(...x) - Math.min(...x) < 20 || Math.max(...y) - Math.min(...y) < 20) return false; const far = r.robot.findIndex(s => Math.hypot(s.x - x[0], s.y - y[0]) > 30); return r.robot.slice(far).some(s => Math.hypot(s.x - x[0], s.y - y[0]) < 8) }, say: 'The rover missed its starting point. Adjust the time of the quarter turn. It’s close to 387 ms at speed 160.' },
        ],
      },
    ],
  },

  'oled-gauge': {
    first: [
      { name: 'Knob at 95%', ms: 1500, look: { pot: .95 }, pass: r => /high/i.test(r.oledAt()?.text ?? ''), say: 'Above 80%, the word HIGH should be on the screen. Print it before display.display().', show: 'oled' },
      { name: 'Knob at 50%', ms: 1500, look: { pot: .5 }, pass: r => !/high/i.test(r.oledAt()?.text ?? '') && /50/.test(r.oledAt()?.text ?? ''), say: 'At 50% the word shouldn’t be there, and the number still should.', show: 'oled' },
      { name: 'Turned down again', ms: 3000, look: { pot: .95 }, change: [{ at: 1500, pot: .3 }], pass: r => !/high/i.test(r.oledAt()?.text ?? ''), say: 'The word should disappear when the level drops.', show: 'oled' },
    ],
    more: [
      {
        title: 'Challenge: show the volts',
        body: 'A percentage is friendly, but a voltage is what the pin really measures. Swap the big number for volts.',
        instructions: ['Replace the big percentage with the voltage on A0, with two decimals, like 2.50V', 'Keep the bar.'],
        hints: ['The reading goes from 0 to 1023 for 0 to 5 volts.', 'float volts = analogRead(A0) * 5.0 / 1023.0;', 'display.print(volts, 2) prints two decimals. Then print "V".'],
        solution: edit(GAUGE_SKETCH, ['  int barWidth', '  float volts = analogRead(A0) * 5.0 / 1023.0;\n  int barWidth'], ['  display.print(percent);\n  display.print("%");', '  display.print(volts, 2);\n  display.print("V");']),
        tests: [
          { name: 'Knob in the middle', ms: 1500, look: { pot: .5 }, pass: r => /(?<!\d)2\.50 *V/i.test(r.oledAt()?.text ?? ''), say: 'Halfway round, the screen should show 2.50V.', show: 'oled' },
          { name: 'Knob at the top', ms: 1500, look: { pot: 1 }, pass: r => /(?<!\d)5\.00 *V/i.test(r.oledAt()?.text ?? ''), say: 'All the way up, the screen should show 5.00V.', show: 'oled' },
          { name: 'The bar', ms: 3000, look: { pot: .2 }, change: [{ at: 1500, pot: .9 }], pass: r => barLength(r, 2900) > barLength(r, 1400) + 60, say: 'The bar should still grow when you turn the knob up.' },
        ],
      },
      {
        title: 'Challenge: remember the peak',
        body: 'Audio meters leave a mark at the loudest point. Add one to your gauge, so you can see how high it has been.',
        instructions: ['Remember the highest percentage since the sketch started.', 'Print it in the top line, like Peak 90%', 'Keep the big number showing the level now.'],
        hints: ['Declare int peak = 0; at the top of the sketch, not inside loop().', 'if (percent > peak) { peak = percent; }', 'After the word Level, use display.setCursor(70, 0); and print "Peak ", the number and "%".', 'For a mark on the bar, add display.drawLine(x, 46, x, 63, SSD1306_WHITE); with x worked out from peak.'],
        solution: edit(GAUGE_SKETCH, ['void setup', 'int peak = 0;\n\nvoid setup'], ['  display.clearDisplay();             // start', '  if (percent > peak) {\n    peak = percent;\n  }\n\n  display.clearDisplay();             // start'], ['  display.print("Level");\n', '  display.print("Level");\n  display.setCursor(70, 0);\n  display.print("Peak ");\n  display.print(peak);\n  display.print("%");\n']),
        tests: [
          { name: 'Up to 90%, then down to 30%', ms: 5000, look: { pot: .1 }, change: [{ at: 1500, pot: .9 }, { at: 3000, pot: .3 }], pass: r => { const t = r.oledAt()?.text ?? ''; return near(Number(/peak\D*(\d+)/i.exec(t)?.[1]), 90, 1) && count(t.replace(/peak\D*\d+/i, ''), 30) }, say: 'The screen should show Peak 90% and a big 30%.', show: 'oled' },
          { name: 'A new peak', ms: 5000, look: { pot: .4 }, change: [{ at: 1500, pot: .2 }, { at: 3000, pot: .7 }], pass: r => near(Number(/peak\D*(\d+)/i.exec(r.oledAt()?.text ?? '')?.[1]), 70, 1), say: 'Going above the old peak should replace it. It should now be 70%.', show: 'oled' },
        ],
      },
      {
        title: 'Write it yourself: growing dot',
        body: 'Draw something that isn’t text. Write a sketch where the knob blows up a dot like a balloon. The library lines are filled in.',
        instructions: ['The knob is on A0 and the screen is at address 0x3C.', 'Draw one filled circle in the middle of the screen, at 64, 32.', 'Its radius goes from 2 with the knob at 0 to 30 with the knob all the way up.', 'Show only the newest circle.'],
        hints: ['In setup(): display.begin(SSD1306_SWITCHCAPVCC, 0x3C);', 'display.fillCircle(x, y, radius, SSD1306_WHITE) draws it.', 'Use map() for the radius.', 'Every pass needs three things in order: clearDisplay(), draw, display().'],
        starter: `// Growing dot: write the rest yourself
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {

}

void loop() {

}
`,
        solution: `// Growing dot
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
}

void loop() {
  int radius = map(analogRead(A0), 0, 1023, 2, 30);
  display.clearDisplay();
  display.fillCircle(64, 32, radius, SSD1306_WHITE);
  display.display();
  delay(50);
}
`,
        tests: [
          { name: 'Knob at the top', ms: 1500, look: { pot: 1 }, pass: r => discSize(r, 1400) === 30, say: 'With the knob all the way up, the circle should be centred at 64, 32 with a radius of 30.' },
          { name: 'Knob at the bottom', ms: 1500, look: { pot: 0 }, pass: r => discSize(r, 1400) === 2, say: 'With the knob at 0, the radius should be 2.' },
          { name: 'From big to small', ms: 3000, look: { pot: 1 }, change: [{ at: 1500, pot: .5 }], pass: r => near(discSize(r, 2900), 16, 1), say: 'The old circle is still there. Call display.clearDisplay() before you draw each new one.' },
        ],
      },
    ],
  },

  'wifi-lamp': {
    first: [
      { name: '/temp at 20 °C', ms: 6000, look: { temp: 20 }, visit: [{ at: 4500, path: '/temp' }], pass: r => near(plain(body(r, 0)), 20, .6), say: 'The page at /temp should hold only the temperature, close to 20.0', show: 'pages' },
      { name: '/temp at 31 °C', ms: 6000, look: { temp: 31 }, visit: [{ at: 4500, path: '/temp' }], pass: r => near(plain(body(r, 0)), 31, .6), say: 'At 31 °C the page should show about 31.0', show: 'pages' },
      { name: 'The main page', ms: 6000, visit: [{ at: 4500, path: '/' }], pass: r => r.pages[0].status === 200 && /lamp/i.test(body(r, 0)), say: 'The main page should still work.', show: 'pages' },
    ],
    more: [
      {
        title: 'Challenge: one button',
        body: 'A real light switch is one switch, not two. Add a single address that changes the lamp to whatever it isn’t.',
        instructions: ['Add a page at /toggle.', 'If the lamp is off, switch it on. If it’s on, switch it off.', 'Then show the main page.'],
        hints: ['You already have turnOn() and turnOff(). Your new function can call one of them.', 'void toggle() { if (lampOn) { turnOff(); } else { turnOn(); } }', 'Don’t forget server.on("/toggle", toggle); in setup().'],
        solution: edit(LAMP_SKETCH, ['void setup() {', 'void toggle() {\n  if (lampOn) {\n    turnOff();\n  } else {\n    turnOn();\n  }\n}\n\nvoid setup() {'], ['  server.begin();', '  server.on("/toggle", toggle);\n  server.begin();']),
        tests: [
          { name: 'One visit', ms: 6500, visit: [{ at: 4500, path: '/toggle' }], pass: r => !r.isOn(LAMP, 4400) && r.isOn(LAMP, 6000), say: 'The first visit to /toggle should switch the lamp on.', show: 'pages' },
          { name: 'Two visits', ms: 7500, visit: [{ at: 4500, path: '/toggle' }, { at: 5500, path: '/toggle' }], pass: r => r.isOn(LAMP, 5400) && !r.isOn(LAMP, 7000), say: 'The second visit should switch it off again.' },
          { name: 'After /on', ms: 7500, visit: [{ at: 4500, path: '/on' }, { at: 5500, path: '/toggle' }], pass: r => r.isOn(LAMP, 5400) && !r.isOn(LAMP, 7000) && /off/i.test(body(r, 1)), say: 'After /on, a visit to /toggle should switch the lamp off, and the page should say so. Keep lampOn up to date.', show: 'pages' },
        ],
      },
      {
        title: 'Challenge: sleep timer',
        body: 'Add a lamp that goes off by itself. If you use delay(), the whole server freezes while it waits. So note the time instead, and check it in loop().',
        instructions: ['Add a page at /timer. It switches the lamp on and answers straight away.', 'Five seconds later, the lamp goes off by itself.', 'The other pages must keep working in the meantime.'],
        hints: ['Keep unsigned long offAt = 0; at the top. 0 means no timer is set.', 'In the /timer function: offAt = millis() + 5000; then call turnOn().', 'In loop(): if (offAt > 0 && millis() > offAt), switch the pin LOW, and set lampOn = false and offAt = 0.', 'Don’t call turnOff() from loop(). It sends a page, and nobody asked for one.'],
        solution: edit(LAMP_SKETCH, ['bool lampOn = false;\n', 'bool lampOn = false;\nunsigned long offAt = 0;  // 0 means no timer\n'], ['void setup() {', 'void startTimer() {\n  offAt = millis() + 5000;\n  turnOn();\n}\n\nvoid setup() {'], ['  server.begin();', '  server.on("/timer", startTimer);\n  server.begin();'], ['  delay(2);\n', '  if (offAt > 0 && millis() > offAt) {\n    offAt = 0;\n    lampOn = false;\n    digitalWrite(lampPin, LOW);\n  }\n  delay(2);\n']),
        tests: [
          { name: 'The lamp comes on', ms: 6000, visit: [{ at: 4500, path: '/timer' }], pass: r => r.isOn(LAMP, 5500) && r.pages[0].took < 500, say: 'A visit to /timer should switch the lamp on and get an answer straight away.', show: 'pages' },
          { name: 'Off after five seconds', ms: 12_000, visit: [{ at: 4500, path: '/timer' }], pass: r => { const s = r.spans(LAMP); return s.length === 1 && near(s[0].ms, 5000, 300) && s[0].to < 11_900 }, say: 'The lamp should go off by itself 5 seconds later.' },
          { name: 'Another page while it waits', ms: 12_000, visit: [{ at: 4500, path: '/timer' }, { at: 6500, path: '/' }], pass: r => r.pages[1].took < 500 && /on/i.test(body(r, 1)), say: 'The server was too slow to answer. Something is blocking loop(), such as a long delay().', show: 'pages' },
          { name: 'The page afterwards', ms: 12_000, visit: [{ at: 4500, path: '/timer' }, { at: 11_000, path: '/' }], pass: r => /lamp is off/i.test(body(r, 1)), say: 'After the timer ends, the main page should say the lamp is OFF. Set lampOn to false as well.', show: 'pages' },
        ],
      },
      {
        title: 'Write it yourself: heat alarm',
        body: 'Write a web server for the ESP32 from the first line to the last. It watches the temperature all the time, and tells anyone who asks.',
        instructions: ['The LED is on GPIO 26 and the TMP36 is on GPIO 34.', 'Join the Wi-Fi called MyNetwork, with the password MyPassword.', 'The page at / sends the temperature, like Room: 21.5 C', 'The page at /alarm sends HOT above 28 °C, or OK.', 'Light the LED whenever it’s above 28 °C, even if nobody opens a page.'],
        hints: ['Include WiFi.h and WebServer.h, then declare WebServer server(80);', 'In setup(): WiFi.begin(…), wait in a while loop until WiFi.status() == WL_CONNECTED, then server.on(…) for each page and server.begin().', 'The temperature is (analogReadMilliVolts(34) - 500) / 10.0.', 'loop() needs server.handleClient() on every pass, and the line that sets the LED.', 'server.send(200, "text/plain", "Room: " + String(temp, 1) + " C") sends text.'],
        starter: BLANK_SKETCH,
        solution: `// Heat alarm on the web
#include <WiFi.h>
#include <WebServer.h>

const int ledPin = 26;
const int sensorPin = 34;
WebServer server(80);

float readTemperature() {
  return (analogReadMilliVolts(sensorPin) - 500) / 10.0;
}

void showRoom() {
  server.send(200, "text/plain", "Room: " + String(readTemperature(), 1) + " C");
}

void showAlarm() {
  if (readTemperature() > 28) {
    server.send(200, "text/plain", "HOT");
  } else {
    server.send(200, "text/plain", "OK");
  }
}

void setup() {
  pinMode(ledPin, OUTPUT);
  WiFi.begin("MyNetwork", "MyPassword");
  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
  }
  server.on("/", showRoom);
  server.on("/alarm", showAlarm);
  server.begin();
}

void loop() {
  server.handleClient();
  digitalWrite(ledPin, readTemperature() > 28);
  delay(10);
}
`,
        tests: [
          { name: 'The page at /', ms: 6000, look: { temp: 21 }, visit: [{ at: 4500, path: '/' }], pass: r => /room/i.test(body(r, 0)) && near(numbersIn(body(r, 0))[0], 21, .6), say: 'The page at / should say something like Room: 21.0 C', show: 'pages' },
          { name: '/alarm at 21 °C', ms: 6000, look: { temp: 21 }, visit: [{ at: 4500, path: '/alarm' }], pass: r => /^ok\b/i.test(body(r, 0)) && !r.isOn(LAMP, 5900), say: 'At 21 °C the page at /alarm should say OK, and the LED should be off.', show: 'pages' },
          { name: '/alarm at 33 °C', ms: 6000, look: { temp: 33 }, visit: [{ at: 4500, path: '/alarm' }], pass: r => /^hot\b/i.test(body(r, 0)), say: 'At 33 °C the page at /alarm should say HOT.', show: 'pages' },
          { name: 'Hot, with nobody watching', ms: 9000, look: { temp: 21 }, change: [{ at: 5000, temp: 33 }, { at: 7000, temp: 21 }], pass: r => !r.isOn(LAMP, 4900) && r.isOn(LAMP, 6500) && !r.isOn(LAMP, 8800), say: 'The LED should follow the temperature without a visit. Check it in loop().' },
        ],
      },
    ],
  },
}

const counts = (r: Recording) => [...r.serial.matchAll(/count: *(\d+)/gi)].map(m => Number(m[1]))
const visitors = (r: Recording) => [...r.serial.matchAll(/visitors: *(\d+)/gi)].map(m => Number(m[1]))
const plain = (s: string) => /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : undefined
const count = (text: string, value: number) => numbersIn(text).some(n => near(n, value, 1))

/** Motor power (0–255) whenever the rover has driven forwards for a moment with this much room ahead. */
function forward(r: Recording, from: number, to: number) {
  // A sketch reads the distance every 60 ms or so, so look a few samples back.
  return r.robot.filter((s, i) => s.left > 0 && s.right > 0 && i > 8 && r.robot.slice(i - 8, i + 1).every(x => x.range > from && x.range < to && x.left > 0 && x.right > 0))
    .map(s => (s.left + s.right) / 2 * 255)
}
/** What the rover did each time, between driving up to something and driving on. */
function looks(r: Recording) {
  const out: ReturnType<typeof moves>[] = []
  let now: ReturnType<typeof moves> | null = null
  for (const m of moves(r)) {
    if (m.kind === 'forward') {
      if (now?.some(x => x.kind === 'left' || x.kind === 'right')) out.push(now)
      now = []
    } else now?.push(m)
  }
  return out
}
/** Did the rover leave towards the roomier side? Null when both sides were about the same. */
function choice(r: Recording, stop: ReturnType<typeof moves>) {
  const from = stop[0].from, last = stop.at(-1)!, to = last.from + last.ms
  const during = r.robot.filter(s => s.t >= from && s.t <= to)
  if (during.length < 3) return null
  const start = during[0].heading
  const seen = during.filter(s => s.left === 0 && s.right === 0)
  const side = (sign: number) => seen.filter(s => (s.heading - start) * sign > .4).at(-1)?.range
  const left = side(-1), right = side(1)
  if (left === undefined || right === undefined || Math.abs(left - right) < 15) return null
  return (during.at(-1)!.heading > start) === (right > left)
}

const lit = (r: Recording, t: number, x: number, y: number) => {
  const v = r.oledAt(t)?.view
  return !!v && !!v.bits[y * v.w + x]
}
/** How many of the pixels along the middle of the bar are lit. */
const barLength = (r: Recording, t: number) => Array.from({ length: 128 }, (_, x) => lit(r, t, x, 55)).filter(Boolean).length
/** Radius of a filled circle at the centre of the screen, or -1 if there's no such circle. */
function discSize(r: Recording, t: number) {
  let radius = 0
  while (radius < 64 && lit(r, t, 64 + radius, 32)) radius++
  radius--
  const v = r.oledAt(t)?.view
  if (!v || radius < 0 || !lit(r, t, 64 - radius, 32)) return -1
  const area = v.bits.reduce((n, b) => n + (b ? 1 : 0), 0)
  return Math.abs(area - Math.PI * (radius + .5) ** 2) < 6 + area * .08 ? radius : -1
}
