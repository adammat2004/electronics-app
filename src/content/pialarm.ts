import type { Step } from './blink'

export const PI_ALARM_ID = 'pi-alarm'

export const PI_ALARM_SKETCH = `# Door alarm: a state machine in Python
from gpiozero import LED, Button, Buzzer
from time import sleep, time

status = LED(17)
buzzer = Buzzer(27)
door = Button(2)    # a door switch: pressed means the door is open

state = "arming"
since = time()

while True:
    now = time()
    if state == "arming":
        status.toggle()              # blink while you leave
        if now - since > 3:
            state = "armed"
            status.on()
            print("Armed")
    elif state == "armed":
        if door.is_pressed:
            state = "alarm"
            since = now
            print("Door opened!")
    elif state == "alarm":
        buzzer.toggle()              # beep, beep, beep
        if not door.is_pressed and now - since > 3:
            buzzer.off()
            state = "armed"
            print("Door closed, re-armed")
    sleep(0.2)
`

export const PI_ALARM_STEPS: Step[] = [
  {
    title: 'An alarm in three parts',
    body: 'A door switch (here a push button: pressed means open), a status LED and a buzzer. An active buzzer has its own oscillator inside, so like an LED it just needs on and off. gpiozero’s Buzzer works exactly like LED.',
    buildBody: 'You need an active buzzer (it beeps by itself when given power), an LED with a 330 Ω resistor and a push button. A magnetic reed switch on a real door works the same way as the button.',
  },
  {
    title: 'Wire it up',
    body: 'The LED is on GPIO17 (header pin 11) and the button on GPIO2 (pin 3), as in Python button & LED. The buzzer’s + leg goes to GPIO27 (pin 13) and its other leg to GND.',
    buildBody: 'Keep your Python button & LED circuit. Add the buzzer with its + leg (often the longer one) wired to header pin 13 and the other leg to the ground rail.',
    tip: 'A Pi pin can give about 16 mA. Small active buzzers draw 10–30 mA, so a louder one needs a transistor.',
  },
  {
    title: 'States, not steps',
    body: 'The variable state is "arming", "armed" or "alarm". Each pass of the loop only runs the code for the current state, and moves to the next state when its condition is met. Because the loop never waits more than 0.2 s, it notices the door straight away.',
  },
  {
    title: 'Test the alarm',
    body: 'Press Run. The LED blinks for 3 seconds while you “leave”, then stays on: armed. Hold the button to open the door: the buzzer beeps. Let go, and 3 seconds later it re-arms.',
    buildBody: 'Run python3 alarm.py, wait for “Armed”, then press and release the button.',
  },
  {
    title: 'Challenge: time to disarm',
    body: 'Real alarms give you a few seconds to type your code before they sound. Add a "warning" state: when the door opens, go to "warning" and print("Warning: disarm now!"), blink the LED, and only switch to "alarm" after 3 seconds.',
  },
]
