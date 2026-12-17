import type { Step } from './blink'

export const FAN_ID = 'fan'

export const FAN_SKETCH = `// Fan controller: the warmer it gets, the faster the fan
const int sensorPin = A0;
const int fanPin = 9;   // to the transistor's base through 1 kΩ

void setup() {
  pinMode(fanPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float volts = analogRead(sensorPin) * (5.0 / 1023.0);
  float tempC = (volts - 0.5) * 100.0;

  int speed = 0;
  if (tempC > 24) {
    speed = map(tempC, 24, 35, 120, 255);   // start fast enough to spin
    speed = constrain(speed, 0, 255);
  }
  analogWrite(fanPin, speed);

  Serial.print(tempC);
  Serial.print(" C   fan ");
  Serial.println(speed);
  delay(500);
}
`

export const FAN_STEPS: Step[] = [
  {
    title: 'Why a transistor?',
    body: 'A pin can safely give about 20 mA. Even a small motor wants 100–250 mA, and more when it starts. So the pin only switches a transistor, and the transistor switches the motor’s current, straight from 5V.',
    theoryLink: true,
  },
  {
    title: 'Wire the motor side',
    body: 'Transistor flat side facing you: emitter (left) to GND, collector (right) to one motor lead. The other motor lead goes to 5V. A diode sits across the motor, with its stripe towards 5V.',
    buildBody: 'Push in the PN2222 transistor, flat side facing you. Left leg to GND. Right leg to one motor lead; the other motor lead to 5V. Add the 1N4001 diode across the motor with its silver stripe on the 5V side.',
    buildTip: 'The diode matters: without it, the spike when the motor switches off can damage the transistor. See Powering motors safely.',
  },
  {
    title: 'Wire the control side',
    body: 'Pin 9 goes through a 1 kΩ resistor to the transistor’s middle leg (base). The TMP36 is wired as in the Thermometer: +V to 5V, Vout to A0, GND to GND.',
    buildBody: 'Pin 9 to a 1 kΩ resistor (brown, black, red), and the resistor’s other end to the transistor’s middle leg. Wire the TMP36 as in the Thermometer project.',
  },
  {
    title: 'Read the sketch',
    body: 'Above 24 °C, map() turns the temperature into a speed from 120 to 255, and analogWrite sends PWM to the transistor, which switches the motor on and off very fast. Below 120 a small motor may just hum without starting, so the speed starts there.',
  },
  {
    title: 'Run it',
    body: 'Press Run and slide the room temperature up past 24 °C. The fan starts, and spins faster as it warms up. The Serial monitor shows the temperature and speed.',
    buildBody: 'Upload and open the Serial Monitor. Hold the TMP36 between your fingers: as it warms past 24 °C the fan starts.',
    buildTip: 'Motor won’t start? Give it a flick, check the transistor’s legs are E-B-C left to right, and make sure everything shares GND.',
  },
]
