import { DELIVERY_ROBOT } from './delivery'
import { PULSE_MONITOR } from './pulse'
import type { CodeProjectContent } from './types'

const COUNT_1 = `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  int seconds = 5;
}

void loop() {
}`
const COUNT_2 = `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  int seconds = 5;
  for (int i = seconds; i > 0; i--) {
    Serial.println(i);
  }
  Serial.println("Lift off!");
}

void loop() {
}`
const COUNT_3 = `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  int seconds = 5;
  for (int i = seconds; i > 0; i--) {
    Serial.println(i);
    digitalWrite(13, HIGH);
    delay(200);
    digitalWrite(13, LOW);
    delay(800);
  }
  Serial.println("Lift off!");
}

void loop() {
}`
const COUNT_4 = `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  int seconds = 5;
  for (int i = seconds; i > 0; i--) {
    Serial.println(i);
    if (i <= 3) {
      digitalWrite(13, HIGH);
      delay(500);
      digitalWrite(13, LOW);
      delay(500);
    } else {
      digitalWrite(13, HIGH);
      delay(200);
      digitalWrite(13, LOW);
      delay(800);
    }
  }
  Serial.println("Lift off!");
}

void loop() {
}`
const COUNT_5 = COUNT_4.replace('  int seconds = 5;\n', `  int seconds = 5;
  int fuel = 90;
  bool doorClosed = true;

  if (fuel < 50 || !doorClosed) {
    Serial.println("Launch cancelled");
    return;
  }

`)

const MORSE_0 = `// Morse code: a dot is 1 unit long and a dash is 3 units.
int unit = 100;  // milliseconds

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

}

void loop() {
}
`
const MORSE_1 = `// Morse code: a dot is 1 unit long and a dash is 3 units.
int unit = 100;  // milliseconds

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  dot();
  dash();
}

void loop() {
}

void dot() {
  digitalWrite(13, HIGH);
  delay(unit);
  digitalWrite(13, LOW);
  delay(unit);
}

void dash() {
  digitalWrite(13, HIGH);
  delay(unit * 3);
  digitalWrite(13, LOW);
  delay(unit);
}
`
const MORSE_2 = `// Morse code: a dot is 1 unit long and a dash is 3 units.
int unit = 100;  // milliseconds

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  flash(1);
  flash(3);
}

void loop() {
}

void flash(int units) {
  digitalWrite(13, HIGH);
  delay(unit * units);
  digitalWrite(13, LOW);
  delay(unit);
}
`
const MORSE_3 = `// Morse code: a dot is 1 unit long and a dash is 3 units.
int unit = 100;  // milliseconds
int message[] = {1, 1, 1, 3, 3, 3, 1, 1, 1};  // SOS

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  for (int i = 0; i < 9; i++) {
    flash(message[i]);
  }
}

void loop() {
}

void flash(int units) {
  digitalWrite(13, HIGH);
  delay(unit * units);
  digitalWrite(13, LOW);
  delay(unit);
}
`
const MORSE_4 = `// Morse code: a dot is 1 unit long and a dash is 3 units.
int unit = 100;  // milliseconds
int message[] = {1, 1, 1, 0, 3, 3, 3, 0, 1, 1, 1};  // SOS, 0 = letter gap

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  for (int i = 0; i < 11; i++) {
    if (message[i] == 0) {
      Serial.print(" ");
      delay(unit * 2);
    } else {
      if (message[i] == 1) {
        Serial.print(".");
      } else {
        Serial.print("-");
      }
      flash(message[i]);
    }
  }
}

void loop() {
}

void flash(int units) {
  digitalWrite(13, HIGH);
  delay(unit * units);
  digitalWrite(13, LOW);
  delay(unit);
}
`
const MORSE_5 = `// Morse code: a dot is 1 unit long and a dash is 3 units.
int unit = 100;  // milliseconds
int message[] = {1, 1, 1, 0, 3, 3, 3, 0, 1, 1, 1};  // SOS, 0 = letter gap

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);

  for (int i = 0; i < 11; i++) {
    if (message[i] == 0) {
      Serial.print(" ");
      delay(unit * 2);
    } else {
      if (message[i] == 1) {
        Serial.print(".");
      } else {
        Serial.print("-");
      }
      flash(message[i]);
    }
  }
  Serial.println();
  Serial.print("Units: ");
  Serial.println(totalUnits());
}

void loop() {
}

void flash(int units) {
  digitalWrite(13, HIGH);
  delay(unit * units);
  digitalWrite(13, LOW);
  delay(unit);
}

int totalUnits() {
  int total = 0;
  for (int i = 0; i < 11; i++) {
    if (message[i] == 0) {
      total += 2;
    } else {
      total += message[i] + 1;
    }
  }
  return total;
}
`

const GUESS_0 = `secret = 7

`
const GUESS_1 = `secret = 7

guess = int(input("Guess 1 to 20: "))
if guess == secret:
    print("Correct!")
elif guess < secret:
    print("Too low")
else:
    print("Too high")
`
const GUESS_2 = `secret = 7
guess = 0

while guess != secret:
    guess = int(input("Guess 1 to 20: "))
    if guess == secret:
        print("Correct!")
    elif guess < secret:
        print("Too low")
    else:
        print("Too high")
`
const GUESS_3 = `secret = 7
guess = 0
tries = 0

while guess != secret:
    guess = int(input("Guess 1 to 20: "))
    tries += 1
    if guess == secret:
        print("Correct!")
    elif guess < secret:
        print("Too low")
    else:
        print("Too high")

print(f"You took {tries} tries")
`
const GUESS_4 = `secret = 7
guess = 0
tries = 0

while guess != secret and tries < 5:
    guess = int(input("Guess 1 to 20: "))
    tries += 1
    if guess == secret:
        print("Correct!")
    elif guess < secret:
        print("Too low")
    else:
        print("Too high")

if guess == secret:
    print(f"You took {tries} tries")
else:
    print(f"Out of tries. It was {secret}")
`
const GUESS_5 = GUESS_4.replace('secret = 7', 'import random\n\nsecret = random.randint(1, 20)')

const LOG_0 = `# Time, then temperature, from a sensor in a shed.
log = [
    "08:00,11.5",
    "10:00,14.0",
    "12:00,ERR",
    "14:00,19.5",
    "16:00,17.0",
]

`
const PARSE = `def parse(line):
    parts = line.split(",")
    return {"time": parts[0], "temp": float(parts[1])}

`
const LOG_1 = LOG_0 + PARSE + `print(parse(log[0]))
`
const LOG_2 = LOG_0 + PARSE + `readings = []
bad = 0
for line in log:
    try:
        readings.append(parse(line))
    except ValueError:
        bad += 1

print(f"{len(readings)} good, {bad} bad")
`
const AVERAGE = `def average(values):
    if len(values) == 0:
        return 0
    return sum(values) / len(values)

`
const READ = `readings = []
bad = 0
for line in log:
    try:
        readings.append(parse(line))
    except ValueError:
        bad += 1

temps = []
for r in readings:
    temps.append(r["temp"])

print(f"{len(readings)} good, {bad} bad")
print(f"Average: {average(temps)}")
`
const LOG_3 = LOG_0 + PARSE + AVERAGE + READ
const HOTTEST = `def hottest(readings):
    best = readings[0]
    for r in readings:
        if r["temp"] > best["temp"]:
            best = r
    return best

`
const LOG_4 = LOG_0 + PARSE + AVERAGE + HOTTEST + READ + `peak = hottest(readings)
print(f"Hottest: {peak['temp']} at {peak['time']}")
`
const CHART = `def bar(temp):
    return "#" * round(temp)

`
const LOG_5 = LOG_0 + PARSE + AVERAGE + HOTTEST + CHART + READ + `peak = hottest(readings)
print(f"Hottest: {peak['temp']} at {peak['time']}")
for r in readings:
    print(r["time"], bar(r["temp"]))
`

export const CODE_PROJECTS: CodeProjectContent[] = [
  {
    id: 'launch-countdown', lang: 'cpp', fileName: 'countdown.ino', led: true, starter: COUNT_1,
    steps: [
      {
        title: 'Count down', text: ['You’re writing the launch computer for a model rocket. The sketch already has the serial connection, the LED pin and a variable called `seconds`.', 'A `for` loop can count down as well as up: start high, keep going while the counter is above 0, and use `i--` to take one away.'],
        task: ['Print from `seconds` down to `1`, one number per line.', 'After the loop, print `Lift off!`'],
        hint: '`for (int i = seconds; i > 0; i--) { … }` goes just below the variable. Print `i` inside it.', solution: COUNT_2,
        tests: [
          { out: '5\n4\n3\n2\n1\nLift off!', say: 'Count from 5 to 1, then lift off.' },
          { vars: { seconds: '3' }, out: '3\n2\n1\nLift off!', say: 'Start from the variable, so any countdown length works.' },
        ],
        well: 'The count is right, but it’s over in an instant. Next, make it take real seconds.',
      },
      {
        title: 'Keep time with light', text: ['Each number should last one second, with a short flash of the LED at the start. On for 200 ms and off for 800 ms adds up to 1000.'],
        task: ['Inside the loop, after printing, turn the LED on pin 13 on for `200` ms and off for `800` ms.'],
        hint: 'Four lines: `digitalWrite` HIGH, `delay(200)`, `digitalWrite` LOW, `delay(800)`. Keep them inside the loop’s curly brackets.', solution: COUNT_3,
        tests: [
          { flashes: [200, 200, 200, 200, 200], say: 'There should be one 200 ms flash for each number.' },
          { code: /LOW\s*\)\s*;\s*delay\s*\(\s*800\s*\)/, say: 'Keep the LED off for 800 ms, so each number lasts a full second.' },
          { out: '5\n4\n3\n2\n1\nLift off!', say: 'The printed countdown should stay the same.' },
        ],
        well: 'Now it feels like a countdown.',
      },
      {
        title: 'Make the end urgent', text: ['The last three seconds should look different. An `if` inside the loop can check the counter and choose between two kinds of flash.'],
        task: ['When `i` is `3` or less, make the flash `500` ms on and `500` ms off.', 'Keep the `200` and `800` flash for the earlier seconds.'],
        hint: 'Use `if (i <= 3) { … } else { … }`, with four LED lines in each part.', solution: COUNT_4,
        tests: [
          { flashes: [200, 200, 500, 500, 500], say: 'Seconds 5 and 4 are short flashes. Seconds 3, 2 and 1 are long.' },
          { out: '5\n4\n3\n2\n1\nLift off!', say: 'The printed countdown should stay the same.' },
        ],
        well: 'A decision inside a loop. Most programs are built from exactly that.',
      },
      {
        title: 'Safety checks', text: ['A launch computer should refuse to fly when something’s wrong. In `setup()`, `return;` ends the function early, so nothing after it runs.', 'Add these two variables just under `seconds`:', { code: 'int fuel = 90;\nbool doorClosed = true;' }],
        task: ['Before the loop, check for trouble: `fuel` below `50`, **or** the door not closed.', 'If there’s trouble, print `Launch cancelled` and `return;`'],
        hint: '`if (fuel < 50 || !doorClosed) { … }`. The `!` turns “door closed” into “door not closed”.', solution: COUNT_5,
        tests: [
          { vars: { fuel: '90', doorClosed: 'true' }, out: '5\n4\n3\n2\n1\nLift off!', say: 'Everything is fine, so it should launch.' },
          { vars: { fuel: '20', doorClosed: 'true' }, out: 'Launch cancelled', say: 'There isn’t enough fuel.' },
          { vars: { fuel: '90', doorClosed: 'false' }, out: 'Launch cancelled', say: 'The door is open.' },
          { vars: { fuel: '50', doorClosed: 'true' }, out: '5\n4\n3\n2\n1\nLift off!', say: 'Exactly 50 is enough fuel.' },
        ],
        well: 'Variables, a loop, decisions and hardware, all in one program you wrote yourself.',
      },
    ],
  },
  {
    id: 'morse-lamp', lang: 'cpp', fileName: 'morse.ino', led: true, starter: MORSE_0,
    steps: [
      {
        title: 'Dots and dashes', text: ['Morse code spells letters with short and long flashes. A **dot** lasts 1 unit and a **dash** lasts 3. There’s a gap of 1 unit after each flash.', 'The variable `unit` sets the speed, so use it in your delays instead of typing 100.'],
        task: ['Write two functions below `loop()`: `dot()` and `dash()`.', 'Each turns the LED on for its time, then off for one `unit`.', 'Call `dot();` and then `dash();` in `setup()`.'],
        hint: 'A dash is `delay(unit * 3);` while the LED is on. Everything else is the same as a dot.', solution: MORSE_1,
        tests: [
          { flashes: [100, 300], say: 'It should flash once for 100 ms, then once for 300 ms.' },
          { vars: { unit: '50' }, flashes: [50, 150], say: 'The flashes should get shorter too. Use unit in the delays.' },
          { code: /void\s+dot\s*\([\s\S]*void\s+dash\s*\(|void\s+dash\s*\([\s\S]*void\s+dot\s*\(/, say: 'Write one function called dot and one called dash.' },
        ],
        well: 'It works, but the two functions are nearly the same.',
      },
      {
        title: 'One function, not two', text: ['When you see the same code twice, look for the bit that’s different and make it a parameter. Here, only the number of units changes.'],
        task: ['Replace both functions with one, `flash(int units)`.', 'Use it to send a dot and then a dash.'],
        hint: 'Inside, use `delay(unit * units);` while the LED is on. Then call `flash(1);` and `flash(3);`', solution: MORSE_2,
        tests: [
          { code: /void\s+flash\s*\(\s*int\s+\w+\s*\)/, say: 'Write void flash(int units).' },
          { code: /void\s+(dot|dash)\s*\(/, not: true, say: 'Remove dot() and dash() now that flash() does both jobs.' },
          { flashes: [100, 300], say: 'It should still send a dot, then a dash.' },
        ],
        well: 'Less code, and only one place for a mistake to hide.',
      },
      {
        title: 'Send SOS', text: ['SOS is three dots, three dashes, three dots. Rather than nine calls, keep the message in an array: 1 for a dot and 3 for a dash.', { code: 'int message[] = {1, 1, 1, 3, 3, 3, 1, 1, 1};' }],
        task: ['Add the `message` array at the top of the sketch.', 'In `setup()`, loop over its 9 items and call `flash()` with each one.'],
        hint: 'Because the array already holds the number of units, the loop only needs `flash(message[i]);`', solution: MORSE_3,
        tests: [
          { flashes: [100, 100, 100, 300, 300, 300, 100, 100, 100], say: 'Look for three short, three long, three short.' },
          { code: /\bfor\s*\(/, say: 'Use a for loop to go through the message.' },
          { vars: { message: '{3, 1, 3, 1, 3, 3, 1, 3, 1}' }, flashes: [300, 100, 300, 100, 300, 300, 100, 300, 100], say: 'We swapped in a different message. Your loop should send whatever is in the array.' },
        ],
        well: 'You can now send any message by changing one line.',
      },
      {
        title: 'Gaps between letters', text: ['Without a longer pause, SOS runs together. Letters are 3 units apart. Each flash already ends with 1 unit off, so a letter gap needs 2 more.', 'Use `0` in the array to mean “letter gap”:', { code: 'int message[] = {1, 1, 1, 0, 3, 3, 3, 0, 1, 1, 1};' }],
        task: ['Update the array. It now has 11 items.', 'For a `0`, print a space and wait `unit * 2`. For a dot print `.` and for a dash print `-`, then flash.', 'The serial monitor should show `... --- ...`'],
        hint: 'Start the loop body with `if (message[i] == 0) { … } else { … }`. Use `Serial.print` and not `println`, so it all stays on one line.', solution: MORSE_4,
        tests: [
          { out: '... --- ...', say: 'Print the message as dots, dashes and spaces.' },
          { flashes: [100, 100, 100, 300, 300, 300, 100, 100, 100], say: 'The LED should still flash SOS. A gap shouldn’t flash at all.' },
          { vars: { message: '{3, 0, 1, 0, 1, 3, 0, 3, 3, 0, 1}' }, out: '- . .- -- .', say: 'We swapped in a different message, and it should print that one.' },
        ],
        well: 'Anyone who knows Morse code could read that.',
      },
      {
        title: 'How long is it?', text: ['Finish with a function that gives an answer back. `totalUnits()` works out how many units the whole message takes, without sending it.', 'A flash of `n` units takes `n + 1`, because of the gap after it. A letter gap adds 2.'],
        task: ['Write `int totalUnits()`, which adds up the message and returns the total.', 'After sending, start a new line and print `Units: 28`.'],
        hint: 'Start `total` at 0 and loop over the 11 items. Add 2 for a 0, otherwise add `message[i] + 1`. Then `return total;`', solution: MORSE_5,
        tests: [
          { code: /int\s+totalUnits\s*\(\s*\)/, say: 'Write a function called totalUnits that returns an int.' },
          { call: 'Serial.println(totalUnits());', out: '28', say: 'totalUnits() should return the right total.' },
          { out: '... --- ...\nUnits: 28', say: 'Print the total on its own line after the message.' },
        ],
        well: 'Functions, arrays, loops and decisions working together. That’s a proper program.',
      },
    ],
  },
  {
    id: 'guessing-game', lang: 'python', fileName: 'guess.py', starter: GUESS_0,
    steps: [
      {
        title: 'Take a guess', text: ['The computer picks a number and the player tries to find it. While you’re building, keep the secret as 7 so you can test it easily.'],
        task: ['Ask for a guess with `int(input("Guess 1 to 20: "))`.', 'Print `Correct!`, `Too low` or `Too high`.'],
        hint: 'Use `if guess == secret:`, then `elif guess < secret:`, then `else:`', solution: GUESS_1,
        tests: [
          { inputs: ['7'], has: 'Correct!', say: '7 is the secret.' },
          { inputs: ['3'], has: 'Too low', say: '3 is below the secret.' },
          { inputs: ['15'], has: 'Too high', say: '15 is above the secret.' },
          { vars: { secret: '12' }, inputs: ['9'], has: 'Too low', say: 'Compare the guess with the variable secret.' },
        ],
        well: 'One guess works. Now let the player have another go.',
      },
      {
        title: 'Keep guessing', text: ['Wrap the question and the checks in a `while` loop that runs until the guess is right. The loop compares `guess` before the first question, so give it a starting value that can’t win, such as 0.'],
        task: ['Repeat until `guess` equals `secret`.'],
        hint: 'Add `guess = 0`, then `while guess != secret:`, and indent everything below it by 4 more spaces. Select the lines and add spaces to each.', solution: GUESS_2,
        tests: [
          { inputs: ['3', '15', '7'], out: 'Guess 1 to 20: Too low\nGuess 1 to 20: Too high\nGuess 1 to 20: Correct!', say: 'It should keep asking until the guess is right.' },
          { inputs: ['7'], has: 'Correct!', say: 'A right first guess should finish the game.' },
        ],
        well: 'It’s a game now. Try to beat it in as few guesses as you can.',
      },
      {
        title: 'Count the tries', text: ['A counter starts at 0 before the loop and goes up by one on every pass.'],
        task: ['Count the guesses in a variable called `tries`.', 'After the loop, print a line like `You took 3 tries`.'],
        hint: 'Put `tries = 0` above the loop and `tries += 1` inside it. The final print isn’t indented.', solution: GUESS_3,
        tests: [
          { inputs: ['3', '15', '7'], has: 'You took 3 tries', say: 'That’s three guesses.' },
          { inputs: ['1', '2', '3', '4', '7'], has: 'You took 5 tries', say: 'That’s five guesses.' },
        ],
        well: 'Always guessing the middle number finds 1 to 20 in five tries or fewer.',
      },
      {
        title: 'Only five goes', text: ['Make losing possible. The loop should stop when the guess is right **or** the tries run out. That means it carries on while the guess is wrong **and** there are tries left.'],
        task: ['Stop after `5` tries.', 'If the player never got it, print `Out of tries. It was 7` instead of the number of tries.'],
        hint: 'Use `while guess != secret and tries < 5:`. After the loop, `if guess == secret:` tells you whether they won.', solution: GUESS_4,
        tests: [
          { inputs: ['1', '2', '3', '4', '5', '6'], has: 'Out of tries. It was 7', say: 'Five wrong guesses should end the game.' },
          { inputs: ['1', '2', '3', '4', '7'], has: 'You took 5 tries', say: 'Getting it on the last try still wins.' },
          { vars: { secret: '19' }, inputs: ['1', '2', '3', '4', '5'], has: 'It was 19', say: 'Print the real secret, not always 7.' },
        ],
        well: 'Winning on the very last try is the case most people forget to test.',
      },
      {
        title: 'A real secret', text: ['Python comes with extra tools called **modules**. You bring one in with `import` at the top of the file. `random.randint(1, 20)` picks a whole number from 1 to 20, including both ends.'],
        task: ['Add `import random` as the first line.', 'Set `secret` with `random.randint(1, 20)`. Then play it for real.'],
        hint: 'Replace `secret = 7` with `secret = random.randint(1, 20)`.', solution: GUESS_5,
        tests: [
          { code: /^\s*import\s+random/m, say: 'Add import random at the top.' },
          { code: /secret\s*=\s*random\.randint\(\s*1\s*,\s*20\s*\)/, say: 'Set secret with random.randint(1, 20).' },
          { inputs: ['0', '0', '0', '0', '0'], has: 'Out of tries', say: 'The five-try limit should still work.' },
        ],
        well: 'You’ve written a complete game that you haven’t seen the answer to.',
      },
    ],
  },
  {
    id: 'sensor-log', lang: 'python', fileName: 'shed.py', starter: LOG_0,
    steps: [
      {
        title: 'Split a line', text: ['A sensor in a shed saved these lines. Each has a time, a comma and a temperature, all as text. One reading failed and says `ERR`.', '`line.split(",")` cuts text at each comma and gives you a list of the pieces.'],
        task: ['Write `parse(line)`, which returns a dictionary with the keys `"time"` and `"temp"`.', 'Turn the temperature into a `float`.', 'Print `parse(log[0])` to try it.'],
        hint: '`parts = line.split(",")` gives two pieces. Return `{"time": parts[0], "temp": float(parts[1])}`.', solution: LOG_1,
        tests: [
          { call: 'r = parse("09:30,12.5")\nprint(r["time"])\nprint(r["temp"] + 1)', out: '09:30\n13.5', say: 'We tried parse("09:30,12.5"). The time should be text and the temperature a number.' },
          { has: '11.5', say: 'Print the first reading to try your function.' },
        ],
        well: 'Messy text in, tidy data out.',
      },
      {
        title: 'Survive a bad reading', text: ['`float("ERR")` raises a `ValueError`, which would stop the whole program. Catch it, count it and carry on.'],
        task: ['Loop over `log` and collect the good readings in a list called `readings`.', 'Count the failures in `bad`.', 'Print `4 good, 1 bad`. You can remove the earlier print.'],
        hint: 'Inside the loop, `try:` to append `parse(line)` and `except ValueError:` add one to `bad`.', solution: LOG_2,
        tests: [
          { has: '4 good, 1 bad', say: 'Four lines are fine and one isn’t.' },
          { code: /except\s+ValueError/, say: 'Catch ValueError by name.' },
        ],
        well: 'Real sensor data always has gaps. Now they don’t matter.',
      },
      {
        title: 'Find the average', text: ['Write a small function for the average. Think about the awkward case too: if every reading failed the list is empty, and dividing by 0 is an error.'],
        task: ['Write `average(values)`. For an empty list, return `0`.', 'Put the temperatures from `readings` in a list and print `Average: 15.5`.'],
        hint: 'Start with `if len(values) == 0: return 0`. Collect the temperatures with a loop: `temps.append(r["temp"])`.', solution: LOG_3,
        tests: [
          { call: 'print(average([2, 4, 9]))', out: '5.0', say: 'We tried average([2, 4, 9]).' },
          { call: 'print(average([]))', out: '0', say: 'An empty list should give 0.' },
          { has: 'Average: 15.5', say: 'Print the average of the four good readings.' },
          { has: '4 good, 1 bad', say: 'Keep the count of good and bad readings.' },
        ],
        well: 'Handling the empty list now saves you a crash later.',
      },
      {
        title: 'When was it hottest?', text: ['`max()` would give the highest temperature, but you also want the time it happened. So keep the whole reading: start with the first, and swap whenever you find a hotter one.'],
        task: ['Write `hottest(readings)`, which returns the reading with the highest `"temp"`.', 'Print `Hottest: 19.5 at 14:00`.'],
        hint: 'Start with `best = readings[0]`. In the loop, compare `r["temp"]` with `best["temp"]`.', solution: LOG_4,
        tests: [
          { call: 'print(hottest([{"time": "a", "temp": 3}, {"time": "b", "temp": 8}, {"time": "c", "temp": 5}])["time"])', out: 'b', say: 'hottest() should return the whole reading, not only the temperature.' },
          { has: 'Hottest: 19.5 at 14:00', say: 'Print the temperature and the time.' },
        ],
        well: 'That’s the “best so far” pattern, now working on dictionaries.',
      },
      {
        title: 'Draw a chart', text: ['Multiplying text repeats it: `"#" * 5` is `#####`. That’s enough for a bar chart in a terminal. `round()` turns a decimal into the nearest whole number.'],
        task: ['Write `bar(temp)`, which returns one `#` for each degree, rounded.', 'For every reading, print the time, a space and its bar.'],
        hint: '`return "#" * round(temp)`. Then loop over `readings` and `print(r["time"], bar(r["temp"]))`.', solution: LOG_5,
        tests: [
          { call: 'print(bar(6.2))', out: '######', say: 'We tried bar(6.2), which should be six # marks.' },
          { has: '10:00 ##############\n14:00 ####################\n16:00 #################', say: 'Print one bar for each good reading, in order.' },
        ],
        well: 'You took raw text from a sensor and turned it into a report. The home dashboard project does the same with live data.',
      },
    ],
  },
  PULSE_MONITOR,
  DELIVERY_ROBOT,
]
