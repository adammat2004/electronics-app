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
          <stop offset="1" stopColor={brightness > 0 ? color : '#7A1F1A'} stopOpacity="0.95" />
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
      <path d={`M${cx + 9} ${cy - 9.7} A13 13 0 1 0 ${cx + 9} ${cy + 9.7} Z`} fill={brightness > 0 ? color : '#8E2A23'} opacity="0.9" />
      <circle cx={cx} cy={cy} r="10.5" fill={`url(#${id}-dome)`} />
      <ellipse cx={cx - 3.5} cy={cy - 4} rx="3.2" ry="2.2" fill="#fff" opacity="0.55" />
    </g>
  )
}
