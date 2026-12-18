import type { Step } from './blink'

export const THERMO_ID = 'thermometer'

export const THERMO_SKETCH = `// Thermometer: read a TMP36 and print the temperature
const int sensorPin = A0;
const int ledPin = 13;   // warning light

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(sensorPin);
  float volts = reading * (5.0 / 1023.0);
  float tempC = (volts - 0.5) * 100.0;   // TMP36: 10 mV per degree, 0.5 V at 0 °C

  Serial.print(tempC);
  Serial.println(" C");

  if (tempC > 25) {
    digitalWrite(ledPin, HIGH);   // too warm
  } else {
    digitalWrite(ledPin, LOW);
  }
  delay(500);
}
`

export const THERMO_STEPS: Step[] = [
  {
    title: 'Meet the TMP36',
    body: 'The TMP36 looks like a transistor but it’s a temperature sensor. Power it from 5V and its middle leg puts out 0.5 V at 0 °C, plus 0.01 V for every degree warmer. At 20 °C that’s 0.7 V.',
    tip: 'Kits often include an LM35 or a DHT11 instead. The LM35 is similar but has no 0.5 V offset.',
  },
  {
    title: 'Wire it up',
    body: 'With the flat side facing you, the legs are +V, Vout and GND from left to right. +V goes to the 5V rail, Vout goes to A0, and GND goes to the GND rail. A warning LED sits on pin 13.',
    buildBody: 'Flat side facing you, push the TMP36 in. Left leg to 5V, middle leg to A0, right leg to GND. Add the LED and 220 Ω resistor on pin 13.',
    buildTip: 'Check the TMP36 package and pinout before connecting power. Disconnect immediately if the sensor overheats.',
  },
  {
    title: 'Decimal numbers',
    body: 'Temperatures aren’t whole numbers, so this sketch uses float variables, which hold decimals. Write 5.0 rather than 5 so the maths keeps the decimals: in Arduino code 5 / 1023 is 0, but 5.0 / 1023.0 is 0.0049.',
  },
  {
    title: 'Run it',
    body: 'Press Run and move the room temperature slider. The Serial monitor prints the temperature every half second, and the LED comes on above 25 °C.',
    buildBody: 'Upload, open the Serial Monitor and pinch the sensor between your fingers. The temperature should climb towards body temperature.',
  },
  {
    title: 'Make it your own',
    body: 'Add a line to print Fahrenheit too: float tempF = tempC * 9.0 / 5.0 + 32.0; Or light a second LED when it’s below 18 °C.',
  },
]
