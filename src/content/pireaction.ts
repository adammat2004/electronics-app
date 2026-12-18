import type { Step } from './blink'

export const PI_REACTION_ID = 'pi-reaction'

export const PI_REACTION_SKETCH = `# Reaction game: press the button as soon as the LED lights
from gpiozero import LED, Button
from time import sleep, time
from random import randint

led = LED(17)
button = Button(2)
times = []          # an empty list for your results

def play_round(number):
    print(f"Round {number}: wait for it...")
    sleep(randint(2, 4))          # a random wait, so you can't guess
    led.on()
    start = time()
    button.wait_for_press()
    led.off()
    ms = round((time() - start) * 1000)
    print(f"  {ms} ms")
    button.wait_for_release()
    return ms

for n in range(1, 4):
    times.append(play_round(n))

print(f"Best: {min(times)} ms")
`

export const PI_REACTION_STEPS: Step[] = [
  {
    title: 'Same circuit, new game',
    body: 'This uses the Python button & LED circuit: LED on GPIO17, button on GPIO2. All the new ideas are in the code: functions, lists, random numbers and timing.',
    buildBody: 'Reuse your Python button & LED circuit. Nothing to rewire.',
  },
  {
    title: 'Timing with time()',
    body: 'time() gives the number of seconds since 1970 as a decimal, like 1766102400.53. On its own it’s not useful, but take two readings and subtract them and you get how long something took. Multiply by 1000 for milliseconds.',
  },
  {
    title: 'Functions and lists',
    body: 'def play_round(number): packs one round into a function you can call again and again, and return ms hands the result back. times starts as an empty list, [], and times.append(...) adds each result to the end. min(times) finds the smallest.',
  },
  {
    title: 'Play three rounds',
    body: 'Press Run. Wait for the LED, then press the button as fast as you can. After three rounds the program prints your best time. Most people manage 200 to 300 ms.',
    buildBody: 'Run python3 reaction.py in a terminal and play.',
  },
  {
    title: 'Challenge: your average',
    body: 'Add one more line at the end that prints your average: the total of the list divided by how many there are. sum(times) adds them up, and len(times) counts them. Print it as Average: … ms.',
    tip: 'round() tidies the answer: round(701 / 3) gives 234 instead of 233.666….',
  },
]
