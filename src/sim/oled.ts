/** The 5×7 font used by Adafruit's display library: five columns per character, bit 0 at the top. */
const FONT_HEX =
  '0000000000' + '00005F0000' + '0007000700' + '147F147F14' + '242A7F2A12' + '2313086462' + '3649562050' + '0008070300' +
  '001C224100' + '0041221C00' + '2A1C7F1C2A' + '08083E0808' + '0080703000' + '0808080808' + '0000606000' + '2010080402' +
  '3E5149453E' + '00427F4000' + '7249494946' + '2141494D33' + '1814127F10' + '2745454539' + '3C4A494931' + '4121110907' +
  '3649494936' + '464949291E' + '0000140000' + '0040340000' + '0008142241' + '1414141414' + '0041221408' + '0201590906' +
  '3E415D594E' + '7C1211127C' + '7F49494936' + '3E41414122' + '7F4141413E' + '7F49494941' + '7F09090901' + '3E41415173' +
  '7F0808087F' + '00417F4100' + '2040413F01' + '7F08142241' + '7F40404040' + '7F021C027F' + '7F0408107F' + '3E4141413E' +
  '7F09090906' + '3E4151215E' + '7F09192946' + '2649494932' + '03017F0103' + '3F4040403F' + '1F2040201F' + '3F4038403F' +
  '6314081463' + '0304780403' + '6159494D43' + '007F414141' + '0204081020' + '004141417F' + '0402010204' + '4040404040' +
  '0003070800' + '2054547840' + '7F28444438' + '3844444428' + '384444287F' + '3854545418' + '00087E0902' + '18A4A49C78' +
  '7F08040478' + '00447D4000' + '2040403D00' + '7F10284400' + '00417F4000' + '7C04780478' + '7C08040478' + '3844444438' +
  'FC18242418' + '18242418FC' + '7C08040408' + '4854545424' + '04043F4424' + '3C4040207C' + '1C2040201C' + '3C4030403C' +
  '4428102844' + '4C9090907C' + '4464544C44' + '0008364100' + '0000770000' + '0041360800' + '0201020402'

const columnOf = (code: number, col: number) => {
  const i = (code - 32) * 10 + col * 2
  return parseInt(FONT_HEX.slice(i, i + 2), 16)
}

/** A black-and-white pixel buffer with the drawing commands of Adafruit_GFX. */
export class PixelBuffer {
  readonly w: number
  readonly h: number
  bits: Uint8Array
  size = 1
  color = 1
  background: number | null = null
  cx = 0
  cy = 0
  constructor(w: number, h: number) {
    this.w = w
    this.h = h
    this.bits = new Uint8Array(w * h)
  }
  clear() {
    this.bits.fill(0)
    this.cx = 0
    this.cy = 0
  }
  /** Colour 0 is black, 1 is white and 2 flips the pixel. */
  pixel(x: number, y: number, c: number) {
    x = Math.trunc(x)
    y = Math.trunc(y)
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = y * this.w + x
    this.bits[i] = c === 2 ? 1 - this.bits[i] : c ? 1 : 0
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let i = 0; i <= n; i++) this.pixel(Math.round(x0 + (n ? (x1 - x0) * i / n : 0)), Math.round(y0 + (n ? (y1 - y0) * i / n : 0)), c)
  }
  fillRect(x: number, y: number, w: number, h: number, c: number) {
    const right = Math.min(this.w, x + w), bottom = Math.min(this.h, y + h)
    for (let j = Math.max(0, y); j < bottom; j++) for (let i = Math.max(0, x); i < right; i++) this.pixel(i, j, c)
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    if (w < 1 || h < 1) return
    this.fillRect(x, y, w, 1, c)
    this.fillRect(x, y + h - 1, w, 1, c)
    this.fillRect(x, y + 1, 1, h - 2, c)
    this.fillRect(x + w - 1, y + 1, 1, h - 2, c)
  }
  circle(x: number, y: number, r: number, c: number, fill: boolean) {
    const reach = Math.min(r, this.w + this.h)
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const d = Math.hypot(i, j)
      if (fill ? d <= r + .3 : Math.abs(d - r) < .5) this.pixel(x + i, y + j, c)
    }
  }
  print(text: string) {
    for (const ch of text) {
      if (ch === '\n') {
        this.cx = 0
        this.cy += 8 * this.size
        continue
      }
      if (this.cx + 6 * this.size > this.w) {
        this.cx = 0
        this.cy += 8 * this.size
      }
      const code = ch.charCodeAt(0)
      for (let col = 0; col < 6; col++) {
        const bits = col === 5 || code < 32 || code > 126 ? 0 : columnOf(code, col)
        for (let row = 0; row < 8; row++) {
          const c = (bits >> row) & 1 ? this.color : this.background
          if (c !== null) this.fillRect(this.cx + col * this.size, this.cy + row * this.size, this.size, this.size, c)
        }
      }
      this.cx += 6 * this.size
    }
  }
}

export interface OledView {
  w: number
  h: number
  bits: Uint8Array
  /** Everything printed since the screen was last cleared, for screen readers and checks. */
  text: string
}

/** An SVG path covering every lit pixel, one unit per pixel. */
export function pixelPath({ w, h, bits }: Pick<OledView, 'w' | 'h' | 'bits'>) {
  let d = ''
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!bits[y * w + x]) continue
      let run = 1
      while (x + run < w && bits[y * w + x + run]) run++
      d += `M${x} ${y}h${run}v1h-${run}z`
      x += run
    }
  }
  return d
}
