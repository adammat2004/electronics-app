import type { CodeLessonContent } from './types'

/** A sketch whose work happens once, in setup(). */
const sketch = (body: string, above = '') => `${above ? above + '\n\n' : ''}void setup() {
  Serial.begin(9600);
${body.split('\n').map(l => (l ? '  ' + l : l)).join('\n')}
}

void loop() {
}`

export const CPP_LESSONS: CodeLessonContent[] = [
  {
    id: 'code-first-program', lang: 'cpp',
    lead: 'A program is a list of instructions that a computer follows exactly, one at a time. You’ll write your first few here, with no experience and no wiring needed.',
    parts: [
      {
        title: 'Make it say something',
        text: [
          'Arduino programs are called **sketches**, and they’re written in a language called C++. Every sketch has the same two parts:',
          { code: 'void setup() {\n  // runs once, when the board starts\n}\n\nvoid loop() {\n  // then this runs over and over, for ever\n}' },
          'The curly brackets `{ }` mark where each part starts and ends. Anything after `//` is a **comment**: a note for people, which the computer skips.',
          'An Arduino has no screen, so it sends text to your computer instead. `Serial.begin(9600);` opens the connection, and `Serial.println("Hi");` sends one line. The window that shows it is called the serial monitor.',
        ],
        exercise: {
          task: ['Press Run and look at the serial monitor under the code.', 'Change the message so it prints `Hello, Arduino!` and run it again.'],
          starter: sketch('Serial.println("Hello, world!");'),
          solution: sketch('Serial.println("Hello, Arduino!");'),
          hint: 'Only change the words between the quote marks. Keep both quote marks, the brackets and the semicolon.',
          tests: [{ out: 'Hello, Arduino!', say: 'The message isn’t quite right. Capitals, the comma and the exclamation mark all count.' }],
          well: 'You changed a program and ran it. Everything else in programming builds on that.',
        },
      },
      {
        title: 'One thing after another',
        text: [
          'Instructions run from top to bottom, one at a time. Each one ends with a **semicolon** `;`, a bit like a full stop.',
          '`Serial.println` moves to a new line when it finishes. `Serial.print`, without the **ln**, stays on the same line, so the next thing follows straight on.',
        ],
        exercise: {
          task: ['Add two more instructions so the sketch counts down `3`, `2`, `1` on separate lines before `Lift off!`'],
          starter: sketch('Serial.println("3");\nSerial.println("Lift off!");'),
          solution: sketch('Serial.println("3");\nSerial.println("2");\nSerial.println("1");\nSerial.println("Lift off!");'),
          hint: 'Copy the first `Serial.println` line, paste it twice underneath, then change the numbers.',
          tests: [{ out: '3\n2\n1\nLift off!', say: 'The lines need to be in this order.' }],
          well: 'Order matters: the computer never looks ahead or guesses what you meant.',
        },
      },
      {
        title: 'When it goes wrong',
        text: [
          'Every programmer gets errors, all day long. An error message is the computer telling you where it got stuck. Read the line number first, then the message.',
          { tip: 'The real mistake is often on the line just above the one in the message, because the computer only notices when it reaches the next thing.' },
        ],
        exercise: {
          task: ['This sketch has two mistakes. Run it, read the message under the code, and fix that line.', 'Run it again to find the second mistake.'],
          starter: sketch('Serial.println("Sensor ready")\nserial.println("Waiting...");'),
          solution: sketch('Serial.println("Sensor ready");\nSerial.println("Waiting...");'),
          hint: 'One line is missing its semicolon. The other starts with a small letter: C++ treats `serial` and `Serial` as different words.',
          tests: [{ out: 'Sensor ready\nWaiting...', say: 'Fix the lines without changing the messages.' }],
          well: 'Missing semicolons and wrong capitals cause most beginner errors. You’ll spot them quickly from now on.',
        },
      },
      {
        title: 'Control something real',
        text: [
          'Code gets more fun when it moves out of the screen. This board has an LED on pin 13. Three instructions control it:',
          '- `pinMode(13, OUTPUT);` says pin 13 will send electricity out\n- `digitalWrite(13, HIGH);` switches it on, and `LOW` switches it off\n- `delay(1000);` waits 1000 milliseconds, which is one second',
          'These go in `loop()`, so the light repeats for ever.',
        ],
        exercise: {
          task: ['Run the sketch and watch the LED.', 'Change it so the LED stays on for 200 ms and off for 800 ms.'],
          led: true,
          starter: 'void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(1000);\n  digitalWrite(13, LOW);\n  delay(1000);\n}',
          solution: 'void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(200);\n  digitalWrite(13, LOW);\n  delay(800);\n}',
          hint: 'The first `delay` is how long it stays on, because it comes after HIGH.',
          tests: [
            { flashes: [200, 200, 200], say: 'The LED should be on for 200 ms at a time.' },
            { code: /digitalWrite\s*\(\s*13\s*,\s*LOW\s*\)\s*;\s*delay\s*\(\s*800\s*\)/, say: 'The LED should stay off for 800 ms.' },
          ],
          well: 'That’s the same program that drives your first circuit, Blink an LED.',
        },
      },
    ],
    quiz: [
      { text: 'How often does the code inside setup() run?', opts: ['Once, when the board starts', 'Over and over', 'Only when you press a button'], right: 0, why: 'setup() runs once, then loop() repeats for as long as the board has power.' },
      { text: 'What goes at the end of an instruction in C++?', opts: ['A full stop', 'A semicolon ;', 'Nothing'], right: 1, why: 'Every instruction ends with a semicolon. Lines that open a block with { don’t need one.' },
      { text: 'What does the computer do with // check the battery?', opts: ['Checks the battery', 'Prints it', 'Skips it'], right: 2, why: 'Everything after // on a line is a comment for people to read.' },
      { text: 'delay(500) waits for...', opts: ['500 seconds', 'half a second', '5 seconds'], right: 1, why: 'delay counts in milliseconds, and there are 1000 in a second.' },
    ],
    real: ['Install the free Arduino IDE, plug in an Uno by USB, choose the board and port, then press Upload. Open the serial monitor from the Tools menu and set it to 9600 baud to match `Serial.begin(9600)`.'],
  },
  {
    id: 'code-variables', lang: 'cpp',
    lead: 'A program that always prints the same thing isn’t much use. Variables let it remember numbers, change them and do sums with them.',
    parts: [
      {
        title: 'A box with a name',
        text: [
          'A **variable** is a named place to keep a value. In C++ you say what type of value it holds, give it a name, then store something in it:',
          { code: 'int brightness = 180;' },
          '`int` is short for integer, a whole number. The `=` means “store this value”, so read the line as “brightness becomes 180”.',
          'Use the name without quote marks to get the value. `Serial.println(brightness);` prints `180`, but `Serial.println("brightness");` prints the word.',
        ],
        exercise: {
          task: ['Make a variable called `sensors` that holds `3`.', 'Print its value on the line after `Sensors connected:`'],
          starter: sketch('// make your variable here\n\nSerial.println("Sensors connected:");\n// print its value here'),
          solution: sketch('int sensors = 3;\n\nSerial.println("Sensors connected:");\nSerial.println(sensors);'),
          hint: 'You need two lines: `int sensors = 3;` and `Serial.println(sensors);` with no quote marks.',
          tests: [
            { out: 'Sensors connected:\n3', say: 'Print the value on its own line.' },
            { vars: { sensors: '7' }, out: 'Sensors connected:\n7', say: 'It should print whatever is in the variable, not always 3.' },
          ],
          well: 'Change the number in one place and every line that uses it follows.',
        },
      },
      {
        title: 'Variables can change',
        text: [
          'You only write the type the first time. After that, store a new value with just the name:',
          { code: 'int count = 10;\ncount = count + 1;   // count is now 11\ncount += 5;          // a shorter way: now 16\ncount++;             // add one: now 17' },
          'It looks odd as maths, but remember that `=` means “becomes”. The computer works out the right side first, then stores the answer on the left.',
        ],
        exercise: {
          task: ['A robot starts with `100` percent battery and each trip uses `15`.', 'After each `// trip` comment, take 15 away from `battery` and print it.'],
          starter: sketch('int battery = 100;\nSerial.println(battery);\n\n// trip 1\n\n// trip 2\n'),
          solution: sketch('int battery = 100;\nSerial.println(battery);\n\n// trip 1\nbattery = battery - 15;\nSerial.println(battery);\n\n// trip 2\nbattery = battery - 15;\nSerial.println(battery);'),
          hint: 'Each trip needs two lines: `battery = battery - 15;` then `Serial.println(battery);`',
          tests: [
            { out: '100\n85\n70', say: 'Print the battery level after each trip.' },
            { vars: { battery: '60' }, out: '60\n45\n30', say: 'Work the new level out from the old one, rather than typing in the answers.' },
          ],
          well: 'Counting things up and down like this is in nearly every program you’ll write.',
        },
      },
      {
        title: 'Whole numbers and decimals',
        text: [
          'The sums use `+`, `-`, `*` for multiply and `/` for divide. There’s one trap: when you divide two whole numbers, C++ throws away the decimal part. `7 / 2` is `3`, not 3.5.',
          'For decimals use a `float`, and make sure at least one number in the sum is a decimal:',
          { code: 'float volts = 7 / 2.0;     // 3.50\nfloat half = 0.5;' },
          'The `%` sign gives the **remainder**. `7 % 2` is `1`, because 2 goes into 7 three times with 1 left over.',
        ],
        exercise: {
          task: ['An Arduino reads a voltage as a number from 0 to 1023, where 1023 means 5 volts.', 'Run the sketch. It prints 0.00, which is wrong.', 'Fix the sum so a reading of `512` prints `2.50`.'],
          starter: sketch('int reading = 512;\nfloat volts = reading / 1023 * 5;\nSerial.println(volts);'),
          solution: sketch('int reading = 512;\nfloat volts = reading / 1023.0 * 5;\nSerial.println(volts);'),
          hint: '`512 / 1023` divides two whole numbers, so the answer is cut down to 0 before it’s multiplied. Write `1023.0` to make it a decimal sum.',
          tests: [
            { out: '2.50', say: 'The answer should be two and a half volts.' },
            { vars: { reading: '1023' }, out: '5.00', say: 'A full reading should give 5 volts.' },
            { vars: { reading: '205' }, out: '1.00', say: 'A low reading should give about 1 volt.' },
          ],
          well: 'You’ll use this exact sum with every analog sensor. An int divided by an int catches everyone once.',
        },
      },
      {
        title: 'Label your numbers',
        text: [
          'A number alone on screen is hard to read. `Serial.print` keeps you on the same line, so you can print a label, then the value, then a unit.',
          'If a value should never change, put `const` in front. The computer then stops you changing it by accident, and the name explains what the number is for.',
          { code: 'const int LED_PIN = 13;' },
        ],
        exercise: {
          task: ['Work out how many hours a battery lasts: `capacity` divided by `current`.', 'Print it on one line, like this: `Lasts 40 hours`'],
          starter: sketch('int capacity = 2000;  // milliamp-hours\nint current = 50;     // milliamps\n'),
          solution: sketch('int capacity = 2000;  // milliamp-hours\nint current = 50;     // milliamps\nint hours = capacity / current;\nSerial.print("Lasts ");\nSerial.print(hours);\nSerial.println(" hours");'),
          hint: 'Print three pieces: `"Lasts "` with a space at the end, then the number, then `" hours"` with a space at the start.',
          tests: [
            { out: 'Lasts 40 hours', say: 'Check the words and the spaces around the number.' },
            { vars: { current: '100' }, out: 'Lasts 20 hours', say: 'Use the variables in your sum so it works for any current.' },
          ],
          well: 'Clear labels make a program’s output useful, especially to you when something breaks.',
        },
      },
    ],
    quiz: [
      { text: 'What does int count = 5; do?', opts: ['Checks whether count is 5', 'Makes a variable called count and stores 5 in it', 'Prints 5'], right: 1, why: 'int makes a whole-number variable and = stores the value.' },
      { text: 'In C++, what is 9 / 2?', opts: ['4.5', '4', '5'], right: 1, why: 'Two whole numbers give a whole number, with the decimal part cut off. Write 9 / 2.0 for 4.5.' },
      { text: 'x is 10. What is it after x = x + 1;?', opts: ['11', '10', 'It’s an error, x can’t equal x + 1'], right: 0, why: 'The right side is worked out first, 11, then stored back in x.' },
      { text: 'What is 10 % 3?', opts: ['3.33', '30', '1'], right: 2, why: '% gives the remainder: 3 goes into 10 three times with 1 left over.' },
    ],
    real: ['An `int` on an Arduino Uno only holds −32,768 to 32,767. Go past the top and it wraps round to a negative number. For bigger numbers use `long`, and for times from `millis()` use `unsigned long`. The simulator doesn’t copy this limit.'],
  },
  {
    id: 'code-decisions', lang: 'cpp',
    lead: 'So far your programs do the same thing every time. With if, a program can look at a value and choose what to do.',
    parts: [
      {
        title: 'If something is true',
        text: [
          'An `if` has a question in round brackets and some code in curly brackets. The code only runs when the answer is true.',
          { code: 'if (temp > 30) {\n  Serial.println("Fan on");\n}' },
          'These signs compare two values:',
          '- `>` more than, and `<` less than\n- `>=` at least, and `<=` at most\n- `==` equal to, and `!=` not equal to',
          { tip: 'Comparing uses two equals signs. One = stores a value, two == ask a question.' },
        ],
        exercise: {
          task: ['When `battery` is less than `20`, print `Charge me`.', 'When it isn’t, print nothing.'],
          starter: sketch('int battery = 12;\n'),
          solution: sketch('int battery = 12;\nif (battery < 20) {\n  Serial.println("Charge me");\n}'),
          hint: 'Put the question in the round brackets: `if (battery < 20) {` and don’t forget the closing `}`.',
          tests: [
            { vars: { battery: '12' }, out: 'Charge me', say: 'A battery at 12 needs charging.' },
            { vars: { battery: '80' }, out: '', say: 'A battery at 80 is fine, so nothing should print.' },
            { vars: { battery: '20' }, out: '', say: 'Exactly 20 isn’t less than 20, so nothing should print.' },
          ],
          well: 'We tried your code with several battery levels, including exactly 20. Values right on the edge are where bugs hide.',
        },
      },
      {
        title: 'Otherwise',
        text: [
          'Add `else` for what to do when the answer is false. Between them you can put as many `else if` questions as you like. The computer checks them from the top and runs **only the first one that’s true**.',
          { code: 'if (light > 700) {\n  Serial.println("Bright");\n} else if (light > 300) {\n  Serial.println("Cloudy");\n} else {\n  Serial.println("Dark");\n}' },
        ],
        exercise: {
          task: ['Print `Hot` when `temp` is above `28`.', 'Print `Cold` when it’s below `15`.', 'Print `Comfortable` for everything else.'],
          starter: sketch('int temp = 21;\n\nif (temp > 28) {\n  Serial.println("Hot");\n}'),
          solution: sketch('int temp = 21;\n\nif (temp > 28) {\n  Serial.println("Hot");\n} else if (temp < 15) {\n  Serial.println("Cold");\n} else {\n  Serial.println("Comfortable");\n}'),
          hint: 'After the closing `}` add `else if (temp < 15) { … }` and then `else { … }`. The last one has no question.',
          tests: [
            { vars: { temp: '35' }, out: 'Hot', say: 'It should print one word.' },
            { vars: { temp: '4' }, out: 'Cold', say: 'It should print one word.' },
            { vars: { temp: '21' }, out: 'Comfortable', say: 'It should print one word.' },
            { vars: { temp: '28' }, out: 'Comfortable', say: '28 isn’t above 28.' },
            { vars: { temp: '15' }, out: 'Comfortable', say: '15 isn’t below 15.' },
          ],
          well: 'A thermostat, a night light and a smoke alarm are all this same shape.',
        },
      },
      {
        title: 'Two questions at once',
        text: [
          'Join questions together with these:',
          '- `&&` means **and**: both must be true\n- `||` means **or**: at least one must be true\n- `!` means **not**: it flips true to false',
          'A `bool` variable holds just `true` or `false`, which is handy for things like “is the door open?”. You can use it as the question: `if (doorOpen)`.',
        ],
        exercise: {
          task: ['A burglar alarm should print `ALARM` only when it is `armed` **and** either the `door` or the `window` is open.', 'Otherwise print `All quiet`.'],
          starter: sketch('bool armed = true;\nbool door = false;\nbool window = true;\n\nif (armed) {\n  Serial.println("ALARM");\n} else {\n  Serial.println("All quiet");\n}'),
          solution: sketch('bool armed = true;\nbool door = false;\nbool window = true;\n\nif (armed && (door || window)) {\n  Serial.println("ALARM");\n} else {\n  Serial.println("All quiet");\n}'),
          hint: 'Put the or-part in its own brackets so it’s worked out first: `armed && (door || window)`.',
          tests: [
            { vars: { armed: 'true', door: 'false', window: 'true' }, out: 'ALARM', say: 'The window is open and the alarm is armed.' },
            { vars: { armed: 'true', door: 'true', window: 'false' }, out: 'ALARM', say: 'The door is open and the alarm is armed.' },
            { vars: { armed: 'true', door: 'false', window: 'false' }, out: 'All quiet', say: 'Nothing is open.' },
            { vars: { armed: 'false', door: 'false', window: 'true' }, out: 'All quiet', say: 'The alarm isn’t armed.' },
            { vars: { armed: 'false', door: 'true', window: 'true' }, out: 'All quiet', say: 'The alarm isn’t armed.' },
          ],
          well: 'Without the inner brackets, an open window would set it off even when it isn’t armed.',
        },
      },
      {
        title: 'Decide with hardware',
        text: [
          'The question can use anything your program knows. Here a variable stands in for a light sensor. In the full projects, that number comes from a real pin.',
        ],
        exercise: {
          task: ['Turn the LED on pin 13 on when `light` is below `300`.', 'Turn it off otherwise.'],
          led: true,
          starter: 'int light = 150;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  // decide here\n\n  delay(100);\n  digitalWrite(13, LOW);\n  delay(100);\n}',
          solution: 'int light = 150;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  if (light < 300) {\n    digitalWrite(13, HIGH);\n  } else {\n    digitalWrite(13, LOW);\n  }\n\n  delay(100);\n  digitalWrite(13, LOW);\n  delay(100);\n}',
          hint: 'Use `digitalWrite(13, HIGH);` inside the `if` and `digitalWrite(13, LOW);` inside the `else`. Leave the lines below as they are, so the LED blinks when it’s dark.',
          tests: [
            { code: /if\s*\(/, say: 'Use an if to decide.' },
            { flashes: [100, 100, 100], say: 'With light at 150 it’s dark, so the LED should flash.' },
            { code: /if\s*\(\s*(light\s*<\s*300|300\s*>\s*light|light\s*<=\s*299|light\s*>=\s*300|300\s*<=\s*light)\s*\)/, say: 'The LED should come on only when light is below 300.' },
          ],
          well: 'Swap the variable for `analogRead(A0)` and you have an automatic night light.',
        },
      },
    ],
    quiz: [
      { text: 'Which line asks whether x is 5?', opts: ['if (x = 5)', 'if (x == 5)', 'if x is 5'], right: 1, why: 'Two equals signs compare. One would store 5 in x.' },
      { text: 'temp is 40. The code is: if (temp > 20) print A, else if (temp > 30) print B. What prints?', opts: ['A', 'B', 'A and B'], right: 0, why: 'Only the first true branch runs. To catch 40 separately, ask about 30 first.' },
      { text: 'When is (a && b) true?', opts: ['When either is true', 'Only when both are true', 'When neither is true'], right: 1, why: '&& means and. For either one, use ||.' },
      { text: 'score is 50. Is score >= 50 true?', opts: ['Yes', 'No'], right: 0, why: '>= means at least, so 50 counts. With > it wouldn’t.' },
    ],
    real: ['The simulator stops you if you write `if (x = 5)`. The Arduino IDE usually lets it through, stores 5 in `x` and treats the answer as true. If an `if` always seems to run, look for a missing `=` first.'],
  },
  {
    id: 'code-loops', lang: 'cpp',
    lead: 'Computers never get bored. A loop repeats some code as many times as you like, so you write it once.',
    parts: [
      {
        title: 'Repeat while something is true',
        text: [
          'A `while` loop looks like an `if`, but it goes back and asks the question again after each pass. It stops when the answer is false.',
          { code: 'int n = 1;\nwhile (n <= 3) {\n  Serial.println(n);\n  n = n + 1;\n}' },
          'That prints 1, 2 and 3. The last line matters: without it `n` would stay at 1 and the loop would never end. That’s called an **infinite loop**.',
        ],
        exercise: {
          task: ['A water tank holds `level` litres and drains `10` at a time.', 'While `level` is more than `0`, print it and then take 10 away.', 'After the loop, print `Empty`.'],
          starter: sketch('int level = 40;\n\n// your loop here\n\nSerial.println("Empty");'),
          solution: sketch('int level = 40;\n\nwhile (level > 0) {\n  Serial.println(level);\n  level = level - 10;\n}\n\nSerial.println("Empty");'),
          hint: 'Start with `while (level > 0) {`. Inside, print `level`, then store a smaller value in it.',
          tests: [
            { vars: { level: '40' }, out: '40\n30\n20\n10\nEmpty', say: 'It should print every level, then Empty.' },
            { vars: { level: '20' }, out: '20\n10\nEmpty', say: 'It should work for any starting level.' },
          ],
          well: 'If you forgot to change level you’d have seen it print for ever. Press Stop when that happens.',
        },
      },
      {
        title: 'Count with for',
        text: [
          'Counting is so common that it has its own loop. `for` puts the start, the question and the step on one line:',
          { code: 'for (int i = 0; i < 5; i++) {\n  Serial.println(i);\n}' },
          '- `int i = 0` runs once, at the start\n- `i < 5` is checked before every pass\n- `i++` runs after every pass and adds one',
          'That runs 5 times and prints 0 to 4. Programmers usually count from 0, and you’ll see why when you get to arrays.',
        ],
        exercise: {
          task: ['Use a `for` loop to print the 7 times table from `7` to `70`, one number per line.'],
          starter: sketch('for (int i = 1; i <= 3; i++) {\n  Serial.println(i);\n}'),
          solution: sketch('for (int i = 1; i <= 10; i++) {\n  Serial.println(i * 7);\n}'),
          hint: 'Make the loop run from 1 to 10, and print `i * 7` instead of `i`.',
          tests: [
            { out: '7\n14\n21\n28\n35\n42\n49\n56\n63\n70', say: 'It should print ten numbers.' },
            { code: /\bfor\s*\(/, say: 'Use a for loop.' },
          ],
          well: 'Two lines of code, ten lines of output. It would be the same two lines for a thousand.',
        },
      },
      {
        title: 'Add things up',
        text: [
          'To total something, make a variable before the loop that starts at 0, then add to it on every pass. You can also put an `if` inside a loop to treat some passes differently.',
          'Where you print matters. Inside the loop you see every step. After the closing `}` you see only the final answer.',
        ],
        exercise: {
          task: ['Add up all the **even** numbers from `1` to `limit`.', 'Print only the final total.'],
          starter: sketch('int limit = 10;\nint total = 0;\n\nfor (int i = 1; i <= limit; i++) {\n  total = total + i;\n}\n\nSerial.println(total);'),
          solution: sketch('int limit = 10;\nint total = 0;\n\nfor (int i = 1; i <= limit; i++) {\n  if (i % 2 == 0) {\n    total = total + i;\n  }\n}\n\nSerial.println(total);'),
          hint: 'A number is even when dividing by 2 leaves nothing over: `if (i % 2 == 0)`.',
          tests: [
            { vars: { limit: '10' }, out: '30', say: '2 + 4 + 6 + 8 + 10 is 30.' },
            { vars: { limit: '7' }, out: '12', say: '2 + 4 + 6 is 12.' },
          ],
          well: 'A loop, a decision and a running total: that covers a surprising amount of real programming.',
        },
      },
      {
        title: 'Loops inside loops',
        text: [
          'A loop can hold another loop. The inner one runs from start to finish on every pass of the outer one. Two more tools help you steer:',
          '- `break;` leaves the loop straight away\n- `continue;` skips to the next pass',
        ],
        exercise: {
          task: ['Flash the LED in three groups: one flash, then two, then three.', 'Each flash is on for `100` ms and off for `100` ms. Wait `500` ms after each group.'],
          led: true,
          starter: 'void setup() {\n  pinMode(13, OUTPUT);\n\n  for (int group = 1; group <= 3; group++) {\n    // flash "group" times here\n    digitalWrite(13, HIGH);\n    delay(100);\n    digitalWrite(13, LOW);\n    delay(100);\n\n    delay(500);\n  }\n}\n\nvoid loop() {\n}',
          solution: 'void setup() {\n  pinMode(13, OUTPUT);\n\n  for (int group = 1; group <= 3; group++) {\n    for (int i = 0; i < group; i++) {\n      digitalWrite(13, HIGH);\n      delay(100);\n      digitalWrite(13, LOW);\n      delay(100);\n    }\n\n    delay(500);\n  }\n}\n\nvoid loop() {\n}',
          hint: 'Wrap the four flash lines in `for (int i = 0; i < group; i++) { … }`. Use `group` as the limit, so it grows each time.',
          tests: [
            { flashes: [100, 100, 100, 100, 100, 100], say: 'There should be 1 + 2 + 3 = 6 flashes of 100 ms.' },
            { code: /for[\s\S]*for/, say: 'Put a second for loop inside the first.' },
          ],
          well: 'Using the outer counter as the inner limit is a neat trick you’ll meet again.',
        },
      },
    ],
    quiz: [
      { text: 'How many times does for (int i = 0; i < 4; i++) run?', opts: ['3', '4', '5'], right: 1, why: 'i is 0, 1, 2 and 3. When it reaches 4 the question is false.' },
      { text: 'A while loop never stops. What’s the likely cause?', opts: ['Nothing inside it changes the value in the question', 'It has too many lines', 'It needs a semicolon after the brackets'], right: 0, why: 'If the question’s answer never changes, the loop can’t end.' },
      { text: 'You want to print a total once. Where does the print go?', opts: ['Inside the loop', 'After the loop’s closing }'], right: 1, why: 'Anything inside the loop runs on every pass.' },
      { text: 'What does break; do?', opts: ['Stops the program', 'Leaves the loop', 'Skips one pass'], right: 1, why: 'break leaves the loop and carries on below it. continue skips to the next pass.' },
    ],
    real: ['On an Arduino, `loop()` is already a loop that never ends. If you put a very long `for` or `while` inside it, the board can’t check its buttons or sensors until that loop finishes. The lesson on doing two things at once shows how to get round that.'],
  },
  {
    id: 'code-functions', lang: 'cpp',
    lead: 'A function is a block of code with a name. Write it once, then use it anywhere by calling that name.',
    parts: [
      {
        title: 'Name a job',
        text: [
          'You’ve been calling functions all along: `delay()` and `digitalWrite()` are functions someone else wrote. Here’s how to write your own:',
          { code: 'void beepTwice() {\n  Serial.println("Beep");\n  Serial.println("Beep");\n}' },
          'That only **defines** the function. Nothing happens until you **call** it with `beepTwice();`. Functions go outside `setup()` and `loop()`, never inside them.',
        ],
        exercise: {
          task: ['Finish the function `flash()` so it turns the LED on for `150` ms, then off for `150` ms.', 'Call it three times from `setup()`.'],
          led: true,
          starter: 'void setup() {\n  pinMode(13, OUTPUT);\n  flash();\n}\n\nvoid loop() {\n}\n\nvoid flash() {\n  digitalWrite(13, HIGH);\n\n}',
          solution: 'void setup() {\n  pinMode(13, OUTPUT);\n  flash();\n  flash();\n  flash();\n}\n\nvoid loop() {\n}\n\nvoid flash() {\n  digitalWrite(13, HIGH);\n  delay(150);\n  digitalWrite(13, LOW);\n  delay(150);\n}',
          hint: 'Inside `flash()` you need HIGH, a delay, LOW and another delay. A `for` loop around the call works too.',
          tests: [
            { flashes: [150, 150, 150], say: 'The LED should flash three times, for 150 ms each.' },
            { code: /void\s+flash\s*\(\s*\)/, say: 'Keep the function called flash().' },
          ],
          well: 'setup() now reads like a plan: flash, flash, flash. The details live somewhere else.',
        },
      },
      {
        title: 'Give it some input',
        text: [
          'Functions are far more useful when you can hand them a value. List the inputs, called **parameters**, in the round brackets, each with a type and a name:',
          { code: 'void flash(int ms) {\n  digitalWrite(13, HIGH);\n  delay(ms);\n  digitalWrite(13, LOW);\n  delay(ms);\n}' },
          'Now `flash(50);` is quick and `flash(1000);` is slow. Inside the function, `ms` is a variable that holds whatever you passed in.',
        ],
        exercise: {
          task: ['Write a function `countdown` that takes an `int` called `from`.', 'It should print from that number down to `1`, then print `Go`.'],
          starter: sketch('countdown(3);') + '\n\n// write countdown here\n',
          solution: sketch('countdown(3);') + '\n\nvoid countdown(int from) {\n  for (int i = from; i > 0; i--) {\n    Serial.println(i);\n  }\n  Serial.println("Go");\n}',
          hint: 'Start with `void countdown(int from) {`. A `for` loop can count down: `for (int i = from; i > 0; i--)`.',
          tests: [
            { out: '3\n2\n1\nGo', say: 'countdown(3) should count from 3.' },
            { call: 'countdown(5);', out: '5\n4\n3\n2\n1\nGo', say: 'We also called countdown(5), and it should count from 5.' },
          ],
          well: 'One function now does every countdown you’ll need.',
        },
      },
      {
        title: 'Get an answer back',
        text: [
          '`void` means a function gives nothing back. If it works something out, put the type of the answer there instead, and hand it back with `return`:',
          { code: 'int doubled(int x) {\n  return x * 2;\n}\n\nint y = doubled(21);   // y is 42' },
          '`return` also ends the function, so nothing after it runs. You can have more than one, for example inside an `if`.',
        ],
        exercise: {
          task: ['Write `toFahrenheit`, which takes a `float` called `celsius` and returns the temperature in Fahrenheit.', 'Multiply by `9.0 / 5.0`, then add `32`.'],
          starter: sketch('Serial.println(toFahrenheit(20));') + '\n\nfloat toFahrenheit(float celsius) {\n  return 0;\n}',
          solution: sketch('Serial.println(toFahrenheit(20));') + '\n\nfloat toFahrenheit(float celsius) {\n  return celsius * 9.0 / 5.0 + 32;\n}',
          hint: 'Replace the 0 after `return` with the whole sum: `celsius * 9.0 / 5.0 + 32`.',
          tests: [
            { out: '68.00', say: '20 °C is 68 °F.' },
            { call: 'Serial.println(toFahrenheit(100));', out: '212.00', say: 'We also tried 100 °C, which is 212 °F.' },
            { call: 'Serial.println(toFahrenheit(-40));', out: '-40.00', say: 'We also tried −40, which is the same in both.' },
          ],
          well: 'Return the answer rather than printing it, and you can print it, store it or use it in a decision.',
        },
      },
      {
        title: 'What a function can see',
        text: [
          'A variable made inside a function belongs to it, and vanishes when it ends. That’s a **local** variable. One made at the top of the sketch, outside everything, is **global**: every function can see it, and it keeps its value.',
          'Use a global when something must be remembered between passes of `loop()`, such as a count. Use locals and parameters for the rest, so functions don’t trip over each other.',
        ],
        exercise: {
          task: ['This press counter always prints 1, because `presses` is made afresh on every call.', 'Move it to the top of the sketch so it counts `1`, `2`, `3`.'],
          starter: sketch('buttonPressed();\nbuttonPressed();\nbuttonPressed();') + '\n\nvoid buttonPressed() {\n  int presses = 0;\n  presses++;\n  Serial.println(presses);\n}',
          solution: sketch('buttonPressed();\nbuttonPressed();\nbuttonPressed();', 'int presses = 0;') + '\n\nvoid buttonPressed() {\n  presses++;\n  Serial.println(presses);\n}',
          hint: 'Cut `int presses = 0;` out of the function and paste it above `void setup()`.',
          tests: [{ out: '1\n2\n3', say: 'The count should carry on from one call to the next.' }],
          well: 'You’ll use a global like this for button states, best scores and the time something last happened.',
        },
      },
    ],
    quiz: [
      { text: 'You wrote a function but nothing happens. Why?', opts: ['You haven’t called it', 'Functions only work in loop()', 'It needs a longer name'], right: 0, why: 'Defining a function only describes it. Calling it runs it.' },
      { text: 'What does the int mean in int area(int w, int h)?', opts: ['The function takes one input', 'The function gives back a whole number', 'The function runs once'], right: 1, why: 'The type in front of the name is the type of the answer.' },
      { text: 'What does return do?', opts: ['Starts the function again', 'Hands back a value and ends the function', 'Prints a value'], right: 1, why: 'The value goes to wherever the function was called.' },
      { text: 'A variable made inside a function is...', opts: ['Visible everywhere', 'Only visible inside that function'], right: 1, why: 'It’s local. Pass values in as parameters and out with return.' },
    ],
    real: ['The Arduino IDE lets you call a function that’s written further down the file, as you did here. In plain C++ you’d have to put it first, or declare it at the top.'],
  },
  {
    id: 'code-arrays', lang: 'cpp',
    lead: 'Ten sensor readings shouldn’t need ten variables. An array keeps a whole list under one name.',
    parts: [
      {
        title: 'A numbered row of boxes',
        text: [
          'An **array** holds several values of the same type. Put square brackets after the name and list the values in curly brackets:',
          { code: 'int pins[] = {9, 10, 11};\nSerial.println(pins[0]);   // 9\npins[1] = 6;               // now 9, 6, 11' },
          'Each value has a number called its **index**, and counting starts at **0**. An array of 3 items has indexes 0, 1 and 2. There is no `pins[3]`.',
        ],
        exercise: {
          task: ['Print the **first** and the **last** temperature in the list, each on its own line.', 'Then change the second one to `25` and print it.'],
          starter: sketch('int temps[] = {18, 21, 24, 19};\n'),
          solution: sketch('int temps[] = {18, 21, 24, 19};\nSerial.println(temps[0]);\nSerial.println(temps[3]);\ntemps[1] = 25;\nSerial.println(temps[1]);'),
          hint: 'The first is `temps[0]`. There are four values, so the last is `temps[3]` and the second is `temps[1]`.',
          tests: [
            { out: '18\n19\n25', say: 'Print the first, the last, then the changed second value.' },
            { vars: { temps: '{5, 6, 7, 8}' }, out: '5\n8\n25', say: 'Read the values from the array rather than typing them.' },
          ],
          well: 'Counting from 0 feels wrong for about a week, then it feels normal.',
        },
      },
      {
        title: 'Visit every item',
        text: [
          'Arrays and `for` loops belong together. Let the counter run from 0 up to, but not including, the number of items, and use it as the index.',
          { code: 'for (int i = 0; i < 4; i++) {\n  Serial.println(temps[i]);\n}' },
          { tip: 'Use < and not <= here. One step too far reads past the end of the array. The simulator stops you, but a real Arduino just hands back rubbish.' },
        ],
        exercise: {
          task: ['Work out the average of the five readings and print it with decimals.', 'The answer for this list is `21.40`.'],
          starter: sketch('int readings[] = {20, 22, 21, 23, 21};\nint total = 0;\n\n// add up all five readings here\n\nSerial.println(total / 5.0);'),
          solution: sketch('int readings[] = {20, 22, 21, 23, 21};\nint total = 0;\n\nfor (int i = 0; i < 5; i++) {\n  total = total + readings[i];\n}\n\nSerial.println(total / 5.0);'),
          hint: 'Loop with `i` from 0 to 4 and add `readings[i]` to `total` each time.',
          tests: [
            { out: '21.40', say: 'The five readings add up to 107.' },
            { vars: { readings: '{1, 2, 3, 4, 6}' }, out: '3.20', say: 'It should work for any five readings.' },
          ],
          well: 'Averaging a few readings is how real devices smooth out a jumpy sensor.',
        },
      },
      {
        title: 'Find the biggest',
        text: [
          'To find the largest value, start by assuming it’s the first one. Then look at each item in turn, and whenever you find a bigger one, remember that instead.',
          'Starting from the first item, and not from 0, means it still works when every value is below zero.',
        ],
        exercise: {
          task: ['Finish `highest()` so it returns the largest value in the global array `levels`.'],
          starter: sketch('Serial.println(highest());', 'int levels[] = {12, 45, 7, 38, 41, 9};') + '\n\nint highest() {\n  int best = levels[0];\n\n  return best;\n}',
          solution: sketch('Serial.println(highest());', 'int levels[] = {12, 45, 7, 38, 41, 9};') + '\n\nint highest() {\n  int best = levels[0];\n  for (int i = 1; i < 6; i++) {\n    if (levels[i] > best) {\n      best = levels[i];\n    }\n  }\n  return best;\n}',
          hint: 'Loop over the six items. Inside, use `if (levels[i] > best)` and store the new value in `best`.',
          tests: [
            { out: '45', say: 'The highest level in the list is 45.' },
            { vars: { levels: '{3, 1, 4, 1, 5, 9}' }, out: '9', say: 'It should also work when the biggest is last.' },
            { vars: { levels: '{-8, -3, -20, -5, -9, -4}' }, out: '-3', say: 'It should also work with numbers below zero.' },
          ],
          well: 'Swap > for < and you have the lowest. This “best so far” pattern turns up everywhere.',
        },
      },
      {
        title: 'Store a pattern',
        text: ['An array can also be a script for your program to follow. Here each number is how long the LED stays on. Change the list and you change the show, without touching the code that plays it.'],
        exercise: {
          task: ['Play the whole `rhythm`: for each number, turn the LED on for that many milliseconds, then off for `100` ms.'],
          led: true,
          starter: 'int rhythm[] = {100, 100, 400, 100, 400};\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n\n}\n\nvoid loop() {\n}',
          solution: 'int rhythm[] = {100, 100, 400, 100, 400};\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n  for (int i = 0; i < 5; i++) {\n    digitalWrite(13, HIGH);\n    delay(rhythm[i]);\n    digitalWrite(13, LOW);\n    delay(100);\n  }\n}\n\nvoid loop() {\n}',
          hint: 'Inside the loop, use `delay(rhythm[i]);` after switching the LED on.',
          tests: [{ flashes: [100, 100, 400, 100, 400], say: 'The LED should follow the rhythm: short, short, long, short, long.' }],
          well: 'You’ve separated the data from the code. In the next project you’ll use that to send Morse code.',
        },
      },
    ],
    quiz: [
      { text: 'int a[] = {4, 8, 15}; What is a[1]?', opts: ['4', '8', '15'], right: 1, why: 'Indexes start at 0, so a[0] is 4 and a[1] is 8.' },
      { text: 'An array has 6 items. What’s the last index?', opts: ['5', '6', '7'], right: 0, why: 'They’re numbered 0 to 5.' },
      { text: 'Which loop visits all 6 items safely?', opts: ['for (int i = 1; i <= 6; i++)', 'for (int i = 0; i <= 6; i++)', 'for (int i = 0; i < 6; i++)'], right: 2, why: 'The first misses item 0 and both of the others’ mistakes reach index 6, which doesn’t exist.' },
      { text: 'Why keep an LED pattern in an array?', opts: ['It uses less electricity', 'You can change the pattern without changing the code', 'LEDs only work with arrays'], right: 1, why: 'The code that plays it works for any list.' },
    ],
    real: ['An Uno has only 2 KB of working memory. An array of 1000 `int` values would need 2000 bytes, which is nearly all of it. For small numbers from 0 to 255, use `byte` in place of `int` to halve the space.'],
  },
  {
    id: 'code-debugging', lang: 'cpp',
    lead: 'A bug is when a program runs but does the wrong thing. Finding bugs is a skill with a method, and you can learn it.',
    parts: [
      {
        title: 'Print what it’s thinking',
        text: [
          'When a program surprises you, don’t stare at it. Ask it. Add `Serial.println` lines that show what each variable holds, then look for the first value that isn’t what you expected. The bug is just before that.',
          { code: 'Serial.print("i = ");\nSerial.print(i);\nSerial.print(", total = ");\nSerial.println(total);' },
        ],
        exercise: {
          task: ['This sketch should add up four prices and print `50`. It prints something else.', 'Add prints inside the loop to see what’s happening, then fix the bug.', 'Take your extra prints out again before the final run.'],
          starter: sketch('int prices[] = {5, 10, 15, 20};\nint total = 0;\n\nfor (int i = 1; i < 4; i++) {\n  total = total + prices[i];\n}\n\nSerial.println(total);'),
          solution: sketch('int prices[] = {5, 10, 15, 20};\nint total = 0;\n\nfor (int i = 0; i < 4; i++) {\n  total = total + prices[i];\n}\n\nSerial.println(total);'),
          hint: 'The answer is 5 too small. Which price is 5, and what is its index?',
          tests: [
            { out: '50', say: 'All four prices should be counted, with nothing extra printed.' },
            { vars: { prices: '{1, 1, 1, 1}' }, out: '4', say: 'It should work for any four prices.' },
          ],
          well: 'Starting or stopping one step out is so common it has a name: an off-by-one error.',
        },
      },
      {
        title: 'Test the edges',
        text: ['Code often works for ordinary values and fails right at a limit. Try the values on each side of every boundary, and the smallest and largest that could happen.'],
        exercise: {
          task: ['A lift carries up to `8` people, and 8 is allowed.', 'It should print `Going up` for 1 to 8 people, `Too many` for more, and `Nobody here` for 0.', 'Change `people` to 0, 1, 8 and 9 and fix what goes wrong.'],
          starter: sketch('int people = 4;\n\nif (people < 8) {\n  Serial.println("Going up");\n} else {\n  Serial.println("Too many");\n}'),
          solution: sketch('int people = 4;\n\nif (people == 0) {\n  Serial.println("Nobody here");\n} else if (people <= 8) {\n  Serial.println("Going up");\n} else {\n  Serial.println("Too many");\n}'),
          hint: 'Ask about `people == 0` first, then use `<=` so that 8 is allowed.',
          tests: [
            { vars: { people: '0' }, out: 'Nobody here', say: 'An empty lift shouldn’t move.' },
            { vars: { people: '1' }, out: 'Going up', say: 'One person can use the lift.' },
            { vars: { people: '8' }, out: 'Going up', say: 'Eight people are allowed.' },
            { vars: { people: '9' }, out: 'Too many', say: 'Nine is over the limit.' },
          ],
          well: 'The original passed every ordinary test. Only 0 and 8 gave it away.',
        },
      },
      {
        title: 'Change one thing at a time',
        text: [
          'A method that works every time:',
          '- Say exactly what should happen and what does happen\n- Guess one cause\n- Change one thing to test the guess, then run it\n- If it didn’t help, put it back before trying the next idea',
          'If you change five things at once and it works, you won’t know why. If it gets worse, you won’t know that either.',
        ],
        exercise: {
          task: ['The LED should flash `3` times, on for `200` ms each. This sketch has three bugs. Find and fix them one at a time.'],
          led: true,
          starter: 'int flashes = 3;\n\nvoid setup() {\n  pinMode(12, OUTPUT);\n  for (int i = 0; i <= flashes; i++) {\n    digitalWrite(13, HIGH);\n    delay(200);\n    digitalWrite(13, LOW);\n  }\n}\n\nvoid loop() {\n}',
          solution: 'int flashes = 3;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n  for (int i = 0; i < flashes; i++) {\n    digitalWrite(13, HIGH);\n    delay(200);\n    digitalWrite(13, LOW);\n    delay(200);\n  }\n}\n\nvoid loop() {\n}',
          hint: 'Check the pin number in `pinMode`, how many times the loop runs, and whether the LED ever gets time to be off.',
          tests: [
            { code: /pinMode\s*\(\s*(13|LED_BUILTIN)\s*,\s*OUTPUT\s*\)/, say: 'One bug is left in pinMode. Which pin is the LED on?' },
            { code: /digitalWrite\s*\(\s*13\s*,\s*LOW\s*\)\s*;\s*delay\s*\(\s*[1-9]\d+\s*\)/, say: 'The LED goes off and straight back on, so you never see it off. Give it time.' },
            { code: /i\s*<=\s*flashes/, not: true, say: 'Count the flashes. There’s one too many.' },
            { flashes: [200, 200, 200], say: 'The LED should flash three times, for 200 ms each.' },
          ],
          well: 'Three bugs, one symptom: “it doesn’t look right”. Taking them one at a time is what made it manageable.',
        },
      },
    ],
    quiz: [
      { text: 'Your program gives a wrong answer. What’s a good first step?', opts: ['Rewrite it from scratch', 'Print the variables along the way to see where it goes wrong', 'Change several lines and hope'], right: 1, why: 'Find the first value that’s wrong, and the bug is just before it.' },
      { text: 'A shop gives a discount for 10 items or more. Which values are most worth testing?', opts: ['3 and 50', '9, 10 and 0', '100 and 1000'], right: 1, why: 'Bugs hide at the edges, so test on both sides of the limit and the smallest value.' },
      { text: 'What’s an off-by-one error?', opts: ['A loop or index that starts or stops one step out', 'A missing semicolon', 'A wire in the wrong hole'], right: 0, why: 'Often it’s <= where < was meant, or starting at 1 instead of 0.' },
    ],
    real: ['With real hardware there’s one more suspect: the wiring. Print the sensor’s reading first. If the reading is wrong, look at the circuit. If the reading is right but the behaviour is wrong, look at the code.'],
  },
]
