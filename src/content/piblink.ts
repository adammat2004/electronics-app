import type { Step } from './blink'

export const PI_BLINK_ID = 'pi-blink'

export const PI_BLINK_SKETCH = `# Blink an LED, and keep it lit while the button is held
from gpiozero import LED, Button
from time import sleep

led = LED(17)       # GPIO17 is header pin 11
button = Button(2)  # GPIO2 is header pin 3

while True:
    if button.is_pressed:
        led.on()
        sleep(0.1)
    else:
        led.on()
        sleep(0.5)
        led.off()
        sleep(0.5)
`

export const PI_BLINK_STEPS: Step[] = [
  {
    title: 'Same circuit, new brain',
    body: 'This is the Blink and Button circuit again, wired to a Raspberry Pi instead of an Arduino. The LED goes on GPIO17 through a 330 Ω resistor; the button joins GPIO2 to ground.',
    tip: 'The Pi’s pins give 3.3 V, not 5 V, so a 330 Ω resistor is plenty for an LED.',
    theoryLink: true,
  },
  {
    title: 'Wire it up',
    body: 'A red wire runs from header pin 11 (GPIO17) to the resistor. The LED’s short leg goes to the ground rail. The button sits across the middle gap, with a blue wire from header pin 3 (GPIO2) and its other side to ground. A black wire joins header pin 6 (GND) to the rail.',
    buildBody: 'Shut the Pi down and unplug it first. Use female-to-male jumper wires: pin 11 (GPIO17) to the resistor, pin 3 (GPIO2) to the button, pin 6 (GND) to the − rail. Count pins from pin 1, the one nearest the corner with the square pad.',
    buildTip: 'Never connect a 5 V pin to a GPIO pin. Pi pins are 3.3 V and can be damaged.',
  },
  {
    title: 'Read the code',
    body: 'Python uses indentation instead of { } braces: everything indented under while True: repeats forever. gpiozero gives you ready-made LED and Button objects. Button assumes a pull-up, so is_pressed is True when the button joins the pin to ground.',
    tip: 'Compare with Arduino: led.on() is digitalWrite(HIGH), sleep(0.5) is delay(500). Python’s sleep counts in seconds.',
  },
  {
    title: 'Run it',
    body: 'Press Run. The LED blinks every half second. Hold the button and it stays on.',
    buildBody: 'Save the code on your Pi as blink.py, open a terminal and run: python3 blink.py. Press Ctrl+C to stop it.',
    buildTip: 'If it says “No module named gpiozero”, run: sudo apt install python3-gpiozero',
  },
  {
    title: 'Make it event-driven',
    body: 'Replace the loop with this: button.when_pressed = led.on, then button.when_released = led.off, then pause() (add from signal import pause at the top). Now gpiozero watches the button for you.',
    tip: 'Notice there are no () after led.on there: you’re handing over the function, not calling it.',
  },
]
