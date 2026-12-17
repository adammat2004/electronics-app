import type { Step } from './blink'

export const NIGHT_ID = 'night-light'

export const NIGHT_SKETCH = `// Night light: switch the LED on when it gets dark
const int sensorPin = A0;
const int ledPin = 9;
const int threshold = 400;   // readings below this count as dark

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(sensorPin);   // bright = high, dark = low
  Serial.print("Light: ");
  Serial.println(light);

  if (light < threshold) {
    digitalWrite(ledPin, HIGH);
  } else {
    digitalWrite(ledPin, LOW);
  }
  delay(200);
}
`

export const NIGHT_STEPS: Step[] = [
  {
    title: 'How a light sensor works',
    body: 'A photoresistor (LDR) is a resistor that changes with light: hundreds of kΩ in the dark, around 1 kΩ in bright light. The Arduino can’t measure resistance directly, so we put it in a voltage divider with a 10 kΩ resistor and measure the voltage in the middle.',
    theoryLink: true,
  },
  {
    title: 'Wire the divider',
    body: 'The light sensor runs from the 5V rail to a column that also holds one leg of a 10 kΩ resistor. The resistor’s other leg goes to GND. A wire joins the middle column to A0.',
    buildBody: 'Put the light sensor between the 5V rail and an empty column. Put a 10 kΩ resistor (brown, black, orange) from that column to GND. Wire the same column to A0.',
    tip: 'More light → lower LDR resistance → more of the 5 V reaches A0 → higher reading.',
  },
  {
    title: 'Add the LED',
    body: 'The LED and its 220 Ω resistor go on pin 9, just like the Fader.',
    buildBody: 'Add your LED and 220 Ω resistor on pin 9, just like the Fader project.',
  },
  {
    title: 'Read the sketch',
    body: 'analogRead gives a bigger number when it’s brighter. If the reading drops below threshold, the LED switches on. Serial.print and Serial.println show each reading, so you can pick a good threshold.',
  },
  {
    title: 'Run it',
    body: 'Press Run and slide the light level down. Watch the Serial monitor: once the reading drops below 400, the LED turns on.',
    buildBody: 'Upload, open the Serial Monitor and cover the sensor with your hand. Note the readings in light and dark, then set threshold halfway between them.',
    buildTip: 'Reading always near 0 or 1023? One end of the divider isn’t connected to 5V or GND.',
  },
  {
    title: 'Make it your own',
    body: 'Make it fade instead: analogWrite(ledPin, map(light, 0, 1023, 255, 0)); gives a light that grows brighter as the room gets darker.',
  },
]
