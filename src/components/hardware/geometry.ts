// Shared geometry for drawing real-scale parts. 1 mm = 5 px, header pitch 2.54 mm.
export const MM = 5
export const PITCH = 2.54 * MM // 12.7 px

export interface Point {
  x: number
  y: number
}

// ---- Arduino Uno (68.6 × 53.4 mm board) ----
export const UNO_W = 68.6 * MM
export const UNO_H = 53.4 * MM

// Top header, left to right as printed on a real Uno.
export const UNO_TOP_LEFT = ['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'] as const
export const UNO_TOP_RIGHT = ['7', '~6', '~5', '4', '~3', '2', 'TX→1', 'RX←0'] as const
export const UNO_BOTTOM_POWER = ['', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND', 'VIN'] as const
export const UNO_BOTTOM_ANALOG = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'] as const

export const UNO_TOP_LEFT_X = 98
export const UNO_TOP_RIGHT_X = 232
export const UNO_BOTTOM_POWER_X = 136
export const UNO_BOTTOM_ANALOG_X = 254
export const UNO_TOP_Y = 10
export const UNO_BOTTOM_Y = UNO_H - 10

/** Centre of a header pin, in the board's own coordinates. Pin ids: 'D13', 'GND_TOP', '5V', 'A0' … */
export function unoPin(id: string): Point {
  const strip = (s: string) => s.replace('~', '').replace(/^TX→|^RX←/, '')
  const top = (labels: readonly string[], x0: number) => {
    const i = labels.findIndex((l) => (l === 'GND' ? id === 'GND_TOP' : `D${strip(l)}` === id || l === id))
    return i >= 0 ? { x: x0 + PITCH / 2 + i * PITCH, y: UNO_TOP_Y } : null
  }
  const bottom = (labels: readonly string[], x0: number) => {
    const i = labels.findIndex((l) => l === id || (id === 'GND' && l === 'GND'))
    return i >= 0 ? { x: x0 + PITCH / 2 + i * PITCH, y: UNO_BOTTOM_Y } : null
  }
  const p = top(UNO_TOP_LEFT, UNO_TOP_LEFT_X) ?? top(UNO_TOP_RIGHT, UNO_TOP_RIGHT_X) ?? bottom(UNO_BOTTOM_POWER, UNO_BOTTOM_POWER_X) ?? bottom(UNO_BOTTOM_ANALOG, UNO_BOTTOM_ANALOG_X)
  if (!p) throw new Error(`Unknown Uno pin ${id}`)
  return p
}

// ---- Half-size breadboard: 30 columns, rows a–j, two power rails per side ----
export const BB_COLS = 30
export const BB_MARGIN_X = 30
export const BB_W = BB_MARGIN_X * 2 + (BB_COLS - 1) * PITCH
export const BB_ROWS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'] as const
export type BbRow = (typeof BB_ROWS)[number]
export type RailId = 'top+' | 'top-' | 'bottom+' | 'bottom-'

const ROW_Y: Record<BbRow, number> = { a: 66, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0, h: 0, i: 0, j: 0 }
BB_ROWS.forEach((r, i) => {
  ROW_Y[r] = 66 + i * PITCH + (i >= 5 ? PITCH * 1.6 : 0)
})
export const RAIL_Y: Record<RailId, number> = { 'top-': 18, 'top+': 18 + PITCH, 'bottom+': ROW_Y.j + 34, 'bottom-': ROW_Y.j + 34 + PITCH }
export const BB_H = RAIL_Y['bottom-'] + 20
export const BB_CHANNEL_Y = (ROW_Y.e + ROW_Y.f) / 2

/** Centre of a terminal-strip hole. Columns are 1–30. */
export function bbHole(row: BbRow, col: number): Point {
  return { x: BB_MARGIN_X + (col - 1) * PITCH, y: ROW_Y[row] }
}

/** Rail holes come in groups of five with a gap; `n` counts holes from the left, 1-based. */
export function railHoleX(n: number) {
  const group = Math.floor((n - 1) / 5)
  return BB_MARGIN_X + PITCH * 1.5 + (n - 1) * PITCH + group * PITCH
}
export const RAIL_HOLES = 23 // fits a half-size board
export function bbRail(rail: RailId, n: number): Point {
  return { x: railHoleX(n), y: RAIL_Y[rail] }
}

/** Which holes are joined to this one under the board (for teaching). */
export function connectedTo(row: BbRow | RailId, col: number): { row: BbRow | RailId; col: number }[] {
  if (row in RAIL_Y) return Array.from({ length: RAIL_HOLES }, (_, i) => ({ row, col: i + 1 }))
  const top = BB_ROWS.indexOf(row as BbRow) < 5
  return BB_ROWS.filter((_, i) => (i < 5) === top).map((r) => ({ row: r, col }))
}

export function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y }
}

// ---- Raspberry Pi 4 Model B (85 × 56 mm board), 40-pin header along the top edge ----
export const PI_W = 85 * MM
export const PI_H = 56 * MM

/** What each physical header pin (1–40) is. GPIO pins use BCM numbers. */
export const PI_HEADER: string[] = [
  '3V3', '5V', 'GPIO2', '5V', 'GPIO3', 'GND', 'GPIO4', 'GPIO14', 'GND', 'GPIO15',
  'GPIO17', 'GPIO18', 'GPIO27', 'GND', 'GPIO22', 'GPIO23', '3V3', 'GPIO24', 'GPIO10', 'GND',
  'GPIO9', 'GPIO25', 'GPIO11', 'GPIO8', 'GND', 'GPIO7', 'GPIO0', 'GPIO1', 'GPIO5', 'GND',
  'GPIO6', 'GPIO12', 'GPIO13', 'GND', 'GPIO19', 'GPIO16', 'GPIO26', 'GPIO20', 'GND', 'GPIO21',
]

/** Centre of a header pin by physical number. Odd pins are on the inner row, pin 1 on the left. */
export function piPhysical(n: number): Point {
  const col = Math.floor((n - 1) / 2)
  return { x: (8.0 + col * 2.54) * MM, y: (n % 2 === 1 ? 4.77 : 2.23) * MM }
}

/** Centre of a header pin by id: 'GPIO17', 'GND', '3V3', '5V' (first of each), or 'P11' for physical pin 11. */
export function piPin(id: string): Point {
  const m = /^P(\d+)$/.exec(id)
  const n = m ? Number(m[1]) : PI_HEADER.indexOf(id) + 1
  if (n < 1 || n > 40) throw new Error(`Unknown Pi pin ${id}`)
  return piPhysical(n)
}
