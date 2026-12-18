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
    body: 'A motor may draw hundreds of milliamps, particularly at startup. The Uno’s D9 pin provides a control signal. A transistor switches the larger current through the motor.',
    buildBody: 'Use a 5 V brushed DC motor with a stall current under 1 A. This build uses the Adafruit MOSFET Driver with a built-in flyback diode and a separate regulated 5 V supply. Secure the motor with the shaft clear.',
  },
  {
    title: 'Protect the switch',
    body: 'In this model, the NPN emitter connects to ground and the collector to the motor. The other motor lead goes to 5 V. A diode across the motor gives current a path when the transistor switches off. Its stripe faces the positive side.',
    buildBody: 'With both supplies off, connect the motor to the driver’s V+ and Out terminals. Connect your external 5 V positive lead to V+ and its negative lead to driver GND. The built-in diode handles switch-off current.',
    buildTip: 'Run the motor leads and supply directly to the driver. Keep motor current out of the breadboard.',
  },
  {
    title: 'Wire the control side',
    body: 'Pin 9 feeds the simulated transistor’s base through a 1 kΩ resistor. Wire the TMP36 to the Uno using +Vs to 5 V, Vout to A0 and ground to GND.',
    buildBody: 'Connect Arduino GND to driver GND and D9 to In. The Uno and motor supply share ground only. Connect the TMP36 to the Uno with +Vs to 5 V, Vout to A0 and ground to GND. Check the sensor pinout before applying power.',
  },
  {
    title: 'Read the sketch',
    body: 'Above 24 °C, map() converts the temperature into a PWM value between 120 and 255. analogWrite() sends pulses to the switch. The minimum starting speed depends on your actual motor.',
  },
  {
    title: 'Test the controller',
    body: 'Raise the temperature until the motor starts. The serial monitor shows the current temperature and the PWM value. Watch what happens past 35 °C.',
    buildBody: 'Keep hands away from the shaft. With motor power off, upload the sketch and check the serial temperature. Turn on the motor supply, then warm the sensor slightly. If the motor stalls or gets hot, disconnect power immediately.',
    buildTip: 'Check wiring, supply ratings and starting duty cycle with power disconnected. Never push the rotor to start it.',
  },
]
