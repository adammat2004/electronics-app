import { follows, near, numbersIn, type Recording } from '../../sim/marker'
import { PI_ALARM_SKETCH } from '../pialarm'
import { PI_DASH_SKETCH } from '../pidash'
import { PI_REACTION_SKETCH } from '../pireaction'
import { BLANK_SCRIPT, edit, type ProjectChallenges } from './types'

const LED = 17
const BUZZER = 27
const page = (r: Recording, n: number) => r.pages[n]?.body.trim() ?? ''
const number = (s: string) => /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : undefined
const times = (s: string, word: RegExp) => (s.match(new RegExp(word.source, 'gi')) ?? []).length

export const PI_CHALLENGES: Record<string, ProjectChallenges> = {
  'pi-blink': {
    first: [
      { name: 'Button not pressed', ms: 2500, pass: r => !r.isOn(LED, 700) && !r.isOn(LED, 2400) && !r.ended, say: 'The LED should stay off until the button is pressed. If the script ended by itself, finish it with pause().' },
      { name: 'Button held down', ms: 4000, press: [[1500, 3000]], pass: r => r.isOn(LED, 1700) && r.isOn(LED, 2900), say: 'The LED should come on while the button is held.' },
      { name: 'Button let go', ms: 4500, press: [[1500, 3000]], pass: r => r.isOn(LED, 2900) && !r.isOn(LED, 3300) && !r.isOn(LED, 4400), say: 'The LED should go off when the button is released.' },
    ],
    more: [
      {
        title: 'Challenge: press on, press off',
        body: 'An LED object has a method called toggle(). It switches the LED on if it’s off, and off if it’s on. Combine it with an event and you have a lamp switch.',
        instructions: ['The first press switches the LED on. The next press switches it off.', 'Letting go of the button must not change anything.'],
        hints: ['Use when_pressed, as in the last challenge.', 'button.when_pressed = led.toggle, with no brackets after toggle.', 'Finish with pause() so the script keeps listening.'],
        solution: `# Press for on, press again for off
from gpiozero import LED, Button
from signal import pause

led = LED(17)
button = Button(2)

button.when_pressed = led.toggle

pause()
`,
        tests: [
          { name: 'One press', ms: 4000, press: [[1000, 1200]], pass: r => !r.isOn(LED, 900) && r.isOn(LED, 1600) && r.isOn(LED, 3900), say: 'The LED should start off, and stay on after one press.' },
          { name: 'A second press', ms: 4000, press: [[1000, 1200], [2500, 2700]], pass: r => r.isOn(LED, 2400) && !r.isOn(LED, 2900) && !r.isOn(LED, 3900), say: 'The second press should switch the LED off.' },
          { name: 'One long press', ms: 4500, press: [[1000, 3000]], pass: r => r.spans(LED).length === 1 && r.isOn(LED, 2800) && r.isOn(LED, 4400), say: 'Holding the button should count as one press.' },
        ],
      },
      {
        title: 'Challenge: how long?',
        body: 'Your script can time things with time() from the time module. It gives the number of seconds since 1970, so the difference between two readings is how long something took.',
        instructions: ['When the button is released, print how long it was held, like Held for 1.5 s', 'Use one decimal.', 'It should work every time.'],
        hints: ['Wait for the press, save start = time(), wait for the release, then print.', 'button.wait_for_press() and button.wait_for_release() do the waiting.', 'In an f-string, {seconds:.1f} shows one decimal.'],
        solution: `# Time how long the button is held
from gpiozero import LED, Button
from time import time

led = LED(17)
button = Button(2)

while True:
    button.wait_for_press()
    start = time()
    led.on()
    button.wait_for_release()
    led.off()
    print(f"Held for {time() - start:.1f} s")
`,
        tests: [
          { name: 'Held for 1.5 seconds', ms: 4000, press: [[1000, 2500]], pass: r => near(numbersIn(r.serial).at(-1), 1.5, .11), say: 'The button was held for 1.5 seconds. Print that when it’s released.', show: 'serial' },
          { name: 'One decimal', ms: 4000, press: [[1000, 2500]], pass: r => /held for \d+\.\d s/i.test(r.serial), say: 'Print it as Held for 1.5 s, with one decimal.', show: 'serial' },
          { name: 'Two presses', ms: 6000, press: [[1000, 1500], [2500, 4500]], pass: r => { const n = numbersIn(r.serial); return n.length === 2 && near(n[0], .5, .11) && near(n[1], 2, .11) }, say: 'The two presses lasted 0.5 and 2.0 seconds. Print one line for each, and put the waiting in a loop.', show: 'serial' },
        ],
      },
      {
        title: 'Write it yourself: photo timer',
        body: 'A camera’s self-timer blinks a light before it takes the picture. Write the whole script for one.',
        instructions: ['The LED is on GPIO17 and the button is on GPIO2.', 'When the button is pressed, blink the LED five times: 0.3 seconds on, 0.3 seconds off.', 'Then print Click!', 'Go back to waiting for the next press.'],
        hints: ['You need LED and Button from gpiozero, and sleep from time.', 'Put everything after the setup in while True:, starting with button.wait_for_press().', 'for i in range(5): repeats the blink five times.'],
        starter: BLANK_SCRIPT,
        solution: `# Photo timer
from gpiozero import LED, Button
from time import sleep

led = LED(17)
button = Button(2)

while True:
    button.wait_for_press()
    for i in range(5):
        led.on()
        sleep(0.3)
        led.off()
        sleep(0.3)
    print("Click!")
`,
        tests: [
          { name: 'Nobody presses', ms: 3000, pass: r => !r.spans(LED).length && !/click/i.test(r.serial) && !r.ended, say: 'Nothing should happen until the button is pressed. The script should keep waiting.' },
          { name: 'Five blinks', ms: 7000, press: [[1000, 1200]], pass: r => r.spans(LED).length === 5 && follows(r.pattern(LED), [300, 300, 300, 300, 300, 300, 300, 300, 300], 40), say: 'After a press, blink five times with 0.3 seconds on and 0.3 seconds off.' },
          { name: 'Then the picture', ms: 7000, press: [[1000, 1200]], pass: r => { const last = r.spans(LED).at(-1); const click = r.prints.find(p => /click!/i.test(p.text)); return !!last && !!click && click.t >= last.to }, say: 'Print Click! after the fifth blink.', show: 'serial' },
          { name: 'A second photo', ms: 12_000, press: [[1000, 1200], [6000, 6200]], pass: r => r.spans(LED).length === 10 && times(r.serial, /click/) === 2, say: 'A second press should start it again. Put the whole thing in a while True loop.', show: 'serial' },
        ],
      },
    ],
  },

  'pi-reaction': {
    first: [
      { name: 'Three rounds: 200, 300, 400 ms', ms: 18_000, react: { pin: LED, after: [200, 300, 400] }, pass: r => near(shown(r, /average/), 300, 20), say: 'Those three times have an average of about 300 ms. Print it as Average: 300 ms', show: 'serial' },
      { name: 'Three quick rounds', ms: 18_000, react: { pin: LED, after: [150, 150, 150] }, pass: r => near(shown(r, /average/), 155, 20), say: 'The average should be worked out from the times in the list: sum(times) / len(times).', show: 'serial' },
    ],
    more: [
      {
        title: 'Challenge: rate the player',
        body: 'Numbers are fine, but praise is better. Say something after each round that depends on the time.',
        instructions: ['After each round, print Fast! if the time was under 250 ms.', 'Print Good if it was under 400 ms.', 'Otherwise print Keep practising.'],
        hints: ['Three choices need if, elif and else.', 'The time is in ms, inside play_round(). Add your code after the line that prints it.'],
        solution: edit(PI_REACTION_SKETCH, ['    print(f"  {ms} ms")\n', '    print(f"  {ms} ms")\n    if ms < 250:\n        print("Fast!")\n    elif ms < 400:\n        print("Good")\n    else:\n        print("Keep practising")\n']),
        tests: [
          { name: 'Rounds of 150, 320 and 600 ms', ms: 19_000, react: { pin: LED, after: [150, 320, 600] }, pass: r => words(r).join() === 'fast,good,keep practising', say: 'The three rounds should print Fast!, Good and Keep practising, in that order.', show: 'serial' },
          { name: 'Three slow rounds', ms: 20_000, react: { pin: LED, after: [700, 500, 800] }, pass: r => words(r).join() === 'keep practising,keep practising,keep practising', say: 'Every round over 400 ms should print Keep practising, and nothing else.', show: 'serial' },
        ],
      },
      {
        title: 'Challenge: catch the cheats',
        body: 'Hold the button down before the light comes on, and this game gives you 0 ms. Close that loophole.',
        instructions: ['After the random wait, check if the button is already down.', 'If it is, print Too soon! and don’t light the LED.', 'Wait for the button to be released, then count the round as 1000 ms.', 'Honest rounds stay the same.'],
        hints: ['Put the check straight after sleep(randint(2, 4)), and use button.is_pressed.', 'Inside the if: print, then button.wait_for_release(), then return 1000.', 'return leaves the function straight away, so the LED code below never runs.'],
        solution: edit(PI_REACTION_SKETCH, ['    led.on()\n', '    if button.is_pressed:\n        print("Too soon!")\n        button.wait_for_release()\n        return 1000\n    led.on()\n']),
        tests: [
          { name: 'An honest player', ms: 18_000, react: { pin: LED, after: [250, 250, 250] }, pass: r => !/soon/i.test(r.serial) && near(shown(r, /best/), 255, 20), say: 'With normal presses the game should work as before.', show: 'serial' },
          { name: 'Button held from the start', ms: 6000, press: [[500, 5500]], pass: r => /too soon/i.test(r.serial) && !r.spans(LED).length, say: 'The button was already down, so print Too soon! and leave the LED off.', show: 'serial' },
          { name: 'Then two honest rounds', ms: 26_000, press: [[500, 5500]], react: { pin: LED, after: [250, 300] }, pass: r => times(r.serial, /soon/) === 1 && near(shown(r, /best/), 255, 20), say: 'After the cheat lets go, the other rounds should carry on. The best time should come from an honest round, not the cheat.', show: 'serial' },
          { name: 'Three cheated rounds', ms: 26_000, press: [[500, 5500], [6000, 11_500], [12_000, 17_500]], pass: r => times(r.serial, /soon/) === 3 && shown(r, /best/) === 1000, say: 'Each cheated round should count as 1000 ms. Return that number from play_round().', show: 'serial' },
        ],
      },
      {
        title: 'Write it yourself: button masher',
        body: 'Forget reflexes. How many times can you press in five seconds? Write the whole game.',
        instructions: ['The LED is on GPIO17 and the button is on GPIO2.', 'Light the LED for 5 seconds. Count the presses while it’s on.', 'Then switch the LED off and print the total, like Presses: 23', 'Presses after the light goes out don’t count.'],
        hints: ['The easy way is an event: write a function that adds 1, and set button.when_pressed to it.', 'A function needs the line global count before it can change count.', 'Then the main part is only led.on(), sleep(5), led.off() and print().'],
        starter: BLANK_SCRIPT,
        solution: `# Button masher
from gpiozero import LED, Button
from time import sleep

led = LED(17)
button = Button(2)
count = 0

def pressed():
    global count
    count += 1

button.when_pressed = pressed

led.on()
sleep(5)
led.off()
print(f"Presses: {count}")
`,
        tests: [
          { name: 'The light', ms: 8000, pass: r => { const s = r.spans(LED); return s.length === 1 && s[0].from < 1000 && near(s[0].ms, 5000, 120) }, say: 'The LED should come on at the start and stay on for 5 seconds.' },
          { name: 'Seven presses', ms: 8000, press: mash(7), pass: r => shown(r, /presses/) === 7, say: 'Seven presses should print Presses: 7', show: 'serial' },
          { name: 'One long press', ms: 8000, press: [[500, 3500]], pass: r => shown(r, /presses/) === 1, say: 'Holding the button is only one press. Count the moment it goes down.', show: 'serial' },
          { name: 'Two presses too late', ms: 9000, press: [...mash(4), [6500, 6600], [7000, 7100]], pass: r => shown(r, /presses/) === 4, say: 'Only the 4 presses while the light was on should count.', show: 'serial' },
        ],
      },
    ],
  },

  'pi-alarm': {
    first: [
      { name: 'Door opens', ms: 5500, press: [[4500, 5500]], pass: r => /warning/i.test(r.said(4500)) && !r.spans(BUZZER).length, say: 'When the door opens, print a warning. Don’t sound the buzzer yet.', show: 'serial' },
      { name: 'The LED blinks during the warning', ms: 7500, press: [[4500, 7500]], pass: r => r.spans(LED).filter(s => s.from > 4500 && s.to < 7450).length >= 2, say: 'Blink the LED while the warning lasts, with status.toggle().' },
      { name: 'Door still open after 3 seconds', ms: 11_000, press: [[4500, 11_000]], pass: r => { const b = r.spans(BUZZER)[0]; return !!b && b.from > 7200 && b.from < 8500 }, say: 'About 3 seconds after the warning, the alarm should sound.' },
    ],
    more: [
      {
        title: 'Challenge: countdown to armed',
        body: 'It’s hard to tell how long you have to get out. Make the alarm count down before it arms itself.',
        instructions: ['While the alarm is arming, print 3, 2 and 1, about one second apart.', 'Print each number once. Then print Armed, as before.'],
        hints: ['The loop runs five times a second, so printing on every pass is too much.', 'One way is to do it before the main loop: for n in [3, 2, 1]: print(n), then sleep(1). Then start in the "armed" state.', 'Another way is to remember the last number you printed, and print only when it changes.'],
        solution: edit(PI_ALARM_SKETCH, ['since = time()\n\nwhile', 'since = time()\nshown = 0\n\nwhile'], ['        status.toggle()              # blink while you leave\n', '        status.toggle()              # blink while you leave\n        left = 3 - int(now - since)\n        if left != shown and left > 0:\n            print(left)\n            shown = left\n']),
        tests: [
          { name: 'Three, two, one, armed', ms: 5000, pass: r => /^\D*3\D+2\D+1\D*armed/i.test(r.serial), say: 'The terminal should show 3, 2, 1 and then Armed. Each number should appear once.', show: 'serial' },
          { name: 'One second apart', ms: 5000, pass: r => { const t = [3, 2, 1].map(n => r.prints.find(p => p.text.includes(String(n)))?.t ?? -1); return near(t[1] - t[0], 1000, 250) && near(t[2] - t[1], 1000, 250) }, say: 'Leave about one second between the numbers.' },
          { name: 'The alarm still works', ms: 9000, press: [[5000, 9000]], pass: r => { const b = r.spans(BUZZER)[0]; return !!b && b.from >= 5000 && b.from < 6500 }, say: 'After Armed, opening the door should still sound the buzzer.' },
        ],
      },
      {
        title: 'Challenge: keep a log',
        body: 'You come home and the alarm is quiet. Did it go off while you were out? A counter will tell you.',
        instructions: ['Count how many times the alarm has gone off.', 'Each time, print the total, like Break-ins: 1'],
        hints: ['Start with count = 0 above the loop.', 'Add 1 at the point where state changes to "alarm". That happens once for each break-in.', 'If you add 1 inside the alarm state, it goes up five times a second.'],
        solution: edit(PI_ALARM_SKETCH, ['since = time()\n\nwhile', 'since = time()\ncount = 0\n\nwhile'], ['            print("Door opened!")\n', '            print("Door opened!")\n            count += 1\n            print(f"Break-ins: {count}")\n']),
        tests: [
          { name: 'One break-in', ms: 9000, press: [[4500, 5500]], pass: r => all(r, /break-ins/).join() === '1', say: 'Print Break-ins: 1 once, when the alarm goes off.', show: 'serial' },
          { name: 'Two break-ins', ms: 16_000, press: [[4500, 5500], [11_000, 12_000]], pass: r => all(r, /break-ins/).join() === '1,2', say: 'The second time, print Break-ins: 2. Don’t set the count back to 0.', show: 'serial' },
        ],
      },
      {
        title: 'Write it yourself: doorbell',
        body: 'The same parts make a doorbell. This one also has a light, for people who can’t hear the bell. Write the whole script.',
        instructions: ['The LED is on GPIO17, the buzzer on GPIO27 and the button on GPIO2.', 'On each press, print Ding dong! and beep twice: 0.2 seconds on, 0.2 seconds off.', 'Keep the LED on for 3 seconds from the press.', 'Then wait for the next visitor.'],
        hints: ['Import LED, Button and Buzzer from gpiozero, and sleep from time.', 'You can write the beeps with on(), sleep() and off(), or use buzzer.beep(0.2, 0.2, n=2), which runs in the background.', 'If your beeps take 0.8 seconds, sleep for another 2.2 before you switch the LED off.'],
        starter: BLANK_SCRIPT,
        solution: `# Doorbell with a light
from gpiozero import LED, Button, Buzzer
from time import sleep

light = LED(17)
buzzer = Buzzer(27)
button = Button(2)

while True:
    button.wait_for_press()
    print("Ding dong!")
    light.on()
    buzzer.beep(0.2, 0.2, n=2)  # carries on in the background
    sleep(3)
    light.off()
    button.wait_for_release()
`,
        tests: [
          { name: 'Nobody at the door', ms: 3000, pass: r => !r.spans(LED).length && !r.spans(BUZZER).length && !r.ended, say: 'Nothing should happen until the button is pressed.' },
          { name: 'Two beeps', ms: 6000, press: [[1000, 1300]], pass: r => { const s = r.spans(BUZZER); return s.length === 2 && follows(r.pattern(BUZZER), [200, 200, 200], 40) && s[0].from < 1400 }, say: 'The buzzer should beep twice straight away: 0.2 seconds on, 0.2 off, 0.2 on.' },
          { name: 'Three seconds of light', ms: 6000, press: [[1000, 1300]], pass: r => { const s = r.spans(LED); return s.length === 1 && near(s[0].ms, 3000, 250) }, say: 'The LED should be on for 3 seconds in total, counting the time the beeps take.' },
          { name: 'Two visitors', ms: 11_000, press: [[1000, 1300], [6000, 6300]], pass: r => times(r.serial, /ding dong/) === 2 && r.spans(BUZZER).length === 4, say: 'Print Ding dong! and beep for each visitor. Put it all in a while True loop.', show: 'serial' },
        ],
      },
    ],
  },

  'pi-dashboard': {
    first: [
      { name: '/hot at 30 °C', ms: 1500, look: { temp: 30 }, visit: [{ at: 800, path: '/hot' }], pass: r => page(r, 0) === 'Yes', say: 'At 30 °C the page at /hot should say Yes and nothing else.', show: 'pages' },
      { name: '/hot at 20 °C', ms: 1500, look: { temp: 20 }, visit: [{ at: 800, path: '/hot' }], pass: r => page(r, 0) === 'No', say: 'At 20 °C the page at /hot should say No.', show: 'pages' },
      { name: 'The home page', ms: 1500, visit: [{ at: 800, path: '/' }], pass: r => r.pages[0].status === 200 && /°C/.test(page(r, 0)), say: 'The home page should still work.', show: 'pages' },
    ],
    more: [
      {
        title: 'Challenge: a page in Fahrenheit',
        body: 'You have a friend in America who wants to read your sensor. Give them their own address.',
        instructions: ['Add a page at /fahrenheit.', 'Return only the temperature in Fahrenheit, with one decimal, like 68.0'],
        hints: ['Fahrenheit is Celsius * 9 / 5 + 32.', 'A Flask function has to return text. An f-string does that: f"{value:.1f}"', 'Put the new function above app.run().'],
        solution: edit(PI_DASH_SKETCH, ['app.run(', '@app.route("/fahrenheit")\ndef fahrenheit():\n    return f"{bme.temperature * 9 / 5 + 32:.1f}"\n\n\napp.run(']),
        tests: [
          { name: 'Room at 20 °C', ms: 1500, look: { temp: 20 }, visit: [{ at: 800, path: '/fahrenheit' }], pass: r => near(number(page(r, 0)), 68, .11), say: '20 °C is 68.0 °F. The page should hold only that number.', show: 'pages' },
          { name: 'Room at −5 °C', ms: 1500, look: { temp: -5 }, visit: [{ at: 800, path: '/fahrenheit' }], pass: r => near(number(page(r, 0)), 23, .11), say: '−5 °C is 23.0 °F. Check the sum.', show: 'pages' },
          { name: 'One decimal', ms: 1500, look: { temp: 21 }, visit: [{ at: 800, path: '/fahrenheit' }], pass: r => /^\d+\.\d$/.test(page(r, 0)), say: 'Show one decimal, like 69.8. Use :.1f in an f-string.', show: 'pages' },
        ],
      },
      {
        title: 'Challenge: warmest so far',
        body: 'A web server can remember things between visits, because the script never stops running. Keep the highest temperature it has seen.',
        instructions: ['Add a page at /max.', 'Each time it’s opened, read the temperature and update the highest one so far.', 'Return the highest, with one decimal.'],
        hints: ['Start with highest = -100 near the top, outside any function.', 'The function needs global highest before it can change it.', 'highest = max(highest, bme.temperature) picks the bigger of the two.'],
        solution: edit(PI_DASH_SKETCH, ['app = Flask(__name__)\n', 'app = Flask(__name__)\nhighest = -100\n'], ['app.run(', '@app.route("/max")\ndef warmest():\n    global highest\n    highest = max(highest, bme.temperature)\n    return f"{highest:.1f}"\n\n\napp.run(']),
        tests: [
          { name: 'First visit, at 20 °C', ms: 1500, look: { temp: 20 }, visit: [{ at: 800, path: '/max' }], pass: r => near(number(page(r, 0)), 20, .11), say: 'The first visit should show the temperature now, 20.0', show: 'pages' },
          { name: '20, then 28, then 23 °C', ms: 5000, look: { temp: 20 }, change: [{ at: 1500, temp: 28 }, { at: 3000, temp: 23 }], visit: [{ at: 800, path: '/max' }, { at: 2000, path: '/max' }, { at: 4000, path: '/max' }], pass: r => [20, 28, 28].every((t, i) => near(number(page(r, i)), t, .11)), say: 'The three visits should show 20.0, 28.0 and 28.0. The highest value never goes down.', show: 'pages' },
          { name: 'A freezing room', ms: 1500, look: { temp: -8 }, visit: [{ at: 800, path: '/max' }], pass: r => near(number(page(r, 0)), -8, .11), say: 'At −8 °C the page should show -8.0. If it shows 0.0, start with a much lower number.', show: 'pages' },
        ],
      },
      {
        title: 'Write it yourself: damp checker',
        body: 'Write a small web server from scratch. The lines that set up the sensor are there, because you’d copy them from its manual anyway.',
        instructions: ['Create a Flask app and run it on host 0.0.0.0, port 5000.', 'The page at / returns the humidity as a whole number, like Humidity: 45%', 'The page at /advice returns Open a window when humidity is above 60. Otherwise it returns All good'],
        hints: ['You need from flask import Flask and app = Flask(__name__).', 'Each page is a function with @app.route("/address") on the line above it.', 'f"{bme.relative_humidity:.0f}" shows no decimals.', 'app.run(host="0.0.0.0", port=5000) must be the last line.'],
        starter: `# Damp checker: write the rest yourself
import board
from adafruit_bme280 import basic as adafruit_bme280

i2c = board.I2C()
bme = adafruit_bme280.Adafruit_BME280_I2C(i2c, address=0x76)

`,
        solution: `# Damp checker
import board
from adafruit_bme280 import basic as adafruit_bme280
from flask import Flask

i2c = board.I2C()
bme = adafruit_bme280.Adafruit_BME280_I2C(i2c, address=0x76)

app = Flask(__name__)


@app.route("/")
def home():
    return f"Humidity: {bme.relative_humidity:.0f}%"


@app.route("/advice")
def advice():
    if bme.relative_humidity > 60:
        return "Open a window"
    return "All good"


app.run(host="0.0.0.0", port=5000)
`,
        tests: [
          { name: 'The page at /', ms: 1500, look: { humidity: 45 }, visit: [{ at: 800, path: '/' }], pass: r => /humidity: *45 *%/i.test(page(r, 0)), say: 'With humidity at 45, the page at / should say Humidity: 45%', show: 'pages' },
          { name: '/advice at 45%', ms: 1500, look: { humidity: 45 }, visit: [{ at: 800, path: '/advice' }], pass: r => /all good/i.test(page(r, 0)) && !/window/i.test(page(r, 0)), say: 'At 45% the page at /advice should say All good', show: 'pages' },
          { name: 'It gets damp', ms: 3500, look: { humidity: 45 }, change: [{ at: 1500, humidity: 75 }], visit: [{ at: 2000, path: '/' }, { at: 2500, path: '/advice' }], pass: r => /75 *%/.test(page(r, 0)) && /open a window/i.test(page(r, 1)), say: 'At 75% the pages should show 75% and Open a window. Read the sensor inside each function.', show: 'pages' },
        ],
      },
    ],
  },
}

/** The number printed after a word, the last time it appears. */
function shown(r: Recording, word: RegExp) {
  return all(r, word).at(-1)
}
function all(r: Recording, word: RegExp) {
  return [...r.serial.matchAll(new RegExp(word.source + '\\D*(\\d+(?:\\.\\d+)?)', 'gi'))].map(m => Number(m[1]))
}
const words = (r: Recording) => (r.serial.match(/fast|good|keep practising/gi) ?? []).map(w => w.toLowerCase())
function mash(n: number): [number, number][] {
  return Array.from({ length: n }, (_, i) => [700 + i * 500, 850 + i * 500])
}
