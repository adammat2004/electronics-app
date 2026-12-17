import type React from 'react'
import type { Point } from './geometry'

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

const BAND: Record<number, string> = { 0: '#1A1A1A', 1: '#7A4A21', 2: '#D3352B', 3: '#F08A24', 4: '#F2D32E', 5: '#3A9A47', 6: '#2E62C9', 7: '#8A4FC2', 8: '#8B8F95', 9: '#F6F6F6' }

/** Colour bands for a resistor value (4-band, 5% gold tolerance). */
export function resistorBands(ohms: number): string[] {
  const exp = Math.max(0, Math.floor(Math.log10(ohms)) - 1)
  const sig = Math.round(ohms / 10 ** exp)
  const d1 = Math.floor(sig / 10)
  const d2 = sig % 10
  return [BAND[d1], BAND[d2], BAND[exp], '#C9A227']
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
 * TO-92 NPN transistor (e.g. PN2222) standing in three holes side by side,
 * seen from above with its flat face towards you. Legs: emitter, base, collector.
 */
export function Transistor({ e, b, c }: { e: Point; b: Point; c: Point }) {
  const cx = b.x
  const flatY = b.y - 10
  const r = 12
  return (
    <g>
      <title>NPN transistor: E, B, C from left to right with the flat side facing you</title>
      {[e, b, c].map((p, i) => (
        <g key={i}>
          <path d={`M${p.x} ${p.y} L${cx + (i - 1) * 7} ${flatY}`} stroke="#A9AEB5" strokeWidth="2" />
          <circle cx={p.x} cy={p.y} r="2" fill="#8A9099" />
        </g>
      ))}
      <path d={`M${cx - r + 1.5} ${flatY + 3} H${cx + r + 1.5} A${r} ${r} 0 0 0 ${cx - r + 1.5} ${flatY + 3} Z`} fill="#000" opacity="0.2" />
      <path d={`M${cx - r} ${flatY} H${cx + r} A${r} ${r} 0 0 0 ${cx - r} ${flatY} Z`} fill="#23252A" stroke="#0E0F11" />
      <path d={`M${cx - r + 3} ${flatY - 1.5} H${cx + r - 3}`} stroke="#4A4E57" strokeWidth="1.4" />
      <ellipse cx={cx - 4} cy={flatY - 7} rx="4" ry="2" fill="#fff" opacity="0.14" />
      <text x={cx} y={flatY - 4} fontSize="5.2" fontFamily="Inter, Arial, sans-serif" fill="#C9CDD3" textAnchor="middle" letterSpacing="1.6">E B C</text>
    </g>
  )
}

/** TMP36 temperature sensor: same TO-92 package as a transistor. Legs: +V, Vout, GND (flat side facing you). */
export function Tmp36({ vs, out, gnd }: { vs: Point; out: Point; gnd: Point }) {
  const cx = out.x
  const flatY = out.y - 10
  const r = 12
  return (
    <g>
      <title>TMP36 temperature sensor: +V, Vout, GND from left to right with the flat side facing you</title>
      {[vs, out, gnd].map((p, i) => (
        <g key={i}>
          <path d={`M${p.x} ${p.y} L${cx + (i - 1) * 7} ${flatY}`} stroke="#A9AEB5" strokeWidth="2" />
          <circle cx={p.x} cy={p.y} r="2" fill="#8A9099" />
        </g>
      ))}
      <path d={`M${cx - r + 1.5} ${flatY + 3} H${cx + r + 1.5} A${r} ${r} 0 0 0 ${cx - r + 1.5} ${flatY + 3} Z`} fill="#000" opacity="0.2" />
      <path d={`M${cx - r} ${flatY} H${cx + r} A${r} ${r} 0 0 0 ${cx - r} ${flatY} Z`} fill="#2A2C31" stroke="#0E0F11" />
      <text x={cx} y={flatY - 3.5} fontSize="5" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill="#E8EAED" textAnchor="middle">TMP36</text>
    </g>
  )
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
export function Potentiometer({ a, w, b, value = 0.5 }: { a: Point; w: Point; b: Point; value?: number }) {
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
