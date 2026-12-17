import { BB_CHANNEL_Y, BB_COLS, BB_H, BB_ROWS, BB_W, PITCH, RAIL_HOLES, RAIL_Y, bbHole, bbRail, type BbRow, type RailId } from './geometry'

export type HoleId = `${BbRow}${number}` | `${RailId}:${number}`

interface Props {
  x: number
  y: number
  /** Holes to light up, e.g. "a5" or "top+:3". */
  highlight?: Set<string>
  highlightColor?: string
  onHole?: (id: HoleId) => void
  /** Accessible label for a hole button; only used when onHole is set. */
  holeLabel?: (id: HoleId) => string
}

const BODY = '#F3F1EA'
const RAILS: RailId[] = ['top-', 'top+', 'bottom+', 'bottom-']

function Hole({ cx, cy, id, lit, color, onHole, label }: { cx: number; cy: number; id: HoleId; lit: boolean; color: string; onHole?: (id: HoleId) => void; label?: string }) {
  const body = (
    <>
      {lit && <rect x={cx - 6} y={cy - 6} width="12" height="12" rx="2.5" fill={color} opacity="0.45" />}
      <rect x={cx - 3} y={cy - 3} width="6" height="6" rx="1" fill="#2E2E30" />
      <rect x={cx - 3} y={cy - 3} width="6" height="1.6" rx="0.8" fill="#000" opacity="0.5" />
    </>
  )
  if (!onHole) return body
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={lit}
      style={{ cursor: 'pointer', outline: 'none' }}
      className="bb-hole"
      onClick={() => onHole(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onHole(id)
        }
      }}
    >
      <rect x={cx - PITCH / 2} y={cy - PITCH / 2} width={PITCH} height={PITCH} fill="transparent" />
      {body}
    </g>
  )
}

/** Top view of a half-size (400-point) solderless breadboard, drawn to scale. */
export default function Breadboard({ x, y, highlight, highlightColor = '#F5A524', onHole, holeLabel }: Props) {
  const lit = (id: string) => !!highlight?.has(id)
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>Breadboard</title>
      <rect x="3" y="5" width={BB_W} height={BB_H} rx="6" fill="#000" opacity="0.15" />
      <rect width={BB_W} height={BB_H} rx="6" fill={BODY} stroke="#D6D1C2" />
      {/* centre channel */}
      <rect x="6" y={BB_CHANNEL_Y - 5} width={BB_W - 12} height="10" rx="2" fill="#E2DED2" />
      <rect x="6" y={BB_CHANNEL_Y - 5} width={BB_W - 12} height="3" fill="#D3CEBF" />
      {/* rail stripes */}
      {RAILS.map((r) => {
        const plus = r.endsWith('+')
        const outer = r === 'top-' || r === 'bottom-'
        const yLine = RAIL_Y[r] + (outer ? (r.startsWith('top') ? -9 : 9) : r.startsWith('top') ? 9 : -9)
        return <line key={r} x1="22" x2={BB_W - 22} y1={yLine} y2={yLine} stroke={plus ? '#D93A30' : '#2F6FD0'} strokeWidth="1.6" />
      })}
      {RAILS.map((r) => (
        <text key={`${r}l`} x="11" y={RAIL_Y[r] + 3} fontSize="9" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill={r.endsWith('+') ? '#D93A30' : '#2F6FD0'} textAnchor="middle">{r.endsWith('+') ? '+' : '−'}</text>
      ))}
      {/* row letters */}
      {BB_ROWS.map((r) => (
        <g key={r} fontSize="7.5" fontFamily="Inter, Arial, sans-serif" fill="#8E8878" textAnchor="middle">
          <text x="14" y={bbHole(r, 1).y + 2.6}>{r}</text>
          <text x={BB_W - 14} y={bbHole(r, 1).y + 2.6}>{r}</text>
        </g>
      ))}
      {/* column numbers */}
      {Array.from({ length: BB_COLS }, (_, i) => i + 1).filter((c) => c === 1 || c % 5 === 0).map((c) => (
        <g key={c} fontSize="7.5" fontFamily="Inter, Arial, sans-serif" fill="#8E8878" textAnchor="middle">
          <text x={bbHole('a', c).x} y={bbHole('a', c).y - 9}>{c}</text>
          <text x={bbHole('j', c).x} y={bbHole('j', c).y + 15}>{c}</text>
        </g>
      ))}
      {/* terminal holes */}
      {BB_ROWS.map((r) =>
        Array.from({ length: BB_COLS }, (_, i) => {
          const p = bbHole(r, i + 1)
          const id = `${r}${i + 1}` as HoleId
          return <Hole key={id} cx={p.x} cy={p.y} id={id} lit={lit(id)} color={highlightColor} onHole={onHole} label={holeLabel?.(id)} />
        }),
      )}
      {/* rail holes */}
      {RAILS.map((r) =>
        Array.from({ length: RAIL_HOLES }, (_, i) => {
          const p = bbRail(r, i + 1)
          const id = `${r}:${i + 1}` as HoleId
          return <Hole key={id} cx={p.x} cy={p.y} id={id} lit={lit(id)} color={highlightColor} onHole={onHole} label={holeLabel?.(id)} />
        }),
      )}
    </g>
  )
}
