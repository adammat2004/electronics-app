export interface Trace {
  label: string
  color?: string
  /** Where the line steps to a new level (0 or 1), in order. */
  steps?: [t: number, level: number][]
  /** Named blocks, for who is using something and when. */
  blocks?: { from: number; to: number; text?: string; tone?: 'on' | 'good' | 'bad' | 'dim' }[]
}

const W = 560, L = 104, R = 548, ROW = 46
const BLOCK = { on: '#2f63ea', good: '#12805c', bad: '#c93a2b', dim: '#4b5878' }

/** Digital signals or activity under one another on a shared time axis, like a logic analyser. */
export default function Traces({ rows, end, ticks, label, marks = [] }: { rows: Trace[]; end: number; ticks: readonly (readonly [number, string])[]; label: string; marks?: number[] }) {
  const sx = (t: number) => L + Math.min(end, Math.max(0, t)) / end * (R - L)
  const height = rows.length * ROW + 40
  return <svg className="scope-screen traces" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label}>
    {ticks.map(([t, text], i) => <g key={t}>
      <path d={`M${sx(t)} 8V${height - 28}`} stroke="#39435d" />
      <text x={sx(t)} y={height - 9} textAnchor={i === ticks.length - 1 ? 'end' : 'middle'} fill="#d2d3e2" fontSize="14">{text}</text>
    </g>)}
    {marks.map(t => <path key={t} d={`M${sx(t)} 8V${height - 28}`} stroke="#fbbe68" strokeWidth="2" strokeDasharray="5 5" />)}
    {rows.map(({ label: name, color = '#50efc7', steps, blocks }, i) => {
      const lo = 12 + i * ROW + 32, hi = lo - 26
      const y = (v: number) => v ? hi : lo
      return <g key={name}>
        <text x="8" y={lo - 7} fill="#e6eaf3" fontSize="15" fontWeight="600">{name}</text>
        {steps && <path fill="none" stroke={color} strokeWidth="2.6" d={steps.map(([t, v], k) => `${k ? `H${sx(t).toFixed(1)}V` : `M${sx(t).toFixed(1)} `}${y(v)}`).join('') + `H${R}`} />}
        {blocks?.map(b => <g key={b.from}>
          <rect x={sx(b.from)} y={hi} width={Math.max(1.5, sx(b.to) - sx(b.from))} height="26" rx="3" fill={BLOCK[b.tone ?? 'on']} />
          {b.text && <text x={(sx(b.from) + sx(b.to)) / 2} y={lo - 8} textAnchor="middle" fill="white" fontSize="13" fontWeight="600">{b.text}</text>}
        </g>)}
      </g>
    })}
  </svg>
}
