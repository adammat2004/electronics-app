import { resistorBands } from './bands'
import type React from 'react'
import { PITCH, type Point } from './geometry'

/** A jumper wire drawn as a soft curve with plug ends. `sag` lifts the middle of the curve. */
export function Wire({ from, to, color, sag = -40, title }: { from: Point; to: Point; color: string; sag?: number; title?: string }) {
  const my = Math.min(from.y, to.y) + sag
  const d = `M${from.x} ${from.y} C${from.x} ${my}, ${to.x} ${my}, ${to.x} ${to.y}`
  return (
    <g>
      {title && <title>{title}</title>}
      <path d={d} fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="6" strokeLinecap="round" transform="translate(2 3)" />
      <path d={d} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.4" strokeLinecap="round" transform="translate(-1 -1)" />
      {[from, to].map((p, i) => (
        <g key={i}>
          <rect x={p.x - 3.5} y={p.y - 3.5} width="7" height="7" rx="1" fill="#2B2B2B" />
          <rect x={p.x - 1.5} y={p.y - 1.5} width="3" height="3" fill="#C8CCD2" />
        </g>
      ))}
    </g>
  )
}

/** Through-hole resistor lying flat across two breadboard holes on the same row. */
export function Resistor({ from, to, ohms }: { from: Point; to: Point; ohms: number }) {
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
  const body = 32
  const start = (len - body) / 2
  const bands = resistorBands(ohms)
  return (
    <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
      <title>{ohms} Ω resistor</title>
      <line x1="0" y1="0" x2={len} y2="0" stroke="#A9AEB5" strokeWidth="2.2" strokeLinecap="round" />
      <rect x={start + 1.5} y="-4" width={body} height="12" rx="5" fill="#000" opacity="0.15" />
      <rect x={start} y="-6" width={body} height="12" rx="5.5" fill="#D9BB8C" />
      <rect x={start} y="-6" width={body} height="4" rx="2" fill="#fff" opacity="0.25" />
      {bands.map((c, i) => (
        <rect key={i} x={start + 6 + i * 5.4 + (i === 3 ? 3 : 0)} y="-6" width="3" height="12" fill={c} />
      ))}
      {[0, len].map((lx) => <circle key={lx} cx={lx} cy="0" r="2" fill="#8A9099" />)}
    </g>
  )
}

/** 5 mm LED seen from above. Anode (long leg) first; the flat edge marks the cathode. */
export function Led({ anode, cathode, color = '#FF3B30', brightness = 0 }: { anode: Point; cathode: Point; color?: string; brightness?: number }) {
  const cx = (anode.x + cathode.x) / 2
  const cy = (anode.y + cathode.y) / 2 - 18
  const id = `led-${Math.round(cx)}-${Math.round(cy)}`
  return (
    <g>
      <title>LED (long leg +, short leg −)</title>
      <defs>
        <radialGradient id={`${id}-dome`} cx="0.38" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity={0.55 + brightness * 0.45} />
          <stop offset="0.35" stopColor={color} stopOpacity={0.55 + brightness * 0.45} />
          <stop offset="1" stopColor={color} stopOpacity="0.95" />
        </radialGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={color} stopOpacity="0.75" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* legs bending down into the holes */}
      <path d={`M${anode.x} ${anode.y} V${cy + 6}`} stroke="#A9AEB5" strokeWidth="2" />
      <path d={`M${cathode.x} ${cathode.y} V${cy + 6}`} stroke="#A9AEB5" strokeWidth="2" />
      {[anode, cathode].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="2" fill="#8A9099" />)}
      {brightness > 0 && <circle cx={cx} cy={cy} r={22 + brightness * 26} fill={`url(#${id}-glow)`} opacity={brightness} style={{ pointerEvents: 'none' }} />}
      <circle cx={cx + 1} cy={cy + 2} r="12.5" fill="#000" opacity="0.18" />
      {/* rim with a flat on the cathode side */}
      <path d={`M${cx + 9} ${cy - 9.7} A13 13 0 1 0 ${cx + 9} ${cy + 9.7} Z`} fill={color} opacity="0.9" />
      <circle cx={cx} cy={cy} r="10.5" fill={`url(#${id}-dome)`} />
      {/* unlit LEDs look darker and duller */}
      <circle cx={cx} cy={cy} r="13" fill="#1A0F0E" opacity={0.5 * (1 - brightness)} />
      <ellipse cx={cx - 3.5} cy={cy - 4} rx="3.2" ry="2.2" fill="#fff" opacity="0.55" />
    </g>
  )
}

/**
 * 6 mm tactile push button straddling the breadboard channel. Legs sit in
 * e/f of two columns; pressing joins the left column to the right one.
 */
export function PushButton({ topLeft, topRight, bottomLeft, bottomRight, pressed, onPress }: { topLeft: Point; topRight: Point; bottomLeft: Point; bottomRight: Point; pressed: boolean; onPress?: (down: boolean) => void }) {
  const cx = (topLeft.x + topRight.x) / 2
  const cy = (topLeft.y + bottomLeft.y) / 2
  const handlers = onPress
    ? {
        onPointerDown: (e: React.PointerEvent) => {
          ;(e.target as Element).setPointerCapture?.(e.pointerId)
          onPress(true)
        },
        onPointerUp: () => onPress(false),
        onPointerCancel: () => onPress(false),
        style: { cursor: 'pointer' },
      }
    : {}
  return (
    <g {...handlers}>
      <title>Push button: press to connect its left and right legs</title>
      {[topLeft, topRight, bottomLeft, bottomRight].map((p, i) => (
        <g key={i}>
          <path d={`M${p.x} ${p.y} L${p.x + (p.x < cx ? 6 : -6)} ${p.y + (p.y < cy ? 6 : -6)}`} stroke="#A9AEB5" strokeWidth="2.4" />
          <circle cx={p.x} cy={p.y} r="2" fill="#8A9099" />
        </g>
      ))}
      <rect x={cx - 17} y={cy - 17} width="34" height="34" rx="3" fill="#000" opacity="0.2" transform="translate(2 3)" />
      <rect x={cx - 17} y={cy - 17} width="34" height="34" rx="3" fill="#C9CDD3" stroke="#8A9099" />
      <rect x={cx - 14} y={cy - 14} width="28" height="28" rx="2" fill="#2A2C30" />
      <circle cx={cx} cy={cy + (pressed ? 1 : 0)} r={pressed ? 9 : 10} fill={pressed ? '#1C1D20' : '#3A3D43'} stroke="#111" />
      {!pressed && <ellipse cx={cx - 3} cy={cy - 4} rx="4" ry="2.5" fill="#fff" opacity="0.18" />}
    </g>
  )
}

/**
 * A TO-92 package (transistor, TMP36…) standing in three holes, seen from above.
 * Legs are given left to right on screen. `flipped` means the flat face points away from you.
 */
function To92({ legs, flipped, fill, label, title }: { legs: Point[]; flipped: boolean; fill: string; label: string; title: string }) {
  const mid = legs[1]
  const cx = mid.x
  const r = 12
  const top = mid.y - 22
  const bottom = mid.y - 10
  const shape = (dx: number, dy: number) =>
    flipped
      ? `M${cx - r + dx} ${top + dy} H${cx + r + dx} A${r} ${r} 0 0 1 ${cx - r + dx} ${top + dy} Z`
      : `M${cx - r + dx} ${bottom + dy} H${cx + r + dx} A${r} ${r} 0 0 0 ${cx - r + dx} ${bottom + dy} Z`
  return (
    <g>
      <title>{title}</title>
      {legs.map((p, i) => (
        <g key={i}>
          <path d={`M${p.x} ${p.y} L${cx + (i - 1) * 7} ${bottom}`} stroke="#A9AEB5" strokeWidth="2" />
          <circle cx={p.x} cy={p.y} r="2" fill="#8A9099" />
        </g>
      ))}
      <path d={shape(1.5, 3)} fill="#000" opacity="0.2" />
      <path d={shape(0, 0)} fill={fill} stroke="#0E0F11" />
      <path d={`M${cx - r + 3} ${flipped ? top + 1.5 : bottom - 1.5} H${cx + r - 3}`} stroke="#4A4E57" strokeWidth="1.4" />
      <text x={cx} y={flipped ? top + 8 : bottom - 4} fontSize="5" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill="#D9DCE1" textAnchor="middle" letterSpacing={label.length < 6 ? 1.6 : 0}>{label}</text>
    </g>
  )
}

/** TO-92 NPN transistor (e.g. PN2222): emitter, base, collector, left to right with the flat face towards you. */
export function Transistor({ e, b, c }: { e: Point; b: Point; c: Point }) {
  const flipped = e.x > c.x
  return <To92 legs={flipped ? [c, b, e] : [e, b, c]} flipped={flipped} fill="#23252A" label={flipped ? 'C B E' : 'E B C'} title={`NPN transistor: E, B, C from left to right with the flat side facing you${flipped ? ' (this one is turned round)' : ''}`} />
}

/** TMP36 temperature sensor: same TO-92 package. Legs: +V, Vout, GND with the flat side facing you. */
export function Tmp36({ vs, out, gnd }: { vs: Point; out: Point; gnd: Point }) {
  const flipped = vs.x > gnd.x
  return <To92 legs={flipped ? [gnd, out, vs] : [vs, out, gnd]} flipped={flipped} fill="#2A2C31" label="TMP36" title={`TMP36 temperature sensor: +V, Vout, GND from left to right with the flat side facing you${flipped ? ' (this one is turned round)' : ''}`} />
}

/** Light-dependent resistor (photoresistor): a small disc with a wiggly track. `light` 0–1 tints it. */
export function Photoresistor({ a, b, light = 0.5 }: { a: Point; b: Point; light?: number }) {
  const cx = (a.x + b.x) / 2
  const cy = (a.y + b.y) / 2 - 16
  const track = Array.from({ length: 6 }, (_, i) => `${i === 0 ? 'M' : 'L'}${cx - 6 + (i % 2) * 12} ${cy - 6 + i * 2.4}`).join(' ')
  return (
    <g>
      <title>Light sensor (photoresistor): its resistance drops as light gets brighter</title>
      {[a, b].map((p, i) => (
        <g key={i}>
          <path d={`M${p.x} ${p.y} L${cx + (i ? 3 : -3)} ${cy + 6}`} stroke="#A9AEB5" strokeWidth="2" />
          <circle cx={p.x} cy={p.y} r="2" fill="#8A9099" />
        </g>
      ))}
      {light > 0.05 && <circle cx={cx} cy={cy} r={14 + light * 10} fill="#FFE27A" opacity={0.15 + light * 0.35} style={{ pointerEvents: 'none' }} />}
      <circle cx={cx + 1} cy={cy + 2} r="10" fill="#000" opacity="0.18" />
      <circle cx={cx} cy={cy} r="10" fill="#E9E2CF" stroke="#B9AE8E" />
      <path d={track} fill="none" stroke="#C0612B" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx={cx} cy={cy} r="10" fill="#fff" opacity="0.15" />
    </g>
  )
}

/**
 * Rotary potentiometer with three legs in a row (end, wiper, end).
 * `value` 0–1 turns the knob from fully left to fully right.
 */
export function Potentiometer({ a: a0, w, b: b0, value: v0 = 0.5 }: { a: Point; w: Point; b: Point; value?: number }) {
  // Turned round, the same knob position reads the other way.
  const flipped = a0.x > b0.x
  const [a, b, value] = flipped ? [b0, a0, 1 - v0] : [a0, b0, v0]
  const cx = w.x
  const cy = w.y - 24
  const angle = -135 + value * 270
  return (
    <g>
      <title>Potentiometer: turning the knob slides the middle leg between the two ends</title>
      {[a, w, b].map((p, i) => (
        <g key={i}>
          <path d={`M${p.x} ${p.y} L${cx + (i - 1) * 9} ${cy + 12}`} stroke="#A9AEB5" strokeWidth="2.2" />
          <circle cx={p.x} cy={p.y} r="2" fill="#8A9099" />
        </g>
      ))}
      <rect x={cx - 16} y={cy - 14} width="32" height="28" rx="3" fill="#000" opacity="0.2" transform="translate(2 3)" />
      <rect x={cx - 16} y={cy - 14} width="32" height="28" rx="3" fill="#2E66C7" stroke="#1E4B98" />
      <circle cx={cx} cy={cy} r="11" fill="#E8EAED" stroke="#9AA1AA" />
      <circle cx={cx} cy={cy} r="8" fill="#D2D6DC" />
      <g transform={`rotate(${angle} ${cx} ${cy})`}>
        <rect x={cx - 1.6} y={cy - 10} width="3.2" height="9" rx="1.2" fill="#2A2C31" />
      </g>
    </g>
  )
}

/** 1N4001-style rectifier diode lying across two holes. The silver band marks the cathode (−). */
export function Diode({ anode, cathode }: { anode: Point; cathode: Point }) {
  const len = Math.hypot(cathode.x - anode.x, cathode.y - anode.y)
  const angle = (Math.atan2(cathode.y - anode.y, cathode.x - anode.x) * 180) / Math.PI
  const body = 26
  const start = (len - body) / 2
  return (
    <g transform={`translate(${anode.x} ${anode.y}) rotate(${angle})`}>
      <title>Diode: current flows from the plain end (anode) to the striped end (cathode)</title>
      <line x1="0" y1="0" x2={len} y2="0" stroke="#A9AEB5" strokeWidth="2" strokeLinecap="round" />
      <rect x={start + 1.5} y="-3.5" width={body} height="11" rx="3" fill="#000" opacity="0.15" />
      <rect x={start} y="-5.5" width={body} height="11" rx="3" fill="#1E1F22" />
      <rect x={start + body - 6} y="-5.5" width="3.6" height="11" fill="#C9CDD3" />
      <rect x={start} y="-5.5" width={body} height="3" rx="1.5" fill="#fff" opacity="0.12" />
      {[0, len].map((lx) => <circle key={lx} cx={lx} cy="0" r="2" fill="#8A9099" />)}
    </g>
  )
}

/** A flexible lead from a breadboard hole to a part's body sitting on the desk. */
export function Lead({ from, to, color, fromLeft = false }: { from: Point; to: Point; color: string; fromLeft?: boolean }) {
  const c2 = fromLeft ? `${to.x - 70} ${to.y}` : `${to.x} ${to.y - 50}`
  const d = `M${from.x} ${from.y} C${from.x} ${from.y + 40}, ${c2}, ${to.x} ${to.y}`
  return (
    <g>
      <path d={d} fill="none" stroke="#000" strokeOpacity="0.15" strokeWidth="4" transform="translate(1.5 2)" />
      <path d={d} fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
      <rect x={from.x - 3.5} y={from.y - 3.5} width="7" height="7" rx="1" fill="#2B2B2B" />
      <rect x={from.x - 1.5} y={from.y - 1.5} width="3" height="3" fill="#C8CCD2" />
    </g>
  )
}

/**
 * SG90 micro servo on the desk at `body`, with its three-wire lead plugged
 * into the breadboard: brown GND, red +5 V, orange signal. `angle` 0–180 turns the horn.
 */
export function Servo({ gnd, vcc, sig, body, angle = 90 }: { gnd: Point; vcc: Point; sig: Point; body: Point; angle?: number }) {
  const { x, y } = body
  const shaft = { x: x - 30, y }
  const a = (angle - 90) * -1 // 90° points up
  return (
    <g>
      <title>Micro servo: brown wire GND, red +5 V, orange signal. The horn is at {Math.round(angle)} degrees.</title>
      <Lead from={gnd} to={{ x: x + 40, y: y - 10 }} color="#7A4A21" />
      <Lead from={vcc} to={{ x: x + 44, y: y - 10 }} color="#D93A30" />
      <Lead from={sig} to={{ x: x + 48, y: y - 10 }} color="#F08A24" />
      <rect x={x - 82} y={y - 14} width="164" height="28" rx="3" fill="#000" opacity="0.15" transform="translate(2 3)" />
      <rect x={x - 82} y={y - 14} width="164" height="28" rx="3" fill="#2D6BD6" />
      <circle cx={x - 72} cy={y} r="4" fill="#ECEAE3" />
      <circle cx={x + 72} cy={y} r="4" fill="#ECEAE3" />
      <rect x={x - 58} y={y - 30} width="116" height="60" rx="5" fill="#3A7BE6" stroke="#2556AD" />
      <text x={x + 18} y={y + 20} fontSize="8" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill="#DCE8FB" textAnchor="middle">SG90</text>
      <circle cx={shaft.x} cy={shaft.y} r="14" fill="#2F65BF" />
      <g transform={`rotate(${a} ${shaft.x} ${shaft.y})`}>
        <path d={`M${shaft.x - 6} ${shaft.y} L${shaft.x - 3} ${shaft.y - 46} Q${shaft.x} ${shaft.y - 52} ${shaft.x + 3} ${shaft.y - 46} L${shaft.x + 6} ${shaft.y} Z`} fill="#F4F4F2" stroke="#C9C9C4" />
        {[14, 24, 34].map((d) => <circle key={d} cx={shaft.x} cy={shaft.y - d} r="1.4" fill="#BDBDB7" />)}
      </g>
      <circle cx={shaft.x} cy={shaft.y} r="7.5" fill="#F4F4F2" stroke="#C9C9C4" />
      <circle cx={shaft.x} cy={shaft.y} r="2.2" fill="#8A9099" />
    </g>
  )
}

/** Small DC hobby motor with a fan blade, on the desk at `body`. `speed` 0–1 sets how fast it spins. */
export function DcMotor({ a, b, body, speed = 0 }: { a: Point; b: Point; body: Point; speed?: number }) {
  const { x, y } = body
  const spinning = speed > 0.05
  // Faster speed → shorter animation period.
  const period = spinning ? Math.max(0.08, 0.6 - speed * 0.5) : 0
  return (
    <g>
      <title>DC motor with a fan blade{spinning ? `, spinning at ${Math.round(speed * 100)}%` : ', stopped'}</title>
      <Lead from={a} to={{ x: x + 40, y: y - 8 }} color="#D93A30" />
      <Lead from={b} to={{ x: x + 40, y: y + 8 }} color="#2B2D31" />
      <rect x={x - 40} y={y - 26} width="84" height="52" rx="10" fill="#000" opacity="0.15" transform="translate(2 3)" />
      <rect x={x - 40} y={y - 26} width="84" height="52" rx="10" fill="#C3C8CE" stroke="#8E949B" />
      <rect x={x - 40} y={y - 26} width="84" height="12" rx="6" fill="#fff" opacity="0.35" />
      <rect x={x + 34} y={y - 15} width="10" height="30" rx="2" fill="#E8E1CF" stroke="#B9AE8E" />
      <rect x={x - 52} y={y - 3} width="14" height="6" fill="#9AA1A8" />
      <g transform={`translate(${x - 58} ${y})`}>
        <g className={spinning ? 'spin' : undefined} style={spinning ? { animationDuration: `${period}s` } : undefined}>
          <circle r="21" fill="none" />
          {[0, 120, 240].map((r) => (
            <ellipse key={r} cx="0" cy="-20" rx="8" ry="20" fill="#E5484D" opacity={spinning ? 0.55 : 0.95} transform={`rotate(${r})`} />
          ))}
          <circle r="5" fill="#B6302F" />
        </g>
      </g>
    </g>
  )
}

/**
 * GY-BME280 breakout (temperature, humidity, pressure) standing in four holes
 * side by side: VIN, GND, SCL, SDA. Its purple board is drawn tilted up behind the pins.
 */
export function Bme280({ vin, gnd, scl, sda }: { vin: Point; gnd: Point; scl: Point; sda: Point }) {
  const legs = [vin, gnd, scl, sda]
  const names = ['VIN', 'GND', 'SCL', 'SDA']
  const x0 = Math.min(vin.x, sda.x) - 10
  const x1 = Math.max(vin.x, sda.x) + 10
  const y = vin.y
  const top = y - 40
  return (
    <g>
      <title>BME280 sensor board: VIN, GND, SCL and SDA pins</title>
      <rect x={x0} y={top} width={x1 - x0} height={y - top + 6} rx="3" fill="#000" opacity="0.18" transform="translate(2 3)" />
      <rect x={x0} y={top} width={x1 - x0} height={y - top + 6} rx="3" fill="#6E3FA8" stroke="#4E2A7C" />
      <rect x={x0 + 6} y={top + 5} width="12.5" height="12.5" rx="1.2" fill="#C9CCD1" stroke="#8E949B" />
      <circle cx={x0 + 9.5} cy={top + 8.5} r="1.1" fill="#4A4F57" />
      <text x={x0 + 22} y={top + 14} fontSize="6" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill="#EDE3FA">BME280</text>
      <circle cx={x1 - 7} cy={top + 10} r="3.4" fill="#ECEAE3" stroke="#C9A64A" strokeWidth="1.2" />
      {legs.map((p, i) => (
        <g key={names[i]}>
          <text x={p.x} y={y - 10} fontSize="4.6" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill="#F3ECFC" textAnchor="middle">{names[i]}</text>
          <circle cx={p.x} cy={y - 1} r="3.4" fill="#D9B44A" />
          <rect x={p.x - 1.6} y={y - 2.6} width="3.2" height="3.2" fill="#2B2B2B" />
        </g>
      ))}
    </g>
  )
}

/**
 * 16×2 character LCD with an I2C backpack, lying on the desk at `body`. Its four
 * leads (GND, VCC, SDA, SCL) plug into the breadboard. `lines` is the text shown.
 */
export function Lcd1602({ gnd, vcc, sda, scl, body, lines, backlight = false }: { gnd: Point; vcc: Point; sda: Point; scl: Point; body: Point; lines?: string[]; backlight?: boolean }) {
  const { x, y } = body
  const W = 400
  const H = 180
  const left = x - W / 2
  const pinY = (i: number) => y - 26 + i * PITCH
  const leads: [Point, string, string][] = [[gnd, '#2B2D31', 'GND'], [vcc, '#E5484D', 'VCC'], [sda, '#2F6FD0', 'SDA'], [scl, '#F0B90B', 'SCL']]
  const cellW = 14.75
  const cellH = 27.75
  const pitchX = 17.75
  const pitchY = 29.75
  const gx = x - (16 * pitchX) / 2 + 8
  const gy = y - pitchY
  const text = lines ?? ['', '']
  return (
    <g>
      <title>16×2 LCD screen with I2C backpack{lines ? `, showing "${text.map((l) => l.trimEnd()).join(' / ')}"` : ''}</title>
      <rect x={left} y={y - H / 2} width={W} height={H} rx="4" fill="#000" opacity="0.16" transform="translate(3 4)" />
      <rect x={left} y={y - H / 2} width={W} height={H} rx="4" fill="#1F7A4A" stroke="#155A36" />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => (
        <circle key={`${sx}${sy}`} cx={x + sx * (W / 2 - 12)} cy={y + sy * (H / 2 - 12)} r="7" fill="#ECEAE3" stroke="#C9A64A" strokeWidth="2" />
      ))}
      <rect x={x - 177} y={y - 60} width="362" height="120" rx="3" fill="#15171A" />
      <rect x={x - 161} y={y - 38} width="330" height="76" rx="2" fill={backlight ? '#3B6BF0' : '#1C2C66'} />
      {backlight && <rect x={x - 161} y={y - 38} width="330" height="76" rx="2" fill="#9DB8FF" opacity="0.18" />}
      {[0, 1].map((r) =>
        Array.from({ length: 16 }, (_, c) => {
          const ch = (text[r] ?? '')[c] ?? ' '
          const cx = gx + c * pitchX
          const cy = gy + r * pitchY
          return (
            <g key={`${r}-${c}`}>
              <rect x={cx} y={cy} width={cellW} height={cellH} fill={backlight ? '#4A78F5' : '#22346F'} opacity="0.75" />
              {ch !== ' ' && (
                <text x={cx + cellW / 2} y={cy + cellH - 6} fontSize="24" fontWeight="700" fontFamily="'Courier New', Courier, monospace" fill={backlight ? '#F2F6FF' : '#6F86C8'} textAnchor="middle">{ch}</text>
              )}
            </g>
          )
        }),
      )}
      <rect x={left - 8} y={pinY(0) - 6} width="10" height={PITCH * 3 + 12} rx="1" fill="#1E1E1E" />
      {leads.map(([from, color, name], i) => (
        <g key={name}>
          <text x={left + 6} y={pinY(i) + 3} fontSize="7" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill="#E4F3EA">{name}</text>
          <Lead from={from} to={{ x: left - 14, y: pinY(i) }} color={color} fromLeft />
          <rect x={left - 16} y={pinY(i) - 1.2} width="12" height="2.4" fill="#D9B44A" />
        </g>
      ))}
    </g>
  )
}

/** 12 mm piezo buzzer seen from above: + leg first. Rings pulse while it sounds. */
export function Piezo({ plus, minus, sounding = false }: { plus: Point; minus: Point; sounding?: boolean }) {
  const cx = (plus.x + minus.x) / 2
  const cy = (plus.y + minus.y) / 2
  return (
    <g>
      <title>Piezo buzzer (+ leg to the pin, − leg to GND){sounding ? ': beeping' : ''}</title>
      {[plus, minus].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="2" fill="#8A9099" />)}
      {sounding && [0, 1].map((i) => (
        <circle key={i} cx={cx} cy={cy} r="34" fill="none" stroke="#0b37c4" strokeWidth="2" opacity="0.6">
          <animate attributeName="r" from="32" to="54" dur="0.8s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" from="0.6" to="0" dur="0.8s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <circle cx={cx + 2} cy={cy + 3} r="30" fill="#000" opacity="0.2" />
      <circle cx={cx} cy={cy} r="30" fill="#232427" />
      <circle cx={cx} cy={cy} r="29" fill="none" stroke="#45474C" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r="6" fill="#0E0F10" />
      <circle cx={cx} cy={cy} r="12" fill="none" stroke="#323438" strokeWidth="1" />
      <text x={cx - 18} y={cy - 12} fontSize="11" fontWeight="700" fill="#C9CDD3" fontFamily="Figtree Variable, sans-serif">+</text>
      <ellipse cx={cx - 10} cy={cy - 14} rx="10" ry="5" fill="#fff" opacity="0.08" />
    </g>
  )
}

const SEGMENTS: Record<string, string> = {
  a: 'M-11 -33 L11 -33 L14 -30 L11 -27 L-11 -27 L-14 -30 Z',
  b: 'M15 -29 L18 -26 L17 -3 L14 0 L11 -3 L12 -26 Z',
  c: 'M14 2 L17 5 L16 27 L13 30 L10 27 L11 5 Z',
  d: 'M-13 30 L9 30 L12 33 L9 36 L-13 36 L-16 33 Z',
  e: 'M-15 2 L-12 5 L-13 27 L-16 30 L-19 27 L-18 5 Z',
  f: 'M-14 -29 L-11 -26 L-12 -3 L-15 0 L-18 -3 L-17 -26 Z',
  g: 'M-12 -2 L10 -2 L13 1 L10 4 L-12 4 L-15 1 Z',
}

/**
 * A 0.56" common-cathode 7-segment display straddling the channel. Five pins on
 * top (g, f, COM, a, b) and five underneath (e, d, COM, c, dp), as on a 5161AS.
 * `lit` lists the segments a–g that are on.
 */
export function SevenSegment({ top, bottom, lit, color = '#FF3B30' }: { top: Point[]; bottom: Point[]; lit: boolean[]; color?: string }) {
  const cx = (top[0].x + top[4].x) / 2
  const cy = (top[0].y + bottom[0].y) / 2
  const w = top[4].x - top[0].x + 22
  const h = bottom[0].y - top[0].y + 10
  const on = lit.map(Boolean)
  return (
    <g>
      <title>{`7-segment display. Lit segments: ${'abcdefg'.split('').filter((_, i) => on[i]).join(', ') || 'none'}`}</title>
      {[...top, ...bottom].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="2" fill="#8A9099" />)}
      <rect x={cx - w / 2 + 2} y={cy - h / 2 + 3} width={w} height={h} rx="3" fill="#000" opacity="0.2" />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx="3" fill="#1D1E21" stroke="#3A3C41" />
      <g transform={`translate(${cx} ${cy}) skewX(-8) scale(${Math.min(1.25, (h - 10) / 76)})`}>
        {'abcdefg'.split('').map((s, i) => (
          <path key={s} d={SEGMENTS[s]} fill={on[i] ? color : '#3B2A2A'} style={on[i] ? { filter: `drop-shadow(0 0 4px ${color})` } : undefined} />
        ))}
        <circle cx="22" cy="34" r="3" fill="#3B2A2A" />
      </g>
    </g>
  )
}

/**
 * A 74HC595 shift register in a 16-pin DIP straddling the channel, notch on the
 * left. `top` holds pins 16 → 9 left to right, `bottom` pins 1 → 8.
 */
export function ShiftRegister({ top, bottom }: { top: Point[]; bottom: Point[] }) {
  const x0 = top[0].x - 8
  const x1 = top[7].x + 8
  const y0 = top[0].y + 6
  const y1 = bottom[0].y - 6
  const cy = (y0 + y1) / 2
  return (
    <g>
      <title>74HC595 shift register. Top, left to right: VCC, Q0, DS, OE, ST_CP (latch), SH_CP (clock), MR, Q7′. Bottom: Q1–Q7, GND.</title>
      {[...top, ...bottom].map((p, i) => (
        <g key={i}>
          <rect x={p.x - 2.5} y={Math.min(p.y, i < 8 ? y0 : y1) - (i < 8 ? 0 : 0)} width="5" height={Math.abs((i < 8 ? y0 : y1) - p.y)} fill="#B8BCC2" />
          <circle cx={p.x} cy={p.y} r="2" fill="#8A9099" />
        </g>
      ))}
      <rect x={x0 + 2} y={y0 + 3} width={x1 - x0} height={y1 - y0} rx="2" fill="#000" opacity="0.22" />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx="2" fill="#26272B" />
      <rect x={x0} y={y0} width={x1 - x0} height="3" fill="#fff" opacity="0.06" />
      <path d={`M${x0} ${cy - 6} A6 6 0 0 1 ${x0} ${cy + 6}`} fill="#121316" />
      <circle cx={x0 + 9} cy={y1 - 7} r="2.4" fill="#121316" />
      <text x={(x0 + x1) / 2} y={cy + 4} textAnchor="middle" fontSize="10" fontWeight="600" fill="#C9CDD3" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.5">74HC595</text>
    </g>
  )
}
