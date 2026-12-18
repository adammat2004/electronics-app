import type { Step } from './blink'

export const WEATHER_ID = 'weather'

export const WEATHER_SKETCH = `// Weather station: a BME280 sensor and a 16x2 LCD on the I2C bus
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Adafruit_BME280.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // address 0x27, 16 columns, 2 rows
Adafruit_BME280 bme;

void setup() {
  Serial.begin(9600);
  lcd.init();
  lcd.backlight();
  lcd.print("Weather station");

  if (!bme.begin(0x76)) {               // our sensor uses 0x76, check yours
    lcd.clear();
    lcd.print("No BME280 found");
    Serial.println("Check the BME280 wiring!");
    while (1);                          // stop here
  }
  delay(1000);
}

void loop() {
  float temp = bme.readTemperature();          // degrees C
  float humidity = bme.readHumidity();         // percent
  float pressure = bme.readPressure() / 100.0; // pascals to hPa

  lcd.clear();
  lcd.setCursor(0, 0);                 // column 0, row 0
  lcd.print(temp, 1);
  lcd.print(" C  ");
  lcd.print(humidity, 0);
  lcd.print("% RH");
  lcd.setCursor(0, 1);                 // column 0, row 1
  lcd.print(pressure, 0);
  lcd.print(" hPa");

  Serial.print(temp);
  Serial.print(",");
  Serial.print(humidity);
  Serial.print(",");
  Serial.println(pressure);
  delay(2000);
}
`

export const WEATHER_STEPS: Step[] = [
  {
    title: 'Two devices, two wires',
    body: 'This build uses I2C: a bus where many devices share just two signal wires, SDA (data) and SCL (clock). Each device has an address. The LCD answers at 0x27 and the BME280 at 0x76, so the Arduino can talk to either one on the same two wires.',
    tip: 'On an Uno, SDA is A4 and SCL is A5. The two pins above AREF, marked SDA and SCL, are the same connections.',
  },
  {
    title: 'Wire it up',
    body: 'The simulated BME280 module accepts 5 V power and logic. Power both boards from the rails using the LCD’s GND and VCC, the BME280’s GND and VIN. Then A4 joins both SDA pins, and A5 joins both SCL pins. Bus wires can daisy-chain from one device to the next.',
    buildBody: 'Check your breakout has both a regulator and 5 V logic level shifting. With USB unplugged, join LCD VCC and breakout VIN to 5 V, both grounds to GND, both SDA pins to A4 and both SCL pins to A5. Check labels as pin order varies.',
    buildTip: 'Screen lit but blank? Turn the small blue contrast screw on the back of the LCD until the letters appear. Still nothing? Your LCD may be at 0x3F instead of 0x27: change the address in the sketch.',
  },
  {
    title: 'Install the libraries',
    body: 'Libraries are code other people wrote so you don’t have to. Wire.h is built in. LiquidCrystal_I2C drives the screen and Adafruit_BME280 reads the sensor. The simulator has all three ready.',
    buildBody: 'In the Arduino IDE open Tools › Manage Libraries. Install “LiquidCrystal I2C” by Frank de Brabander and “Adafruit BME280 Library” (say yes to installing its dependencies).',
  },
  {
    title: 'Read the sketch',
    body: 'LiquidCrystal_I2C lcd(0x27, 16, 2) makes a screen at address 0x27 with 16 columns and 2 rows. bme.begin(0x76) looks for the sensor and gives back false if nothing answers, so the sketch can warn you. lcd.setCursor(column, row) moves where the next print goes: column first, counted from 0.',
    tip: 'readPressure() gives pascals. Dividing by 100.0 turns it into hectopascals (hPa), the unit on weather maps. Sea level is about 1013 hPa.',
  },
  {
    title: 'Run it',
    body: 'Press Run. The screen shows temperature, humidity and pressure. Move the sliders to change the weather and watch the screen update every two seconds. The serial monitor gets the same numbers as comma-separated values.',
    buildBody: 'Check the sensor address. If your breakout uses 0x77, change bme.begin(0x76) to match. Upload and watch the LCD and Serial Monitor for new readings every two seconds.',
  },
  {
    title: 'Make it your own',
    body: 'Set a low-pressure alert. If pressure falls below 1000 hPa, print “Rain?” on the second row. This is a threshold exercise. A single pressure reading is unreliable for forecasting rain.',
  },
]
