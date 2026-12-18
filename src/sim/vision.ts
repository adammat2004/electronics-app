import { parsePython, runPython } from './python'

export const WIDTH = 320
export const HEIGHT = 180
export const DEFAULT_RULE = 'x >= width / 2'
export const GOAL_RULE = 'abs(x - width / 2) <= 24'

export interface Thresholds {
  low: number
  high: number
  minArea: number
}

export interface Detection {
  x: number
  y: number
  left: number
  top: number
  right: number
  bottom: number
  area: number
}

/** Generate an RGB camera frame. The tracker sees only the pixels. */
export function cameraFrame(position: number, hidden: boolean, far = false) {
  const rgba = new Uint8ClampedArray(WIDTH * HEIGHT * 4)
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const px = (y * WIDTH + x) * 4
      const value = (x % 20 === 0 || y % 20 === 0 ? 56 : 46) - Math.hypot(x - 160, y - 90) * .1
      rgba[px] = value
      rgba[px + 1] = value + 5
      rgba[px + 2] = value + 11
      rgba[px + 3] = 255
    }
  }
  function ball(cx: number, cy: number, radius: number, rgb: number[]) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = (dx * dx + dy * dy) / (radius * radius)
        if (d > 1) continue
        const shade = .64 + .3 * Math.sqrt(1 - d) - .1 * (dx + dy) / radius
        const light = 54 * Math.exp(-15 * ((dx / radius + .35) ** 2 + (dy / radius + .35) ** 2))
        const px = ((cy + dy) * WIDTH + cx + dx) * 4
        for (let c = 0; c < 3; c++) rgba[px + c] = rgb[c] * shade + light
      }
    }
  }
  ball(65, 36, 27, [248, 135, 32])
  ball(252, 143, 23, [59, 224, 90])
  ball(212, 25, 16, [227, 71, 199])
  const blue = [34, 104, 246]
  ball(24, 152, 4, blue)
  ball(144, 31, 3, blue)
  ball(295, 44, 5, blue)
  if (!hidden) ball(Math.round(32 + position * 2.56), Math.round(92 + 6 * Math.sin(position * Math.PI / 50)), far ? 10 : 20, far ? [35, 136, 245] : blue)
  return rgba
}

/** HSV with OpenCV's 8-bit hue scale. Low saturation/value pixels are excluded. */
export function hue(r: number, g: number, b: number) {
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  if (max < 80 || span * 255 < 100 * max) return -1
  const h = max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span
  return (Math.round(30 * h) + 180) % 180
}

export function track(rgba: Uint8ClampedArray, { low, high, minArea }: Thresholds, width = WIDTH) {
  const size = rgba.length / 4
  const mask = new Uint8Array(size)
  for (let i = 0; i < size; i++) {
    const h = hue(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2])
    if (h >= low && h <= high && h >= 0) mask[i] = 1
  }

  // Flood-fill each 8-connected region. Keep small regions visible in the raw mask.
  const queue = new Int32Array(size)
  const objects: Detection[] = []
  for (let i = 0; i < size; i++) {
    if (mask[i] !== 1) continue
    let area = 1, sumX = 0, sumY = 0
    let left = width, top = size, right = 0, bottom = 0
    queue[0] = i
    mask[i] = 2
    for (let k = 0; k < area; k++) {
      const index = queue[k]
      const x = index % width, y = Math.floor(index / width)
      sumX += x
      sumY += y
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      for (let row = y - 1; row <= y + 1; row++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
          const n = row * width + nx
          if (mask[n] === 1) {
            queue[area++] = n
            mask[n] = 2
          }
        }
      }
    }
    if (area >= minArea) objects.push({ area, left, top, right, bottom, x: sumX / area, y: sumY / area })
  }
  objects.sort((a,b) => b.area - a.area)
  return { mask, objects, target: objects.at(0) }
}

// The editable part is one short numeric Python condition, evaluated by the same
// interpreter as the GPIO projects. No arbitrary scripts or camera permissions.
export function evaluateRule(rule: string, x: number) {
  const expression = rule.trim()
  const bad = (error: string) => ({ error, lit: false })
  if (!expression || expression.length > 100 || !/^(?:width|abs|x|and|or|not|[0-9 .()+*/<>=!-])+$/.test(expression)) {
    return bad('Use one comparison with x, width, numbers and optionally abs().')
  }
  const parsed = parsePython(`x = ${x}\nwidth = ${WIDTH}\nprint(${expression})`)
  if (!parsed.ok) return bad(parsed.error.message)
  let result = ''
  let error = ''
  runPython(parsed.program, { onPins() {}, onOutput: text => { result += text }, onError: e => { error = e.message } }).stop()
  if (error) return bad(error)
  if (!['True', 'False'].includes(result.trim())) return bad('The condition must give True or False.')
  return { error: null, lit: result.trim() === 'True' }
}

export function testRule(rule: string) {
  for (const x of [160, 260, 60, 136, 184, 135, 185, 140, 180, 0, 319]) {
    const { error, lit } = evaluateRule(rule, x)
    if (error) return error
    const should = Math.abs(x - WIDTH / 2) <= 24
    if (lit !== should) return `At x = ${x}, your LED is ${lit ? 'on' : 'off'}. It should be ${should ? 'on' : 'off'}. Check both edges of the centre zone.`
  }
  return null
}

export function trackingScript({ low, high, minArea }: Thresholds, rule: string) {
  return `from picamera2 import Picamera2
from gpiozero import LED
import cv2

led = LED(17)
cam = Picamera2()
# Picamera2 RGB888 supplies B, G, R bytes to OpenCV.
config = cam.create_preview_configuration(main={"size": (320, 180), "format": "RGB888"})
cam.configure(config)
cam.start()
try:
    while True:
        frame = cam.capture_array()
        width = frame.shape[1]
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        mask = cv2.inRange(hsv, (${low}, 100, 80), (${high}, 255, 255))
        n, labels, stats, centres = cv2.connectedComponentsWithStats(mask, connectivity=8)
        # Label zero is the background. Keep the largest qualifying region.
        ids = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] >= ${minArea}]
        if ids:
            target = max(ids, key=lambda i: stats[i, cv2.CC_STAT_AREA])
            x, y = centres[target]
            led.value = bool(${rule.trim()})
            print(round(x), round(y), led.is_lit)
        else:
            led.off()
except KeyboardInterrupt:
    pass
finally:
    led.close()
    cam.stop()
    cam.close()
`
}
