import type { ReactNode } from 'react'

export interface Line { label: string; color: string; points: [number, number][]; dash?: boolean }
type Tick = readonly [value: number, text: string]

const W = 480, H = 236, L = 48, R = 466, T = 14, B = 200

/** A graph sized so that its labels stay readable on a phone. The key sits underneath as normal text. */
export default function Plot({ lines, x, y, xTicks, yTicks, label, children }: {
  lines: Line[]
  x: readonly [number, number]
  y: readonly [number, number]
  xTicks: readonly Tick[]
  yTicks: readonly Tick[]
  label: string
  /** Extra marks, placed with the two scale functions. */
  children?: (sx: (v: number) => number, sy: (v: number) => number) => ReactNode
}) {
  const sx = (v: number) => L + (v - x[0]) / (x[1] - x[0]) * (R - L)
  const sy = (v: number) => B - (Math.max(y[0], Math.min(y[1], v)) - y[0]) / (y[1] - y[0]) * (B - T)
  return <figure className="plot">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <g stroke="#595676" strokeWidth="1">
        {yTicks.map(([v]) => <path key={v} d={`M${L} ${sy(v)}H${R}`} stroke={v === 0 ? '#a5a2c8' : undefined} />)}
        {xTicks.map(([v]) => <path key={v} d={`M${sx(v)} ${T}V${B}`} />)}
      </g>
      <g fontSize="15" fontFamily="var(--mono)" fill="#d2d3e2">
        {yTicks.map(([v, text]) => <text key={v} x={L - 7} y={sy(v) + 5} textAnchor="end">{text}</text>)}
        {xTicks.map(([v, text], i) => <text key={v} x={sx(v)} y={B + 23} textAnchor={i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'}>{text}</text>)}
      </g>
      {lines.map(l => <path key={l.label} fill="none" stroke={l.color} strokeWidth="2.6" strokeLinejoin="round" strokeDasharray={l.dash ? '7 6' : undefined}
        d={l.points.map(([px, py], i) => `${i ? 'L' : 'M'}${sx(px).toFixed(1)} ${sy(py).toFixed(1)}`).join('')} />)}
      {children?.(sx, sy)}
    </svg>
    <figcaption>{lines.map(l => <span key={l.label}><i style={{ background: l.color }} />{l.label}</span>)}</figcaption>
  </figure>
}
