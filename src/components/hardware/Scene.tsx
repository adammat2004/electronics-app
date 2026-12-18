import type { ReactNode } from 'react'
import ArduinoUno from './ArduinoUno'
import Breadboard from './Breadboard'
import { Wire } from './Parts'
import { add, bbRail } from './geometry'
import { UNO, BB, scene, W, H, DESK_H, LCD_DESK_H } from './unoLayout'

/** Arduino Uno next to a breadboard, with GND already wired to the top − rail. */
export default function Scene({ label, ledL, children, desk = false }: { label: string; ledL: boolean; children: ReactNode; desk?: boolean | 'lcd' }) {
  const h = H + (desk === 'lcd' ? LCD_DESK_H : desk ? DESK_H : 0)
  return (
    <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label} style={{ width: '100%', height: 'auto', borderRadius: 10, display: 'block' }}>
      <ArduinoUno x={UNO.x} y={UNO.y} ledL={ledL} />
      <Breadboard x={BB.x} y={BB.y} />
      {children}
      <Wire from={scene.pin('GND_TOP')} to={add(BB, bbRail('top-', 1))} color="#2B2D31" sag={-62} title="Black wire: GND to the ground (−) rail" />
    </svg>
  )
}
