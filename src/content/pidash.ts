import type { Step } from './blink'

export const PI_DASH_ID = 'pi-dashboard'

export const PI_DASH_SKETCH = `# Home dashboard: a web page showing the weather in your room
import board
from adafruit_bme280 import basic as adafruit_bme280
from flask import Flask
from time import strftime

i2c = board.I2C()  # SDA is GPIO2 (pin 3), SCL is GPIO3 (pin 5)
bme = adafruit_bme280.Adafruit_BME280_I2C(i2c, address=0x76)

app = Flask(__name__)


@app.route("/")
def home():
    temp = bme.temperature
    humidity = bme.relative_humidity
    pressure = bme.pressure

    if temp > 25:
        feel = "Warm"
    elif temp < 17:
        feel = "Chilly"
    else:
        feel = "Comfortable"

    page = (
        "<style>.big{font-size:56px;margin:0} .card{background:#EEF6F7;"
        "border-radius:12px;padding:16px 20px;max-width:360px}</style>"
        "<div class='card'>"
        "<h2>My room</h2>"
        f"<p class='big'>{temp:.1f} °C</p>"
        f"<p><b>{feel}</b> · humidity {humidity:.0f}% · {pressure:.0f} hPa</p>"
        f"<p style='color:#667'>Updated {strftime('%H:%M:%S')}</p>"
        "</div>"
    )
    return page


@app.route("/raw")
def raw():
    return f"{bme.temperature:.2f},{bme.relative_humidity:.1f},{bme.pressure:.1f}"


app.run(host="0.0.0.0", port=5000)
`

export const PI_DASH_STEPS: Step[] = [
  {
    title: 'A Pi can be a web server',
    body: 'An Arduino shows readings on a little screen. A Raspberry Pi runs a full operating system, so it can serve a web page that any phone or laptop on your Wi-Fi can open. Flask is a small Python library that does exactly that: each function returns a page.',
    tip: 'This is the same idea as the big websites you use, just on a computer the size of a credit card.',
  },
  {
    title: 'Wire the sensor',
    body: 'The BME280 talks I2C, like on the Arduino. On the Pi, SDA is GPIO2 (header pin 3) and SCL is GPIO3 (pin 5). Power it from 3.3V (pin 1) and connect GND.',
    buildBody: 'With the Pi switched off, wire VIN to pin 1 (3.3V), GND to pin 6, SDA to pin 3 and SCL to pin 5. Never use the 5V pins for I2C sensors on a Pi: its GPIO pins are 3.3 V only.',
    buildTip: 'Turn I2C on first: run sudo raspi-config, choose Interface Options › I2C › Yes, then reboot. i2cdetect -y 1 should then show 76 in its grid.',
    theoryLink: true,
  },
  {
    title: 'Install the libraries',
    body: 'board and adafruit_bme280 come from Adafruit’s CircuitPython libraries, which also run on the Pi. Flask is a separate package. The simulator has them all built in.',
    buildBody: 'In a terminal: sudo apt install python3-flask. Then make a virtual environment and add the sensor library: python3 -m venv --system-site-packages env, then source env/bin/activate, then pip install adafruit-circuitpython-bme280.',
  },
  {
    title: 'Read the code',
    body: '@app.route("/") above home() means “when someone asks for the page /, run home() and send back what it returns”. The page is built with f-strings: {temp:.1f} drops the value of temp into the text with one decimal place. app.run(host="0.0.0.0") starts the server so other devices can reach it.',
    tip: 'The second route, /raw, sends plain numbers instead of a page. That’s handy for another program (or another Pi) to read.',
  },
  {
    title: 'Run it',
    body: 'Press Run. The terminal shows the server starting, and the browser below opens the page. Move the sliders, then press Refresh or tick “Every 5 s”. Each visit shows up in the terminal as a GET request. Try the path /raw too.',
    buildBody: 'Run the script, then on your laptop or phone (on the same Wi-Fi) open http://raspberrypi.local:5000. If that name doesn’t work, use the Pi’s IP address instead: hostname -I shows it.',
  },
  {
    title: 'Make it your own',
    body: 'Add a route @app.route("/hot") that returns “Yes” or “No”. Change the Warm and Chilly limits to suit your room. Or add an LED from gpiozero that lights when it’s warm, and show its state on the page.',
  },
]
