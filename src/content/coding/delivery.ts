import type { CodeProjectContent } from './types'

const TOP = `import math

# The door we're delivering to
door_lat = 55.95
door_lon = -3.19

# What the GPS sent, one line every few seconds
lines = [
    "$GPGGA,120000,,,,,0,02,,,M",
    "$GPGGA,120010,5556.9460,N,00311.4900,W,1,06,1.8,80.2,M",
    "$GPGGA,120020,5556.9650,N,00311.4250,W,1,08,1.1,80.4,M",
    "$GPGGA,120030,5556.9900,N,00311.4500,W,1,08,1.0,80.1,M",
    "$GPGGA,120040,5556.9990,N,00311.4020,W,1,09,0.9,80.0,M",
    "$GPGGA,120050,5556.9500,N,00311.4100,W,1,09,0.9,80.0,M",
]
`
const HAS_FIX = `
def has_fix(line):
    fields = line.split(",")
    return fields[6] != "0"
`
const TO_DEGREES = `
def to_degrees(text, side):
    value = float(text)
    degrees = int(value / 100)
    minutes = value - degrees * 100
    result = degrees + minutes / 60
    if side == "S" or side == "W":
        result = -result
    return result
`
const DISTANCE = `
def distance(lat, lon):
    north = (door_lat - lat) * 111320
    east = (door_lon - lon) * 111320 * math.cos(math.radians(lat))
    return math.sqrt(north ** 2 + east ** 2)
`
const BEARING = `
def bearing(lat, lon):
    north = (door_lat - lat) * 111320
    east = (door_lon - lon) * 111320 * math.cos(math.radians(lat))
    return math.degrees(math.atan2(east, north)) % 360
`
const LOOP_1 = `
for line in lines:
    if has_fix(line):
        print("Fix")
    else:
        print("Waiting for satellites")
`
const LOOP_2 = `
for line in lines:
    if has_fix(line):
        fields = line.split(",")
        lat = to_degrees(fields[2], fields[3])
        lon = to_degrees(fields[4], fields[5])
        print(round(lat, 5), round(lon, 5))
    else:
        print("Waiting for satellites")
`
const LOOP_3 = LOOP_2.replace('print(round(lat, 5), round(lon, 5))', 'print(round(distance(lat, lon)), "m to go")')
const LOOP_4 = LOOP_2.replace('print(round(lat, 5), round(lon, 5))', 'print(round(distance(lat, lon)), "m, bearing", round(bearing(lat, lon)))')
const LOOP_5 = `
heading = 0

for line in lines:
    if not has_fix(line):
        print("Waiting for satellites")
        continue
    fields = line.split(",")
    lat = to_degrees(fields[2], fields[3])
    lon = to_degrees(fields[4], fields[5])
    if distance(lat, lon) < 5:
        print("Arrived")
        break
    target = bearing(lat, lon)
    turn = (target - heading + 180) % 360 - 180
    if turn > 15:
        print("Turn right", round(turn))
    elif turn < -15:
        print("Turn left", round(-turn))
    else:
        print("Straight on")
    heading = target
`

/** Read GPS messages and steer to a door. The place is the centre of Edinburgh, and the walk is made up. */
export const DELIVERY_ROBOT: CodeProjectContent = {
  id: 'delivery-robot', lang: 'python', fileName: 'deliver.py', starter: TOP,
  steps: [
    {
      title: 'Wait for the satellites', text: ['A GPS module sends lines of text over serial. Each starts with a name, and the rest is separated by commas:', { code: '$GPGGA,120010,5556.9460,N,00311.4900,W,1,06,1.8,80.2,M' }, 'Counting from 0, item 6 is the **fix**: `0` means it doesn’t know where it is yet. After power-up that can last a minute. A robot that drives off without a fix is a lost robot.'],
      task: ['Write `has_fix(line)`. It splits the line at its commas and returns `True` unless item `6` is `"0"`.', 'Loop over `lines` and print `Fix` or `Waiting for satellites` for each one.'],
      hint: '`fields = line.split(",")` makes a list of strings, so compare with `"0"` and not 0. `return fields[6] != "0"` gives True or False directly.', solution: TOP + HAS_FIX + LOOP_1,
      tests: [
        { call: 'print(has_fix("$GPGGA,1,,,,,0,00"))\nprint(has_fix("$GPGGA,1,2,N,3,W,1,05"))\nprint(has_fix("$GPGGA,1,2,N,3,W,2,05"))', out: 'False\nTrue\nTrue', say: 'Only a 0 in item 6 means there’s no fix. Other numbers are different kinds of fix.' },
        { out: 'Waiting for satellites\nFix\nFix\nFix\nFix\nFix', say: 'The first line has no fix, and the other five do.' },
      ],
      well: 'Always check the data before you use it. This one line prevents most GPS mishaps.',
    },
    {
      title: 'Read the odd numbers', text: ['The position `5556.9460` isn’t 5,556 of anything. It means 55 degrees and 56.9460 **minutes**, and there are 60 minutes in a degree. So it’s 55 + 56.946 ÷ 60 = 55.9491.', 'The letter after it says which side. South and west count as negative.'],
      task: ['Write `to_degrees(text, side)`, which returns the position in degrees. Make it negative if `side` is `"S"` or `"W"`.', 'For each line with a fix, print the latitude and the longitude, both rounded to `5` decimals. Latitude is in items 2 and 3, longitude in 4 and 5.'],
      hint: '`degrees = int(value / 100)` cuts off the minutes. `minutes = value - degrees * 100` gets them back.', solution: TOP + HAS_FIX + TO_DEGREES + LOOP_2,
      tests: [
        { call: 'print(round(to_degrees("5557.0000", "N"), 5))\nprint(round(to_degrees("00311.4000", "W"), 5))\nprint(round(to_degrees("3352.5000", "S"), 5))', out: '55.95\n-3.19\n-33.875', say: '5557.0000 N is 55.95, 00311.4000 W is −3.19 and 3352.5000 S is −33.875.' },
        { out: 'Waiting for satellites\n55.9491 -3.1915\n55.94942 -3.19042\n55.94983 -3.19083\n55.94998 -3.19003\n55.94917 -3.19017', say: 'Print the latitude, then the longitude, each with round(…, 5).' },
      ],
      well: 'Paste two of those numbers into any map app and it’ll show you the spot.',
    },
    {
      title: 'How far to the door?', text: ['One degree of latitude is 111,320 metres everywhere. A degree of longitude is the same at the equator and shrinks towards the poles, by the **cosine** of the latitude.', { code: 'north = (door_lat - lat) * 111320\neast = (door_lon - lon) * 111320 * math.cos(math.radians(lat))' }, 'Python’s `math` functions want angles in radians, which is what `math.radians()` is for. Once you have metres north and metres east, Pythagoras gives the distance.'],
      task: ['Write `distance(lat, lon)`, which returns the metres from there to the door.', 'Print a line like `137 m to go` for each fix, rounded to a whole number.'],
      hint: '`return math.sqrt(north ** 2 + east ** 2)`. To print it, use `print(round(distance(lat, lon)), "m to go")`.', solution: TOP + HAS_FIX + TO_DEGREES + DISTANCE + LOOP_3,
      tests: [
        { call: 'print(round(distance(55.95, -3.19)))\nprint(round(distance(55.949, -3.19)))\nprint(round(distance(55.95, -3.192)))', out: '0\n111\n125', say: 'A thousandth of a degree north is 111 m. Two thousandths east, this far north, is only 125 m.' },
        { out: 'Waiting for satellites\n137 m to go\n70 m to go\n55 m to go\n3 m to go\n93 m to go', say: 'Print the rounded distance for each fix.' },
      ],
      well: 'For a few kilometres, treating the Earth as flat is off by less than your GPS is.',
    },
    {
      title: 'Which way?', text: ['A **bearing** is an angle measured clockwise from north: 0 is north, 90 is east, 180 is south. `math.atan2(east, north)` turns the two distances into exactly that angle, in radians.', 'It gives −90 for west. Adding `% 360` turns that into 270.'],
      task: ['Write `bearing(lat, lon)`, which returns the direction to the door in degrees from 0 to 360.', 'Print lines like `137 m, bearing 43`, both rounded.'],
      hint: 'Work out `north` and `east` as before. Then `return math.degrees(math.atan2(east, north)) % 360`. East goes first.', solution: TOP + HAS_FIX + TO_DEGREES + DISTANCE + BEARING + LOOP_4,
      tests: [
        { call: 'print(round(bearing(55.949, -3.19)))\nprint(round(bearing(55.95, -3.192)))\nprint(round(bearing(55.951, -3.19)))\nprint(round(bearing(55.95, -3.188)))', out: '0\n90\n180\n270', say: 'From the south, the door is at 0. From the west it’s at 90, from the north at 180 and from the east at 270.' },
        { out: 'Waiting for satellites\n137 m, bearing 43\n70 m, bearing 22\n55 m, bearing 70\n3 m, bearing 48\n93 m, bearing 6', say: 'Print the distance and the bearing for each fix.' },
      ],
      well: 'Distance and direction. That’s all any navigator has ever needed.',
    },
    {
      title: 'Drive to the door', text: ['The robot starts out facing north, a `heading` of 0. For each fix, work out how far to turn. Going from 350° to 10° is a 20° right turn and not 340° to the left, so bring the difference into the range −180 to 180:', { code: 'turn = (target - heading + 180) % 360 - 180' }, 'After each turn, the robot faces the target.'],
      task: ['Within `5` metres of the door, print `Arrived` and stop the loop.', 'If `turn` is more than `15`, print `Turn right` and the angle. If it’s less than `-15`, print `Turn left` and the angle as a positive number. Otherwise print `Straight on`.', 'Round the angles, and set `heading` to the target each time.'],
      hint: 'Put `heading = 0` above the loop. Check for arrival first and use `break`. For a left turn, print `round(-turn)`.', solution: TOP + HAS_FIX + TO_DEGREES + DISTANCE + BEARING + LOOP_5,
      tests: [
        { out: 'Waiting for satellites\nTurn right 43\nTurn left 21\nTurn right 49\nArrived', say: 'Follow the five fixes in order, stopping when it arrives.' },
        { vars: { heading: '350' }, has: 'Turn right 53', say: 'We started it facing 350°. It should take the short way round.' },
        { vars: { door_lat: '55.9491', door_lon: '-3.1915' }, out: 'Waiting for satellites\nArrived', say: 'We moved the door to the first fix. It should arrive straight away and stop.' },
      ],
      well: 'It finds the door from a string of commas. On a real robot, add the wheel encoders for the metres that GPS can’t see, and a distance sensor so it stops for people.',
    },
  ],
}
