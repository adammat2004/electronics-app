import type { CodeProjectContent } from './types'

/** Readings from a fingertip sensor, 20 a second. The heartbeat rides on a level that drifts as the finger moves. */
const RESTING = `{
  498, 526, 527, 518, 513, 507, 517, 515, 525, 517, 533, 538,
  586, 615, 573, 544, 543, 562, 567, 550, 540, 547, 552, 543,
  554, 551, 557, 567, 618, 628, 591, 563, 558, 575, 573, 564,
  557, 562, 555, 547, 556, 557, 555, 565, 608, 628, 592, 550,
  550, 563, 569, 555, 544, 536, 531, 533, 537, 530, 537, 548,
  580, 604, 561, 527, 513, 534, 528, 519, 510, 501, 500, 492,
  493, 491, 485, 507, 539, 558, 515, 490, 481, 497, 488, 477,
  473, 464, 467, 461, 462, 462, 462, 472, 518, 538, 487, 465
}`
const RUNNING = '{503, 517, 502, 510, 504, 509, 515, 532, 597, 535, 512, 530, 518, 511, 512, 518, 517, 541, 598, 548, 534, 549, 532, 523, 526, 533, 522, 548, 606, 546, 530, 549, 536, 530, 525, 535, 532, 555, 609, 556, 534, 544, 535, 531, 525, 521, 529, 550, 603, 544, 530, 540, 524, 521, 513, 517, 521, 544, 598, 539, 517, 540, 518, 507, 502, 508, 507, 532, 587, 529, 508, 521, 498, 498, 488, 488, 491, 519, 576, 515, 488, 509, 494, 483, 486, 485, 477, 497, 565, 500, 480, 498, 482, 471, 478, 475, 476, 501, 549, 498}'
const ASLEEP = '{504, 515, 533, 528, 521, 521, 521, 516, 515, 518, 524, 527, 533, 528, 530, 545, 544, 576, 602, 621, 623, 590, 563, 554, 562, 562, 573, 569, 561, 566, 558, 562, 553, 555, 564, 561, 563, 558, 566, 565, 565, 589, 619, 631, 622, 598, 573, 562, 552, 564, 561, 562, 551, 548, 535, 532, 539, 527, 533, 533, 524, 520, 516, 520, 522, 545, 562, 581, 572, 545, 513, 498, 506, 497, 510, 504, 488, 485, 483, 481, 471, 467, 469, 473, 463, 455, 462, 463, 462, 485, 511, 526, 514, 486, 463, 451}'
const NO_FINGER = '{498, 503, 500, 502, 504, 501, 501, 503, 503, 507, 502, 505, 505, 507, 505, 504, 505, 507, 505, 507, 508, 506, 510, 511, 507, 508, 509, 507, 509, 509, 510, 509, 512, 511, 507, 512, 513, 513, 508, 510, 507, 510, 507, 510, 510, 508, 506, 508, 506, 507, 510, 506, 510, 508, 508, 506, 504, 504, 504, 502, 506, 503, 503, 501, 500, 499, 500, 502, 500, 502, 499, 498, 496, 501, 496, 495, 495, 495, 496, 496, 494, 495, 492, 492, 493, 496, 492, 493, 495, 490, 492, 494, 489, 494, 491, 491}'

const top = `// Fingertip readings, 20 every second
int samples[] = ${RESTING};
int count = 96;
`
const SMOOTH = `
float smooth(float level, float reading, float part) {
  return level + part * (reading - level);
}
`
const LOOP = `
void loop() {
}
`
const PULSE_0 = `${top}
void setup() {
  Serial.begin(9600);

}
${LOOP}`
const PULSE_1 = `${top}
void setup() {
  Serial.begin(9600);

  int beats = 0;
  bool beating = false;
  for (int i = 0; i < count; i++) {
    if (!beating && samples[i] > 540) {
      beats++;
      beating = true;
    }
    if (samples[i] <= 540) {
      beating = false;
    }
  }
  Serial.print("Beats: ");
  Serial.println(beats);
}
${LOOP}`
const PULSE_2 = `${top}
void setup() {
  Serial.begin(9600);

  int beats = 0;
  bool beating = false;
  float level = samples[0];
  for (int i = 0; i < count; i++) {
    level = smooth(level, samples[i], 0.5);
    if (!beating && level > 540) {
      beats++;
      beating = true;
    }
    if (level <= 540) {
      beating = false;
    }
  }
  Serial.print("Beats: ");
  Serial.println(beats);
}
${LOOP}${SMOOTH}`
const PULSE_3 = `${top}
void setup() {
  Serial.begin(9600);

  int beats = 0;
  bool beating = false;
  float level = samples[0];
  float drift = samples[0];
  for (int i = 0; i < count; i++) {
    level = smooth(level, samples[i], 0.5);
    drift = smooth(drift, samples[i], 0.12);
    float pulse = level - drift;
    if (!beating && pulse > 12) {
      beats++;
      beating = true;
    }
    if (pulse < 0) {
      beating = false;
    }
  }
  Serial.print("Beats: ");
  Serial.println(beats);
}
${LOOP}${SMOOTH}`
const PULSE_4 = PULSE_3.replace('  Serial.print("Beats: ");\n  Serial.println(beats);\n', `  Serial.print("Beats: ");
  Serial.println(beats);
  if (beats < 2) {
    Serial.println("No finger");
  } else {
    Serial.print("Heart rate: ");
    Serial.println(heartRate(beats, count));
  }
`) + `
int heartRate(int beats, int readings) {
  float seconds = readings / 20.0;
  return round(beats * 60 / seconds);
}
`
const PULSE_5 = PULSE_4.replace('  Serial.begin(9600);\n', '  Serial.begin(9600);\n  pinMode(13, OUTPUT);\n').replace(`      beating = false;
    }
`, `      beating = false;
    }
    digitalWrite(13, beating);
    delay(50);
`)

export const PULSE_MONITOR: CodeProjectContent = {
  id: 'pulse-monitor', lang: 'cpp', fileName: 'pulse.ino', led: true, starter: PULSE_0,
  steps: [
    {
      title: 'Count the obvious way', text: ['A pulse sensor shines light through your fingertip. Each heartbeat pushes a little more blood in, and the reading jumps. The array holds 4.8 seconds of readings from someone at rest.', 'The simplest idea is to count how often the reading climbs above 540. Count only the moment it crosses, not every reading that’s above, so you need a variable that remembers whether you’re already in a beat.'],
      task: ['Go through all `count` samples. Each time a reading goes above `540` after being at or below it, count one beat.', 'Print the result, like `Beats: 5`.'],
      hint: 'Keep `bool beating = false;` outside the loop. If `!beating` and the sample is above 540, add one and set it to true. If the sample is 540 or less, set it back to false.', solution: PULSE_1,
      tests: [
        { out: 'Beats: 4', say: 'Count each climb above 540 once.' },
        { vars: { samples: '{500, 550, 560, 500, 545, 500, 541, 540, 542, 500}', count: '10' }, out: 'Beats: 4', say: 'On a short test pattern with 4 climbs, the count is wrong. Remember to end a beat at 540 or below.' },
      ],
      well: 'The program does what you asked, but this person’s heart beat 6 times. The whole signal drifts up and down as the finger presses harder or softer, so one fixed level can’t work.',
    },
    {
      title: 'Smooth the noise', text: ['First calm the small jitters with exponential smoothing: move part of the way towards each new reading.', { code: 'new level = level + part × (reading − level)' }, 'You’ll need the same sum twice with different numbers, so make it a function.'],
      task: ['Write `float smooth(float level, float reading, float part)`, which returns the new level.', 'Start `level` at `samples[0]`. For each sample, update it with a part of `0.5`, and compare `level` with 540 instead of the raw sample.'],
      hint: 'Inside the loop, start with `level = smooth(level, samples[i], 0.5);`. The function itself is one line: `return level + part * (reading - level);`', solution: PULSE_2,
      tests: [
        { call: 'Serial.println(smooth(100, 200, 0.5));\n  Serial.println(smooth(100, 200, 0.1));', out: '150.00\n110.00', say: 'smooth(100, 200, 0.5) should give 150, and with a part of 0.1 it should give 110.' },
        { out: 'Beats: 2', say: 'Compare the smoothed level with 540, not the raw sample.' },
      ],
      well: 'The jitter is gone and the drift isn’t. That needs the opposite kind of filter.',
    },
    {
      title: 'Take away the drift', text: ['Smooth the same readings much more heavily and only the slow drift is left. Subtract that, and only the quick part remains: the heartbeat. That’s a high-pass filter.', 'Now the pulse swings around zero, whatever the finger does. Use two levels so that noise can’t count twice: a beat starts above 12 and only ends below 0. You met this trick as hysteresis.'],
      task: ['Add `drift`, which also starts at `samples[0]` and is smoothed from the same samples with a part of `0.12`.', 'Work out `float pulse = level - drift;`', 'Start a beat when `pulse` is above `12`. End it when `pulse` is below `0`.'],
      hint: '`drift = smooth(drift, samples[i], 0.12);` goes just after the line that updates `level`. Then replace both comparisons with 540.', solution: PULSE_3,
      tests: [
        { out: 'Beats: 6', say: 'There are 6 heartbeats in this recording.' },
        { vars: { samples: RUNNING, count: '100' }, out: 'Beats: 10', say: 'On a recording made after a run, it should find 10 beats.' },
        { vars: { samples: ASLEEP }, out: 'Beats: 4', say: 'On a slow, sleepy heart, it should find 4 beats.' },
      ],
      well: 'Three recordings from different people, and one program gets them all right.',
    },
    {
      title: 'Beats per minute', text: ['Doctors want beats per minute. There are 20 readings a second, so the length of the recording is `readings / 20.0` seconds. Write 20.0 and not 20, or whole-number division throws the fraction away.', 'If nobody’s finger is on the sensor, don’t invent a number.'],
      task: ['Write `int heartRate(int beats, int readings)`. It returns the beats per minute, rounded with `round()`.', 'After the beats, print a line like `Heart rate: 75`.', 'With fewer than `2` beats, print `No finger` instead.'],
      hint: '`float seconds = readings / 20.0;` and then `return round(beats * 60 / seconds);`', solution: PULSE_4,
      tests: [
        { call: 'Serial.println(heartRate(6, 96));\n  Serial.println(heartRate(7, 110));', out: '75\n76', say: 'heartRate(6, 96) is 75. heartRate(7, 110) is 76.36, which rounds to 76.' },
        { out: 'Beats: 6\nHeart rate: 75', say: 'Print the beats, then the heart rate.' },
        { vars: { samples: NO_FINGER }, out: 'Beats: 0\nNo finger', say: 'With no finger on the sensor, say so.' },
      ],
      well: 'Saying “I don’t know” is a feature. A wrong number is worse than none.',
    },
    {
      title: 'Watch it beat', text: ['Every hospital monitor blinks with the heart. Play the recording at its real speed, with 50 ms between readings, and light the LED while a beat is under way.'],
      task: ['Make pin `13` an output.', 'At the end of each pass through the loop, turn the LED on if `beating` is true and off if it isn’t. Then wait `50` ms.'],
      hint: '`digitalWrite(13, beating);` works, because true counts as HIGH and false as LOW. Follow it with `delay(50);`', solution: PULSE_5,
      tests: [
        { flashes: [1050, 350, 200, 100, 100, 100], say: 'The LED should light once for each of the 6 beats, and stay on until the pulse drops below 0.' },
        { has: 'Heart rate: 75', say: 'Keep printing the heart rate at the end.' },
      ],
      well: 'You’ve built the heart of a fitness watch. With a real MAX30102 sensor, swap the array for live readings and keep everything else. It’s for learning and not for medical use.',
    },
  ],
}
