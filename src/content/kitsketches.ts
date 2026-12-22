import type { Step } from './blink'

// ---------- Parking sensor ----------

export const PARKING_SKETCH = `// Parking sensor: beeps faster as something gets closer
const int trigPin = 7;
const int echoPin = 6;
const int buzzer = 12;
const int warningLed = 13;  // the small LED built into the board

// Send a ping and turn the echo time into centimetres
float readDistance() {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  unsigned long echo = pulseIn(echoPin, HIGH, 30000);
  return echo / 58.0;
}

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(buzzer, OUTPUT);
  pinMode(warningLed, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float cm = readDistance();
  Serial.print("Distance: ");
  Serial.print(cm, 1);
  Serial.println(" cm");

  if (cm > 0 && cm < 100) {
    tone(buzzer, 1500, 60);              // a 60 ms beep
    delay(map(cm, 0, 100, 80, 800));     // closer = shorter wait
  } else {
    delay(200);                          // nothing near, stay quiet
  }
}
`

export const PARKING_STEPS: Step[] = [
  {
    title: 'Measure with sound',
    body: 'An HC-SR04 sends a burst of sound too high to hear, then listens for the echo. Sound covers 1 cm in about 29 µs, and it has to go there and back. So every 58 µs of echo time means 1 cm of distance.',
  },
  {
    title: 'Wire the sensor and buzzer',
    body: 'The sensor has four pins. VCC goes to 5V and GND to GND. TRIG (pin 7) starts a ping. ECHO (pin 6) stays HIGH for as long as the sound is travelling. The buzzer goes between pin 12 and GND.',
    buildBody: 'Use female-to-male jumpers from the sensor to the breadboard. Connect VCC to 5V, TRIG to pin 7, ECHO to pin 6 and GND to GND. Put the passive buzzer between pin 12 and GND.',
    tip: 'The Uno reads 5 V signals happily. On a 3.3 V board such as a Raspberry Pi or ESP32, ECHO needs a voltage divider first.',
  },
  {
    title: 'Trigger, then listen',
    body: 'readDistance() raises TRIG for 10 µs to start a ping. pulseIn(echoPin, HIGH, 30000) then times how long ECHO stays HIGH. The last number is a time limit of 30,000 µs. If no echo comes back, pulseIn() gives 0.',
  },
  {
    title: 'Back up slowly',
    body: 'Press Run and drag the distance slider. map() turns 0 to 100 cm into a wait of 80 to 800 ms between beeps, so the beeps speed up as the car gets closer.',
    buildBody: 'Upload the sketch and move a book towards the sensor. A flat, hard surface facing it gives the cleanest echo. Soft or slanted things can disappear.',
    tip: 'Leave at least 60 ms between pings so an old echo has died away before the next one.',
  },
  {
    title: 'Challenge: a stop light',
    body: 'Beeps are easy to ignore. Light the board’s built-in LED on pin 13 when the car is closer than 10 cm, and switch it off when it isn’t.',
  },
]

// ---------- Security light ----------

export const SECURITY_SKETCH = `// Security light: motion switches a relay for a few seconds
const int pirPin = 2;
const int relayPin = 7;
const int lightPin = A0;
const unsigned long onTime = 2000;  // stay on this long after the last movement

unsigned long lastMotion = 0;
bool lampOn = false;

void setup() {
  pinMode(pirPin, INPUT);
  pinMode(relayPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(lightPin);  // about 0 (dark) to 1000 (bright)

  if (digitalRead(pirPin) == HIGH) {
    lastMotion = millis();
    if (!lampOn) {
      Serial.println("Motion! Lamp on");
    }
    lampOn = true;
  }

  if (lampOn && millis() - lastMotion > onTime) {
    lampOn = false;
    Serial.println("All quiet, lamp off");
  }

  digitalWrite(relayPin, lampOn);
  delay(50);
}
`

export const SECURITY_STEPS: Step[] = [
  {
    title: 'A switch worked by a magnet',
    body: 'A pin can’t power a 12 V lamp, but it can work a relay. Inside is a coil that becomes a magnet and pulls a metal contact shut with a click. The lamp’s circuit and the Arduino’s circuit never touch.',
    tip: 'Use a relay module, not a bare relay. The coil needs more current than a pin can give, and a flyback diode to catch its voltage spike. The module has both the transistor and the diode built in.',
  },
  {
    title: 'Wire the sensors and relay',
    body: 'The motion sensor (PIR) needs 5V, GND and its OUT pin on pin 2. The relay module needs 5V, GND and its IN pin on pin 7. The light sensor and a 10 kΩ resistor make a divider for A0.',
    buildBody: 'Connect the PIR’s OUT to pin 2 and the relay’s IN to pin 7. Both take 5V and GND. For the lamp use a 12 V LED strip with its own adapter: adapter + to COM, NO to the lamp’s +, and the lamp’s − back to the adapter. Never use mains voltage here.',
  },
  {
    title: 'Hold the light on',
    body: 'Every time the sensor sees movement the sketch saves the time in lastMotion. The lamp only goes off when 2 seconds have passed since the last movement, so it stays on while someone is still walking about.',
  },
  {
    title: 'Walk past it',
    body: 'Press Run and tick “Someone is walking past”. The relay clicks and the lamp lights. Untick it and wait. The sensor itself holds its signal for a moment, then your 2 seconds start.',
    buildBody: 'Give a real PIR a minute to settle after power-up, because it can trigger by itself at first. Its two dials set the range and how long OUT stays HIGH.',
    buildTip: 'Many relay modules switch on when IN is LOW. If your lamp works backwards, write !lampOn to the relay pin.',
    tip: 'A PIR sees changes in body heat, not the person. Stand still and you vanish.',
  },
  {
    title: 'Challenge: only after dark',
    body: 'There’s no point lighting the garden at noon. The sketch already reads the light level on A0 but does nothing with it. Only switch the lamp on when light is below 400.',
  },
]

// ---------- Turntable ----------

export const TURNTABLE_SKETCH = `// Photo turntable: stop at eight evenly spaced angles
#include <Stepper.h>

const int stepsPerTurn = 2048;  // a 28BYJ-48 with its gearbox
const int stops = 8;

// Pin order for this motor: IN1, IN3, IN2, IN4
Stepper motor(stepsPerTurn, 8, 10, 9, 11);

void setup() {
  motor.setSpeed(12);  // turns per minute
  Serial.begin(9600);
}

void loop() {
  for (int i = 0; i < stops; i++) {
    Serial.print("Photo ");
    Serial.println(i + 1);
    delay(500);  // hold still for the camera
    motor.step(stepsPerTurn / stops);
  }
}
`

export const TURNTABLE_STEPS: Step[] = [
  {
    title: 'A motor that counts',
    body: 'A normal motor just spins. A stepper moves in fixed steps, one for each pulse, so you always know where it is without a sensor. The little 28BYJ-48 has a gearbox that gives it 2048 steps per turn.',
  },
  {
    title: 'Eight equal stops',
    body: 'For photos all the way round an object you want evenly spaced angles. Divide the steps in a full turn by the number of stops to get the steps between them.',
  },
  {
    title: 'Get the coils in order',
    body: 'The motor has four coils, switched by a ULN2003 driver board. Pins 8, 9, 10 and 11 go to IN1, IN2, IN3 and IN4. The Stepper library wants them in the order IN1, IN3, IN2, IN4, so the sketch lists 8, 10, 9, 11.',
    buildBody: 'Plug the motor into the driver board. Wire IN1 to IN4 to pins 8 to 11. Power the board from a separate 5 V supply and join its − to the Arduino’s GND.',
    tip: 'If the motor hums and shakes but doesn’t turn, the pin order is wrong or the speed is too high. This motor stalls above about 15 turns per minute.',
  },
  {
    title: 'Take the pictures',
    body: 'Press Run. The table turns 45°, waits half a second for the camera, then moves on. motor.step() holds up the sketch until the move is finished, so nothing else happens while it turns.',
    buildBody: 'Upload the sketch. Stick a disc of card to the shaft and put something light on it. The motor and driver get warm in normal use.',
  },
  {
    title: 'Challenge: unwind the cable',
    body: 'If the thing on your turntable has a cable, it will wrap round after a few turns. A negative number of steps turns the motor backwards. After the eighth photo, turn one full circle back.',
  },
]

// ---------- Rover ----------

export const ROVER_SKETCH = `// Obstacle-avoiding rover with a TB6612 motor driver
const int leftSpeed = 5;    // PWMA
const int left1 = 7;        // AIN1
const int left2 = 8;        // AIN2
const int rightSpeed = 6;   // PWMB
const int right1 = 9;       // BIN1
const int right2 = 10;      // BIN2
const int trigPin = 12;
const int echoPin = 11;

// Speed from -255 (backwards) to 255 (forwards) for each side
void drive(int left, int right) {
  digitalWrite(left1, left > 0);
  digitalWrite(left2, left < 0);
  analogWrite(leftSpeed, abs(left));
  digitalWrite(right1, right > 0);
  digitalWrite(right2, right < 0);
  analogWrite(rightSpeed, abs(right));
}

float readDistance() {
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  return pulseIn(echoPin, HIGH, 30000) / 58.0;
}

void setup() {
  pinMode(leftSpeed, OUTPUT);
  pinMode(left1, OUTPUT);
  pinMode(left2, OUTPUT);
  pinMode(rightSpeed, OUTPUT);
  pinMode(right1, OUTPUT);
  pinMode(right2, OUTPUT);
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
}

void loop() {
  float cm = readDistance();

  if (cm > 0 && cm < 25) {
    drive(0, 0);        // stop
    delay(200);
    drive(160, -160);   // spin to the right
    delay(400);
  } else {
    drive(180, 180);    // the way is clear
  }
  delay(60);
}
`

export const ROVER_STEPS: Step[] = [
  {
    title: 'Two motors, no steering wheel',
    body: 'The rover has one motor on each side and steers by running them at different speeds. Both forwards goes straight. One forwards and one backwards spins it on the spot.',
  },
  {
    title: 'Drive both ways with an H-bridge',
    body: 'Each side needs three pins on the TB6612 driver. Two set the direction: one HIGH and the other LOW. The third takes PWM and sets the speed. Four switches inside the chip swap which way the current flows.',
    buildBody: 'Wire PWMA, AIN1 and AIN2 to pins 5, 7 and 8, and PWMB, BIN1 and BIN2 to pins 6, 9 and 10. STBY and VCC go to 5V. Give VM its own battery pack that suits your motors, and join all the grounds.',
    tip: 'If a side runs backwards, swap that motor’s two wires instead of changing the code.',
  },
  {
    title: 'One function to steer',
    body: 'drive(left, right) hides all six pins. It takes a speed for each side from −255 to 255. The sign sets the direction pins, and abs() drops the sign to get the PWM value. The rest of the sketch can think about moving instead of pins.',
  },
  {
    title: 'Let it explore',
    body: 'Press Run and watch the rover. About sixteen times a second it checks the distance ahead. If something is within 25 cm it stops and spins right, then checks again.',
    buildBody: 'Hold the rover off the table for the first test and check that both wheels go forwards. Then let it loose on the floor, well away from stairs.',
  },
  {
    title: 'Challenge: back up first',
    body: 'Turning right next to a wall can catch a corner. After stopping, reverse for 300 ms before you spin. drive() already takes negative speeds for both sides.',
  },
]

// ---------- OLED gauge ----------

export const GAUGE_SKETCH = `// OLED gauge: a number and a bar that follow a knob
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  int percent = map(analogRead(A0), 0, 1023, 0, 100);
  int barWidth = map(percent, 0, 100, 0, 124);

  display.clearDisplay();             // start with an empty page

  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("Level");

  display.setTextSize(3);
  display.setCursor(0, 14);
  display.print(percent);
  display.print("%");

  display.drawRect(0, 46, 128, 18, SSD1306_WHITE);         // outline
  display.fillRect(2, 48, barWidth, 14, SSD1306_WHITE);    // bar

  display.display();                  // show the finished page
  delay(50);
}
`

export const GAUGE_STEPS: Step[] = [
  {
    title: '8,192 tiny lights',
    body: 'A 0.96" OLED is a grid 128 pixels wide and 64 high. Each pixel makes its own light, so there’s no backlight. You place things by x (across) and y (down), starting from 0, 0 in the top left corner.',
  },
  {
    title: 'Wire the screen and knob',
    body: 'The screen uses the I2C bus, so it only needs four wires: GND, VCC, SCL to A5 and SDA to A4. The potentiometer goes between 5V and GND with its middle leg on A0.',
    buildBody: 'Read the labels on your screen before you wire it, because some boards swap GND and VCC. Connect SCL to A5 and SDA to A4. Install the Adafruit SSD1306 and Adafruit GFX libraries from the Arduino IDE’s Library Manager.',
  },
  {
    title: 'Draw, then show',
    body: 'Drawing commands don’t change the screen straight away. They change a copy in the Arduino’s memory. display.display() sends the finished copy to the screen in one go, so you never see it half drawn.',
    tip: 'That copy takes 1,024 bytes, half of an Uno’s memory. If a real screen stays blank, a sketch that uses too much memory is a common reason.',
  },
  {
    title: 'Turn the knob',
    body: 'Press Run and move the knob. Each pass wipes the page, prints the number, draws the outline and fills the bar. map() turns 0 to 100% into 0 to 124 pixels, so the bar fits inside its outline.',
    buildBody: 'Upload the sketch and turn the knob. If nothing appears, try address 0x3D instead of 0x3C.',
  },
  {
    title: 'Challenge: a warning',
    body: 'Show the word HIGH in the top right corner when the level is above 80%. Remember to print it after clearDisplay() and before display().',
  },
]

// ---------- Wi-Fi lamp ----------

export const LAMP_SKETCH = `// Wi-Fi lamp: an ESP32 that serves its own web page
#include <WiFi.h>
#include <WebServer.h>

const int lampPin = 26;
const int sensorPin = 34;   // TMP36 temperature sensor

WebServer server(80);
bool lampOn = false;

float readTemperature() {
  return (analogReadMilliVolts(sensorPin) - 500) / 10.0;
}

void showPage() {
  String page = "<h1>My room</h1>";
  page += "<p>Temperature: " + String(readTemperature(), 1) + " C</p>";
  if (lampOn) {
    page += "<p>The lamp is ON</p><a href='/off'>Turn off</a>";
  } else {
    page += "<p>The lamp is OFF</p><a href='/on'>Turn on</a>";
  }
  server.send(200, "text/html", page);
}

void turnOn() {
  lampOn = true;
  digitalWrite(lampPin, HIGH);
  showPage();
}

void turnOff() {
  lampOn = false;
  digitalWrite(lampPin, LOW);
  showPage();
}

void setup() {
  pinMode(lampPin, OUTPUT);
  Serial.begin(115200);

  WiFi.begin("MyNetwork", "MyPassword");
  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  Serial.println(WiFi.localIP());

  server.on("/", showPage);
  server.on("/on", turnOn);
  server.on("/off", turnOff);
  server.begin();
}

void loop() {
  server.handleClient();  // answer anyone who has asked for a page
  delay(2);
}
`

export const LAMP_STEPS: Step[] = [
  {
    title: 'An Arduino with Wi-Fi',
    body: 'An ESP32 runs the same kind of sketch as an Uno, but it has Wi-Fi built in and far more memory. Its pins work at 3.3 V instead of 5 V. Here it runs a web server, so any phone on your Wi-Fi can switch the lamp.',
    buildBody: 'You need an ESP32 development board, an LED with a 220 Ω resistor, a TMP36 and a breadboard. The LED stands in for the lamp. Later you could swap it for a relay module and a low-voltage lamp.',
  },
  {
    title: 'Use the right pins',
    body: 'The LED is on GPIO 26. The TMP36 is on GPIO 34, one of the pins that can still read a voltage while Wi-Fi is on. GPIO 34 can only read. It can’t switch anything.',
    buildBody: 'Wire GPIO 26 through 220 Ω to the LED’s long leg and the short leg to GND. Wire the TMP36’s +V to 3V3, Vout to GPIO 34 and GND to GND. Never feed 5 V into an ESP32 pin.',
    tip: 'While Wi-Fi is running, read voltages on GPIO 32 to 39. The other analog pins share hardware with the radio.',
  },
  {
    title: 'One address, one function',
    body: 'server.on("/on", turnOn) means: when a browser asks for /on, run turnOn(). Each function must finish by sending a reply with server.send(). The 200 is the web’s code for “OK”.',
  },
  {
    title: 'Switch it from the page',
    body: 'Press Run. The board joins the Wi-Fi, prints its address and starts the server. Use the link on the page below to turn the lamp on, then off again.',
    buildBody: 'Put your own network name and password in WiFi.begin(). Open the Serial Monitor at 115200, then type the address it prints into a browser on the same Wi-Fi.',
    tip: 'Don’t post your sketch online with your real password in it.',
  },
  {
    title: 'Challenge: a page for machines',
    body: 'Other programs don’t want headings and links. They want one number. Add a page at /temp that sends only the temperature as plain text. That’s the start of an API.',
  },
]
