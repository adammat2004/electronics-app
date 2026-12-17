import type { Step } from './blink'

export const DIMMER_ID = 'dimmer'

export const DIMMER_SKETCH = `// Turn the knob to dim the LED
const int potPin = A0;   // potentiometer's middle leg
const int ledPin = 9;    // a ~ pin, so it can do PWM

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(potPin);                 // 0 to 1023
  int brightness = map(reading, 0, 1023, 0, 255);   // 0 to 255
  analogWrite(ledPin, brightness);
  Serial.println(reading);
  delay(100);
}
`

export const DIMMER_STEPS: Step[] = [
  {
    title: 'Meet the potentiometer',
    body: 'A potentiometer (pot) is a resistor with a third leg, the wiper, that slides along it as you turn the knob. With 5V on one end and GND on the other, the wiper gives any voltage in between. It’s a voltage divider you can turn.',
    theoryLink: true,
  },
  {
    title: 'Wire it up',
    body: 'The LED circuit from the Fader stays on pin 9. The pot’s outer legs go to the 5V and GND rails along the bottom, and its middle leg goes to A0.',
    buildBody: 'Keep your LED on pin 9. Push the pot into the breadboard, wire one outer leg to 5V, the other to GND, and the middle leg to A0. If it turns the “wrong way”, swap the outer two wires.',
    tip: 'Analog pins A0 to A5 are on the bottom edge of the Uno, next to the power pins.',
  },
  {
    title: 'Read the sketch',
    body: 'analogRead(A0) measures the voltage on A0 and gives back 0 (0 V) to 1023 (5 V). analogWrite only takes 0 to 255, so map() stretches one range onto the other. Serial.println sends the reading to the Serial monitor so you can see it.',
    tip: 'map(value, fromLow, fromHigh, toLow, toHigh) works for any two ranges.',
  },
  {
    title: 'Run it',
    body: 'Press Run, then drag the knob slider under the circuit. The LED follows the knob, and the Serial monitor shows the reading going from 0 to 1023.',
    buildBody: 'Upload the sketch and open Tools › Serial Monitor (9600 baud). Turn the knob: the LED dims and brightens, and the numbers change.',
    buildTip: 'Numbers jump around at random? The middle leg isn’t reaching A0. Check that wire.',
  },
  {
    title: 'Make it your own',
    body: 'Swap the last two numbers in map() to 255, 0 so the LED dims as you turn up. Or use if (reading > 512) to switch the LED fully on past halfway.',
  },
]
