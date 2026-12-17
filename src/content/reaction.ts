import type { Step } from './blink'

export const REACTION_ID = 'reaction-timer'

export const REACTION_SKETCH = `// Reaction timer: wait for the LED, then press as fast as you can
const int ledPin = 13;
const int buttonPin = 2;

volatile unsigned long pressedAt = 0;
volatile bool pressed = false;

// Runs the instant the button pin falls, whatever loop() is doing
void onPress() {
  if (!pressed) {
    pressedAt = millis();
    pressed = true;
  }
}

void setup() {
  pinMode(ledPin, OUTPUT);
  pinMode(buttonPin, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(buttonPin), onPress, FALLING);
  Serial.begin(9600);
  Serial.println("Get ready...");
}

void loop() {
  delay(random(2000, 5000));      // wait a random time
  pressed = false;                // ignore any early presses
  digitalWrite(ledPin, HIGH);
  unsigned long litAt = millis();

  // wait for the button, or give up after 3 seconds
  while (!pressed && millis() - litAt < 3000) {
  }
  digitalWrite(ledPin, LOW);

  if (pressed) {
    Serial.print("Reaction time: ");
    Serial.print(pressedAt - litAt);
    Serial.println(" ms");
  } else {
    Serial.println("Too slow! Try again.");
  }
}
`

export const REACTION_STEPS: Step[] = [
  {
    title: 'The game',
    body: 'The LED lights after a random wait. Press the button as fast as you can, and the Arduino prints your reaction time in milliseconds. Most people manage 200 to 300 ms.',
  },
  {
    title: 'Same circuit as before',
    body: 'This uses exactly the Button-controlled LED circuit: a button from pin 2 to GND and an LED on pin 13. Pin 2 matters: on an Uno only pins 2 and 3 can trigger interrupts.',
    buildBody: 'Reuse your Button-controlled LED build. Check the button goes to pin 2, not any other pin.',
    theoryLink: true,
  },
  {
    title: 'Your own function',
    body: 'void onPress() { … } is a function you wrote. attachInterrupt tells the Arduino to run it the instant pin 2 falls from HIGH to LOW (FALLING), even in the middle of delay(). It just notes the time and sets a flag: interrupt functions should be short.',
    tip: 'The variables shared with the interrupt are marked volatile. That tells the compiler they can change at any moment, so it always re-reads them.',
  },
  {
    title: 'Play',
    body: 'Press Run. When the LED in the picture lights, click “Hold to press the button” (or press the Space key with it selected). Your time appears in the serial monitor. Try pressing early: those presses are ignored.',
    buildBody: 'Upload the sketch and open the Serial Monitor at 9600 baud. Watch the LED and press as soon as it lights.',
  },
  {
    title: 'Make it your own',
    body: 'Keep a best score in a global variable and print it after each round. Or write a function void flash(int times) that blinks the LED to celebrate a time under 250 ms.',
  },
]
