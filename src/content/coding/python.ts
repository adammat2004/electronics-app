import type { CodeLessonContent } from './types'

export const PYTHON_LESSONS: CodeLessonContent[] = [
  {
    id: 'python-basics', lang: 'python',
    lead: 'Python is the main language on the Raspberry Pi, and one of the easiest to read. You can start here even if you’ve never written code.',
    parts: [
      {
        title: 'Print something',
        text: [
          'A Python program is a list of instructions that runs from top to bottom. `print()` shows something on screen:',
          { code: 'print("Hello")\nprint(2 + 3)' },
          'Text goes in quote marks, and is called a **string**. Numbers don’t need quotes, so Python works out the sum and prints 5. Anything after a `#` is a comment, which Python skips.',
          { tip: 'Coming from Arduino? There’s no setup(), no loop() and no semicolons. The script runs once and stops.' },
        ],
        exercise: {
          task: ['Print `Hello, Pi!` on the first line.', 'On the second line, print how many seconds there are in a day by letting Python do the sum `60 * 60 * 24`.'],
          starter: 'print("Hello, world!")\n',
          solution: 'print("Hello, Pi!")\nprint(60 * 60 * 24)\n',
          hint: 'Don’t put quote marks around the sum, or Python will print it as text instead of working it out.',
          tests: [{ out: 'Hello, Pi!\n86400', say: 'It should print two lines.' }],
          well: 'Python is a very good calculator, among other things.',
        },
      },
      {
        title: 'Remember a value',
        text: [
          'A **variable** is a name for a value. In Python you just pick a name and use `=` to store something in it:',
          { code: 'temp = 21\nroom = "kitchen"\ntemp = temp + 1' },
          'Read `=` as “becomes”. Python works out the right side first, then stores it, so `temp` is now 22. `temp += 1` is a shorter way to write the same thing.',
          'To mix text and values, put an `f` before the quotes and the names in curly brackets. That’s an **f-string**:',
          { code: 'print(f"The {room} is {temp} degrees")' },
        ],
        exercise: {
          task: ['Make a variable for the `power`: `volts` times `amps`.', 'Use an f-string to print `The lamp uses 60 watts`, with the number coming from your variable.'],
          starter: 'volts = 12\namps = 5\n',
          solution: 'volts = 12\namps = 5\npower = volts * amps\nprint(f"The lamp uses {power} watts")\n',
          hint: 'First `power = volts * amps`, then `print(f"The lamp uses {power} watts")`. Don’t forget the f.',
          tests: [
            { out: 'The lamp uses 60 watts', say: 'Check the words and the spaces.' },
            { vars: { amps: '3' }, out: 'The lamp uses 36 watts', say: 'Work the power out from the variables.' },
          ],
          well: 'If you see {power} in the output, the f is missing.',
        },
      },
      {
        title: 'Ask a question',
        text: [
          '`input()` waits for someone to type something and press Enter, then hands you what they typed:',
          { code: 'name = input("Your name? ")\nprint(f"Hi {name}")' },
          'When you run this one, type your answer in the box under the terminal.',
        ],
        exercise: {
          task: ['Ask for the user’s `name` and then for their `board`.', 'Print one line like this: `Ada is learning on a Raspberry Pi`'],
          starter: 'name = input("What is your name? ")\n',
          solution: 'name = input("What is your name? ")\nboard = input("Which board do you have? ")\nprint(f"{name} is learning on a {board}")\n',
          hint: 'Use `input()` a second time and store it in `board`. Then print both with one f-string.',
          tests: [
            { inputs: ['Ada', 'Raspberry Pi'], has: 'Ada is learning on a Raspberry Pi', say: 'It should put both answers in the sentence.' },
            { inputs: ['Sam', 'Arduino'], has: 'Sam is learning on a Arduino', say: 'It should use whatever was typed.' },
          ],
          well: 'Your program now has a conversation instead of just talking.',
        },
      },
      {
        title: 'Text or number?',
        text: [
          'Every value has a **type**. The common ones are `str` for text, `int` for whole numbers, `float` for decimals and `bool` for `True` or `False`.',
          'What comes out of `input()` is always text, even if someone types 5. Text can’t be used in sums, so turn it into a number first with `int()` or `float()`:',
          { code: 'age = int(input("Age? "))\nprint(age + 1)' },
          'Dividing with `/` always gives a decimal. Use `//` for a whole number answer and `%` for the remainder.',
        ],
        exercise: {
          task: ['Run this and type `9`, then `45`. Read the error.', 'Fix it so it works out the resistance as `volts / amps`, allowing decimals.'],
          starter: 'volts = input("Volts? ")\namps = input("Amps? ")\nohms = volts / amps\nprint(f"Resistance: {ohms} ohms")\n',
          solution: 'volts = float(input("Volts? "))\namps = float(input("Amps? "))\nohms = volts / amps\nprint(f"Resistance: {ohms} ohms")\n',
          hint: 'Wrap each input in `float( … )`, like `volts = float(input("Volts? "))`. Count the closing brackets.',
          tests: [
            { inputs: ['9', '3'], has: 'Resistance: 3.0 ohms', say: 'It should divide the two numbers.' },
            { inputs: ['5', '0.5'], has: 'Resistance: 10.0 ohms', say: 'It should accept decimals, so use float and not int.' },
          ],
          well: 'You’ve just written an Ohm’s law calculator.',
        },
      },
    ],
    quiz: [
      { text: 'What does print("2 + 2") show?', opts: ['4', '2 + 2', 'An error'], right: 1, why: 'Inside quotes it’s text, so Python prints it as it is.' },
      { text: 'What type of value does input() give you?', opts: ['A number', 'Text, always', 'Whatever the user meant'], right: 1, why: 'It’s always a string. Use int() or float() to turn it into a number.' },
      { text: 'What’s missing? print("Temp: {t}") shows Temp: {t}', opts: ['An f before the quotes', 'A semicolon', 'Brackets around t'], right: 0, why: 'Without the f, curly brackets are ordinary text.' },
      { text: 'What is 7 // 2?', opts: ['3.5', '3', '1'], right: 1, why: '// divides and rounds down to a whole number. 7 / 2 is 3.5 and 7 % 2 is 1.' },
    ],
    real: ['Python is free from python.org and comes installed on a Raspberry Pi. The Thonny editor is a friendly place to start. Save your code in a file that ends in `.py` and press Run.'],
  },
  {
    id: 'python-decisions', lang: 'python',
    lead: 'With if, a program can check something and choose what to do next. This is where code starts to seem clever.',
    parts: [
      {
        title: 'If, and the space in front',
        text: [
          'An `if` line ends with a **colon**. The lines that belong to it are pushed in by 4 spaces, which is called an **indent**. Python uses the indent to know where the block ends.',
          { code: 'if temp > 30:\n    print("It’s hot")\n    print("Fan on")\nprint("Done")' },
          'The first two prints only run when it’s hot. `Done` isn’t indented, so it always runs.',
          '- `>` and `<` are more than and less than\n- `>=` and `<=` are at least and at most\n- `==` is equal to, and `!=` is not equal to',
        ],
        exercise: {
          task: ['When `moisture` is below `30`, print `Water me`.', 'Always print `Checked`, whatever the value.'],
          starter: 'moisture = 18\n',
          solution: 'moisture = 18\nif moisture < 30:\n    print("Water me")\nprint("Checked")\n',
          hint: 'Check the colon at the end of the `if` line. `print("Checked")` should have no spaces in front of it.',
          tests: [
            { vars: { moisture: '18' }, out: 'Water me\nChecked', say: 'The plant is dry.' },
            { vars: { moisture: '70' }, out: 'Checked', say: 'The plant is fine, so only Checked should print.' },
            { vars: { moisture: '30' }, out: 'Checked', say: 'Exactly 30 isn’t below 30.' },
          ],
          well: 'Moving one line in or out by 4 spaces changes what the program does.',
        },
      },
      {
        title: 'Else and elif',
        text: [
          '`else:` covers every other case. `elif` is short for “else if” and asks another question. Python tries them in order and runs only the first that’s true.',
          { code: 'if level > 80:\n    print("High")\nelif level > 40:\n    print("Medium")\nelse:\n    print("Low")' },
        ],
        exercise: {
          task: ['Ask for a battery voltage as a decimal.', 'Print `Full` at `4.1` or more, `OK` at `3.6` or more, and `Charge now` for anything lower.'],
          starter: 'volts = float(input("Battery voltage? "))\n\nif volts >= 3.6:\n    print("OK")\nelif volts >= 4.1:\n    print("Full")\n',
          solution: 'volts = float(input("Battery voltage? "))\n\nif volts >= 4.1:\n    print("Full")\nelif volts >= 3.6:\n    print("OK")\nelse:\n    print("Charge now")\n',
          hint: 'The order is wrong: 4.2 is also at least 3.6, so it prints OK and stops. Ask about the biggest number first.',
          tests: [
            { inputs: ['4.2'], has: 'Full', say: 'It should say Full.' },
            { inputs: ['3.8'], has: 'OK', say: 'It should say OK.' },
            { inputs: ['3.6'], has: 'OK', say: 'Exactly 3.6 is OK.' },
            { inputs: ['3.1'], has: 'Charge now', say: 'It should say Charge now.' },
          ],
          well: 'When questions overlap, put the strictest one first.',
        },
      },
      {
        title: 'And, or, not',
        text: [
          'Python uses plain words to join questions: `and`, `or` and `not`. You can also check whether text matches with `==`, or whether something appears in a list with `in`.',
          { code: 'if armed and (door_open or window_open):\n    print("ALARM")\n\nif colour in ["red", "amber"]:\n    print("Stop")' },
        ],
        exercise: {
          task: ['A greenhouse opens its `vent` when it’s hotter than `25` **and** it is **not** raining.', 'Print `Open` or `Closed`.'],
          starter: 'temp = 28\nraining = False\n',
          solution: 'temp = 28\nraining = False\nif temp > 25 and not raining:\n    print("Open")\nelse:\n    print("Closed")\n',
          hint: '`raining` is already True or False, so you can write `not raining` without comparing it to anything.',
          tests: [
            { vars: { temp: '28', raining: 'False' }, out: 'Open', say: 'It’s hot and dry.' },
            { vars: { temp: '28', raining: 'True' }, out: 'Closed', say: 'It’s hot, but it’s raining.' },
            { vars: { temp: '12', raining: 'False' }, out: 'Closed', say: 'It’s dry, but too cold.' },
            { vars: { temp: '25', raining: 'False' }, out: 'Closed', say: 'Exactly 25 isn’t hotter than 25.' },
          ],
          well: 'Read your line out loud. In Python it’s very nearly a sentence.',
        },
      },
    ],
    quiz: [
      { text: 'How does Python know which lines belong to an if?', opts: ['Curly brackets', 'They’re indented', 'They end with a semicolon'], right: 1, why: 'Lines indented under the colon belong to the if. Use 4 spaces.' },
      { text: 'Which one compares two values?', opts: ['x = 5', 'x == 5'], right: 1, why: 'One = stores a value, two == compare.' },
      { text: 'What goes at the end of an if line?', opts: ['A colon :', 'A semicolon ;', 'A full stop'], right: 0, why: 'The colon says a block is about to start.' },
      { text: 'x is 50. The code is: if x > 10 print A, elif x > 40 print B. What prints?', opts: ['A', 'B', 'A then B'], right: 0, why: 'Only the first true branch runs.' },
    ],
    real: ['Most editors add the indent for you after a colon. If you see `IndentationError`, look for a line with too many or too few spaces, or a mix of tabs and spaces.'],
  },
  {
    id: 'python-loops', lang: 'python',
    lead: 'Loops do the repetitive work for you, whether that’s five times or until something happens.',
    parts: [
      {
        title: 'Repeat a set number of times',
        text: [
          '`for` with `range()` repeats a block. The indented lines run once for each number:',
          { code: 'for i in range(5):\n    print(i)' },
          'This prints 0, 1, 2, 3, 4: five numbers starting from 0, and stopping before 5. You can choose the start and the step too. `range(1, 6)` gives 1 to 5, and `range(10, 0, -2)` gives 10, 8, 6, 4, 2.',
        ],
        exercise: {
          task: ['Print the squares of the numbers `1` to `6`, like this: `3 squared is 9`'],
          starter: 'for n in range(3):\n    print(n)\n',
          solution: 'for n in range(1, 7):\n    print(f"{n} squared is {n * n}")\n',
          hint: '`range(1, 7)` stops before 7. You can do a sum inside an f-string: `{n * n}`.',
          tests: [
            { out: '1 squared is 1\n2 squared is 4\n3 squared is 9\n4 squared is 16\n5 squared is 25\n6 squared is 36', say: 'It should print six lines.' },
            { code: /\bfor\b/, say: 'Use a for loop.' },
          ],
          well: 'The stop number is never included. Once that sticks, range() is easy.',
        },
      },
      {
        title: 'Repeat until something changes',
        text: [
          '`while` keeps going as long as its question is true. Use it when you don’t know in advance how many times you’ll need.',
          { code: 'charge = 20\nwhile charge < 100:\n    charge = charge + 25\n    print(charge)' },
          'Something inside the loop must change the answer, or it will never end.',
        ],
        exercise: {
          task: ['You’re saving for a `120` euro 3D printer kit at `25` euro a week.', 'Count the `weeks` until `saved` reaches `target`, then print `Done in 5 weeks`.'],
          starter: 'target = 120\nsaved = 0\nweeks = 0\n\n# your loop here\n\nprint(f"Done in {weeks} weeks")\n',
          solution: 'target = 120\nsaved = 0\nweeks = 0\n\nwhile saved < target:\n    saved = saved + 25\n    weeks = weeks + 1\n\nprint(f"Done in {weeks} weeks")\n',
          hint: 'Loop `while saved < target:` and change both `saved` and `weeks` inside.',
          tests: [
            { out: 'Done in 5 weeks', say: 'Four weeks gives only 100 euro.' },
            { vars: { target: '100' }, out: 'Done in 4 weeks', say: 'Exactly 100 is enough, so stop there.' },
            { vars: { target: '300' }, out: 'Done in 12 weeks', say: 'It should work for any target.' },
          ],
          well: 'You didn’t have to work out the number of weeks first. The loop found it.',
        },
      },
      {
        title: 'Loop for ever, and get out',
        text: [
          '`while True:` never stops by itself. Programs on a Raspberry Pi often use it to keep checking a sensor. To leave, use `break`:',
          { code: 'while True:\n    word = input("Say stop: ")\n    if word == "stop":\n        break\nprint("Stopped")' },
          '`continue` is its partner: it skips the rest of this pass and goes back to the top.',
        ],
        exercise: {
          task: ['Keep asking for a number and adding it to `total`.', 'When the user types `done`, stop and print `Total: ` followed by the total.'],
          starter: 'total = 0\n\nwhile True:\n    text = input("Number, or done: ")\n    total = total + int(text)\n    print(f"Total: {total}")\n',
          solution: 'total = 0\n\nwhile True:\n    text = input("Number, or done: ")\n    if text == "done":\n        break\n    total = total + int(text)\n\nprint(f"Total: {total}")\n',
          hint: 'Check for `done` before you call `int()`, because "done" can’t be turned into a number. Move the print out of the loop.',
          tests: [
            { inputs: ['5', '10', 'done'], has: 'Total: 15', say: 'It should add the numbers and then stop.' },
            { inputs: ['done'], has: 'Total: 0', say: 'Stopping straight away should give 0.' },
            { inputs: ['1', '2', '3', '4', 'done'], has: 'Total: 10', say: 'It should take as many numbers as the user likes.' },
          ],
          well: 'That’s a real, usable program: an adding machine that takes as many numbers as you like.',
        },
      },
    ],
    quiz: [
      { text: 'What does range(3) give?', opts: ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3'], right: 1, why: 'It starts at 0 and stops before 3.' },
      { text: 'You don’t know how many tries a user will need. Which loop fits?', opts: ['while', 'for with range()'], right: 0, why: 'while repeats until its question becomes false, however long that takes.' },
      { text: 'What does break do?', opts: ['Ends the program', 'Leaves the loop', 'Pauses the loop'], right: 1, why: 'The program carries on with the line after the loop.' },
      { text: 'How many lines does this print? for i in range(2, 5): print(i)', opts: ['3', '4', '5'], right: 0, why: '2, 3 and 4.' },
    ],
    real: ['If a script gets stuck in an endless loop in a terminal, press Ctrl+C to stop it. In Thonny, press the Stop button. On a Pi, put a short `sleep(0.1)` in loops that check a sensor, so they don’t keep the processor busy.'],
  },
  {
    id: 'python-functions', lang: 'python',
    lead: 'Functions let you name a piece of work and reuse it. They’re how small scripts grow into real programs.',
    parts: [
      {
        title: 'Define it, then call it',
        text: [
          'Use `def`, a name, brackets and a colon. The indented lines are the function’s body. Names in the brackets are its **parameters**, the values you hand it.',
          { code: 'def greet(name):\n    print(f"Hello, {name}")\n\ngreet("Ada")\ngreet("Sam")' },
          'Nothing runs when Python reads the `def`. It runs when you call it. A function has to be defined above the line that calls it.',
        ],
        exercise: {
          task: ['Write a function `alert` that takes `sensor` and `value`.', 'It should print a line like `WARNING: tank is at 95`.'],
          starter: '# write alert here\n\nalert("tank", 95)\nalert("boiler", 88)\n',
          solution: 'def alert(sensor, value):\n    print(f"WARNING: {sensor} is at {value}")\n\nalert("tank", 95)\nalert("boiler", 88)\n',
          hint: 'Separate the parameters with a comma: `def alert(sensor, value):`',
          tests: [
            { out: 'WARNING: tank is at 95\nWARNING: boiler is at 88', say: 'Each call should print one line.' },
            { call: 'alert("fridge", 12)', out: 'WARNING: fridge is at 12', say: 'We also tried alert("fridge", 12).' },
          ],
          well: 'If the wording of the warning changes, you now edit one line, not every warning.',
        },
      },
      {
        title: 'Return an answer',
        text: [
          '`return` hands a value back to whoever called the function. Then you can store it, print it or use it in another sum.',
          { code: 'def area(width, height):\n    return width * height\n\nfloor = area(4, 3)\nprint(floor + 2)' },
          '`print` shows a value to a person. `return` gives it to the program. A function that only prints gives back `None`, which means “nothing”.',
        ],
        exercise: {
          task: ['Write `led_resistor(supply, led_volts, milliamps)`, which returns the resistor an LED needs.', 'Take `led_volts` from `supply`, then divide by the current in amps, which is `milliamps / 1000`.', 'For 5, 2 and 10 the answer is `300.0`.'],
          starter: 'def led_resistor(supply, led_volts, milliamps):\n    return 0\n\nprint(led_resistor(5, 2, 10))\n',
          solution: 'def led_resistor(supply, led_volts, milliamps):\n    amps = milliamps / 1000\n    return (supply - led_volts) / amps\n\nprint(led_resistor(5, 2, 10))\n',
          hint: 'Put brackets round the subtraction so it happens before the division: `(supply - led_volts) / amps`.',
          tests: [
            { out: '300.0', say: '(5 − 2) ÷ 0.01 is 300.' },
            { call: 'print(round(led_resistor(9, 2, 20)))', out: '350', say: 'We also tried a 9 volt battery at 20 mA, which needs 350 ohms.' },
          ],
          well: 'Keep this one. You’ll need that sum for every LED you wire up.',
        },
      },
      {
        title: 'Inputs with a default',
        text: [
          'Give a parameter a value with `=` and callers can leave it out. They can also name the ones they want to set:',
          { code: 'def blink(times=3, wait=0.5):\n    print(f"{times} blinks, {wait}s apart")\n\nblink()\nblink(10)\nblink(wait=0.1)' },
          'You’ll see this in gpiozero, where `led.blink(on_time=0.2)` changes one setting and leaves the rest alone.',
        ],
        exercise: {
          task: ['Write `is_safe(temp, limit=60)`, which returns `True` when `temp` is at or below `limit` and `False` when it’s over.'],
          starter: 'def is_safe(temp):\n    return temp <= 60\n\nprint(is_safe(45))\nprint(is_safe(75))\nprint(is_safe(75, limit=90))\n',
          solution: 'def is_safe(temp, limit=60):\n    return temp <= limit\n\nprint(is_safe(45))\nprint(is_safe(75))\nprint(is_safe(75, limit=90))\n',
          hint: 'A comparison is already True or False, so `return temp <= limit` is all you need.',
          tests: [
            { out: 'True\nFalse\nTrue', say: 'The third call sets a higher limit.' },
            { call: 'print(is_safe(60))\nprint(is_safe(21, 20))', out: 'True\nFalse', say: 'We also tried 60 with the normal limit, then 21 with a limit of 20.' },
          ],
          well: 'Defaults keep the simple call simple and still leave room for special cases.',
        },
      },
      {
        title: 'Keep things inside',
        text: [
          'A variable you create inside a function is **local**: it exists only while the function runs. That’s a good thing, because functions can’t accidentally spoil each other’s values.',
          'If you want a function to update something, pass the old value in and return the new one:',
          { code: 'def add_bonus(score):\n    return score + 10\n\nscore = add_bonus(score)' },
        ],
        exercise: {
          task: ['Run this and read the error. The function tries to change a variable that lives outside it.', 'Fix it by passing `charge` in, returning the new value and storing it. Don’t use `global`.'],
          starter: 'charge = 100\n\ndef drive():\n    charge = charge - 20\n\ndrive()\ndrive()\nprint(charge)\n',
          solution: 'charge = 100\n\ndef drive(charge):\n    return charge - 20\n\ncharge = drive(charge)\ncharge = drive(charge)\nprint(charge)\n',
          hint: 'Change the first line to `def drive(charge):`, return the answer, and call it with `charge = drive(charge)`.',
          tests: [
            { code: /\bglobal\b/, not: true, say: 'Do it with an input and return, without global.' },
            { out: '60', say: 'Two drives of 20 leave 60.' },
            { vars: { charge: '50' }, out: '10', say: 'It should work from any starting charge.' },
          ],
          well: 'Values go in through the brackets and come out through return. Functions like that are easy to test.',
        },
      },
    ],
    quiz: [
      { text: 'What’s the difference between print and return?', opts: ['None', 'print shows a value, return hands it back to the code', 'return shows a value on two lines'], right: 1, why: 'You can only use a value in later code if it was returned.' },
      { text: 'def f(a, b=2): What does f(5) use for b?', opts: ['5', '2', 'It’s an error'], right: 1, why: 'b has a default of 2, used when you leave it out.' },
      { text: 'When does the code inside a def run?', opts: ['When Python reads it', 'When the function is called'], right: 1, why: 'def only stores the instructions for later.' },
      { text: 'A function has no return. What does it give back?', opts: ['0', 'None', 'The last value it printed'], right: 1, why: 'None is Python’s word for no value.' },
    ],
    real: ['Functions are also what you hand to gpiozero. `button.when_pressed = take_photo` tells it which function to call when someone presses the button. There are no brackets after the name, because you’re passing the function itself and not calling it.'],
  },
  {
    id: 'python-lists', lang: 'python',
    lead: 'Real programs handle lots of values. Lists keep them in order, and dictionaries give each one a label.',
    parts: [
      {
        title: 'Lists',
        text: [
          'A **list** goes in square brackets, with commas between the items. Each item has a position, called its index, counting from 0:',
          { code: 'temps = [19, 21, 24]\nprint(temps[0])     # 19, the first\nprint(temps[-1])    # 24, the last\ntemps.append(22)    # add one to the end\nprint(len(temps))   # 4 items' },
          'Python can do a lot with a list in one go: `sum(temps)`, `min(temps)`, `max(temps)` and `sorted(temps)`.',
        ],
        exercise: {
          task: ['Add `23` to the end of `readings`.', 'Print the number of readings, then the highest, then the average.'],
          starter: 'readings = [18, 25, 22]\n',
          solution: 'readings = [18, 25, 22]\nreadings.append(23)\nprint(len(readings))\nprint(max(readings))\nprint(sum(readings) / len(readings))\n',
          hint: 'The average is the total divided by how many there are: `sum(readings) / len(readings)`.',
          tests: [
            { out: '4\n25\n22.0', say: 'Print three lines: how many, the highest, the average.' },
            { vars: { readings: '[1, 2, 3, 1]' }, out: '5\n23\n6.0', say: 'It should work for a list of any length.' },
          ],
          well: 'No loop needed for these. But you’ll often want one, so that’s next.',
        },
      },
      {
        title: 'Loop over a list',
        text: [
          'A `for` loop can take items straight from a list, with no index at all. Build up a new list by starting empty and appending what you want to keep:',
          { code: 'hot = []\nfor t in temps:\n    if t > 22:\n        hot.append(t)' },
          'If you need the position as well, use `for i, t in enumerate(temps):`.',
        ],
        exercise: {
          task: ['Write `above(values, limit)`, which returns a new list with only the values greater than `limit`.'],
          starter: 'def above(values, limit):\n    kept = []\n\n    return kept\n\nprint(above([12, 48, 33, 7, 51], 30))\n',
          solution: 'def above(values, limit):\n    kept = []\n    for v in values:\n        if v > limit:\n            kept.append(v)\n    return kept\n\nprint(above([12, 48, 33, 7, 51], 30))\n',
          hint: 'Loop over `values`. When one is greater than `limit`, use `kept.append(v)`. Keep `return` outside the loop.',
          tests: [
            { out: '[48, 33, 51]', say: 'Three of the values are over 30.' },
            { call: 'print(above([5, 10, 15], 10))\nprint(above([1, 2], 9))', out: '[15]\n[]', say: 'We also tried a value equal to the limit, and a list with nothing over it.' },
          ],
          well: 'Python fans shorten this to `[v for v in values if v > limit]`, which does exactly the same.',
        },
      },
      {
        title: 'Dictionaries',
        text: [
          'A **dictionary** stores pairs: a **key** to look up and the **value** you get back. Use one when a name makes more sense than a position.',
          { code: 'sensor = {"name": "attic", "temp": 31}\nprint(sensor["temp"])      # 31\nsensor["temp"] = 29        # change it\nsensor["battery"] = 80     # add a new pair' },
          'Loop over the pairs with `.items()`, and check for a key with `in`:',
          { code: 'for key, value in sensor.items():\n    print(key, value)' },
        ],
        exercise: {
          task: ['`rooms` holds the temperature of each room.', 'Change the `office` to `22`, add a `garage` at `9`, then print every room like `hall: 17`.'],
          starter: 'rooms = {"kitchen": 21, "office": 26, "hall": 17}\n',
          solution: 'rooms = {"kitchen": 21, "office": 26, "hall": 17}\nrooms["office"] = 22\nrooms["garage"] = 9\nfor name, temp in rooms.items():\n    print(f"{name}: {temp}")\n',
          hint: 'Changing and adding look the same: `rooms["garage"] = 9`. Then loop with `for name, temp in rooms.items():`',
          tests: [
            { out: 'kitchen: 21\noffice: 22\nhall: 17\ngarage: 9', say: 'It should print four rooms.' },
            { code: /\bfor\b/, say: 'Use a loop to print the rooms.' },
          ],
          well: 'Weather services and smart home devices send their data in this same shape.',
        },
      },
      {
        title: 'Lists of dictionaries',
        text: [
          'Put the two together and you can describe almost anything: a list of sensors, each with its own details. Go through the list, and look up keys in each item.',
          { code: 'for s in sensors:\n    print(s["name"])' },
        ],
        exercise: {
          task: ['Print the name of every sensor whose `battery` is below `20`.', 'Then print how many need changing, like `2 to change`.'],
          starter: 'sensors = [\n    {"name": "door", "battery": 85},\n    {"name": "attic", "battery": 12},\n    {"name": "garden", "battery": 47},\n    {"name": "shed", "battery": 5},\n]\n',
          solution: 'sensors = [\n    {"name": "door", "battery": 85},\n    {"name": "attic", "battery": 12},\n    {"name": "garden", "battery": 47},\n    {"name": "shed", "battery": 5},\n]\n\ncount = 0\nfor s in sensors:\n    if s["battery"] < 20:\n        print(s["name"])\n        count += 1\nprint(f"{count} to change")\n',
          hint: 'Start `count = 0` before the loop. Inside the `if`, print `s["name"]` and add one to `count`.',
          tests: [
            { out: 'attic\nshed\n2 to change', say: 'The attic and shed batteries are low.' },
            { code: /\bfor\b/, say: 'Use a loop over sensors.' },
          ],
          well: 'That’s how a real monitoring system thinks.',
        },
      },
    ],
    quiz: [
      { text: 'x = [4, 8, 15]. What is x[-1]?', opts: ['4', '15', 'An error'], right: 1, why: 'Negative positions count from the end, so −1 is the last item.' },
      { text: 'How do you add an item to the end of a list?', opts: ['x.append(9)', 'x + 9', 'x[end] = 9'], right: 0, why: 'append adds one item and changes the list itself.' },
      { text: 'You want to look up a phone number by name. Which fits best?', opts: ['A list', 'A dictionary'], right: 1, why: 'A dictionary goes straight from a key, the name, to its value.' },
      { text: 'd = {"a": 1}. What does d["b"] do?', opts: ['Gives None', 'Gives 0', 'Stops with a KeyError'], right: 2, why: 'The key isn’t there. Check with "b" in d, or use d.get("b", 0) for a fallback.' },
    ],
    real: ['Data from web services usually arrives as JSON, which Python turns into lists and dictionaries for you with `import json`. Everything in this lesson then works on it. The simulator doesn’t include the `json` module.'],
  },
  {
    id: 'python-errors', lang: 'python',
    lead: 'Things go wrong: a sensor comes loose, or someone types “ten”. Good programs expect it and carry on.',
    parts: [
      {
        title: 'Read the error',
        text: [
          'When Python can’t carry on, it stops and names the problem. The type tells you a lot:',
          '- `NameError`: a name it doesn’t know, often a typo\n- `TypeError`: the wrong kind of value, like text in a sum\n- `ValueError`: the right kind but a bad value, like `int("ten")`\n- `IndexError` and `KeyError`: nothing at that position or key',
          'Real Python prints a few lines, called a traceback. Start with the **last** line, then look for the line number.',
        ],
        exercise: {
          task: ['Two lines here have errors. Run it, read the message, fix it, and repeat until it prints `Average: 20.0`.'],
          starter: 'temps = [18, 20, 22]\ntotal = sum(temp)\naverage = total / len(temps)\nprint("Average: " + average)\n',
          solution: 'temps = [18, 20, 22]\ntotal = sum(temps)\naverage = total / len(temps)\nprint(f"Average: {average}")\n',
          hint: 'The first is a typo in a name. The second tries to join text to a number, which an f-string does for you.',
          tests: [
            { out: 'Average: 20.0', say: 'It should print the average.' },
            { vars: { temps: '[1, 2]' }, out: 'Average: 1.5', say: 'It should still work the average out from the list.' },
          ],
          well: 'Both messages told you the line and the reason. Reading them beats guessing.',
        },
      },
      {
        title: 'Try, except',
        text: [
          'If you know a line might fail, put it in a `try:` block. When an error happens, Python jumps to `except` instead of stopping.',
          { code: 'try:\n    n = int(text)\nexcept ValueError:\n    print("That isn’t a number")' },
          { tip: 'Name the error you expect. A bare except: hides every mistake, including your own typos.' },
        ],
        exercise: {
          task: ['Keep asking `How many LEDs? ` until the user types a whole number.', 'For anything else, print `Please type a number` and ask again.', 'Then print `Lighting 5 LEDs`, using their number.'],
          starter: 'count = int(input("How many LEDs? "))\nprint(f"Lighting {count} LEDs")\n',
          solution: 'while True:\n    try:\n        count = int(input("How many LEDs? "))\n        break\n    except ValueError:\n        print("Please type a number")\n\nprint(f"Lighting {count} LEDs")\n',
          hint: 'Put the `try` inside `while True:`, with `break` on the line after `int(...)`. If `int` fails, Python skips the `break`.',
          tests: [
            { inputs: ['5'], has: 'Lighting 5 LEDs', say: 'A good answer should work first time.' },
            { inputs: ['ten', '7'], has: 'Please type a number', say: 'It should explain the problem.' },
            { inputs: ['ten', '', '7'], has: 'Lighting 7 LEDs', say: 'It should keep asking until it gets a number.' },
          ],
          well: 'You can reuse this loop whenever a person types something in.',
        },
      },
      {
        title: 'Test your functions',
        text: [
          'Don’t wait for a bug to find you. `assert` checks that something is true, and stops with an error if it isn’t:',
          { code: 'assert area(4, 3) == 12\nassert area(0, 5) == 0' },
          'If nothing happens, every check passed. Write a normal case, then the awkward ones: zero, nothing, too big.',
        ],
        exercise: {
          task: ['`to_percent` turns a reading from 0 to 1023 into 0 to 100. Run it and see which check fails.', 'Fix the function so all four pass. Readings outside the range should be held at 0 or 100.'],
          starter: 'def to_percent(reading):\n    return round(reading / 1023 * 100)\n\nassert to_percent(0) == 0\nassert to_percent(1023) == 100\nassert to_percent(-5) == 0, "Below zero should be 0"\nassert to_percent(2000) == 100, "Too big should be 100"\nprint("All passed")\n',
          solution: 'def to_percent(reading):\n    if reading < 0:\n        return 0\n    if reading > 1023:\n        return 100\n    return round(reading / 1023 * 100)\n\nassert to_percent(0) == 0\nassert to_percent(1023) == 100\nassert to_percent(-5) == 0, "Below zero should be 0"\nassert to_percent(2000) == 100, "Too big should be 100"\nprint("All passed")\n',
          hint: 'Before the sum, return 0 if `reading` is below 0, and return 100 if it’s over 1023.',
          tests: [
            { call: 'print(to_percent(-5))\nprint(to_percent(2000))\nprint(to_percent(512))\nprint(to_percent(1023))', out: '0\n100\n50\n100', say: 'We tried −5, 2000, 512 and 1023. Change the function, not the checks.' },
            { out: 'All passed', say: 'Keep all four checks in place.' },
            { code: /(assert[\s\S]*){4}/, say: 'Keep all four asserts.' },
          ],
          well: 'Every exercise in this course is marked the same way: we run your code and check the answers.',
        },
      },
    ],
    quiz: [
      { text: 'int("3.5") gives which error?', opts: ['TypeError', 'ValueError', 'NameError'], right: 1, why: 'It’s text, which int accepts, but the value isn’t a whole number. float("3.5") works.' },
      { text: 'Why write except ValueError: and not just except:?', opts: ['It runs faster', 'So other mistakes still show up', 'Python requires it'], right: 1, why: 'A bare except hides bugs you’d want to know about.' },
      { text: 'What does assert total == 10 do when total is 10?', opts: ['Nothing, it carries on', 'Prints True', 'Stops the program'], right: 0, why: 'No news is good news. It only stops when the check is false.' },
    ],
    real: ['On a Pi, wrap sensor reads in `try` and `except`. A loose wire might make one reading fail, and a program that’s been logging for a week shouldn’t stop because of it. Print or save the error so you know it happened.'],
  },
]
