import { PITCH, type Point } from './geometry'

export const MODULE_COLORS = { RED: '#D93A30', BLACK: '#2B2D31', BLUE: '#2F6FD0', YELLOW: '#F0B90B', GREEN: '#3A9A47' }

/** Drawn about twice its real size so its pixels can be read. */
export const OLED_SIZE = { w: 330, h: 214 }

export const ULN = { w: 160, h: 150 }
export const ulnPin = (at: Point, n: number): Point => ({ x: at.x + 9, y: at.y + 28 + n * 18 })

export const ESP = { w: 262, h: 142 }
/** The two header rows of a common 30-pin ESP32 board, left to right with the USB socket on the left. */
export const ESP_TOP = ['VIN', 'GND', '13', '12', '14', '27', '26', '25', '33', '32', '35', '34', 'VN', 'VP', 'EN']
export const ESP_BOTTOM = ['3V3', 'GND', '15', '2', '4', '16', '17', '5', '18', '19', '21', 'RX', 'TX', '22', '23']
export function espPin(at: Point, id: string, row: 'top' | 'bottom' = 'top'): Point {
  const i = (row === 'top' ? ESP_TOP : ESP_BOTTOM).indexOf(id)
  if (i < 0) throw new Error(`Unknown ESP32 pin ${id}`)
  return { x: at.x + 42 + i * PITCH, y: at.y + (row === 'top' ? 9 : ESP.h - 9) }
}
