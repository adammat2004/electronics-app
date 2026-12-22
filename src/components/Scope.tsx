interface Trace { label: string; color: string; points: { t: number; v: number }[] }

/** A dark oscilloscope screen. Times in seconds, voltages in volts. */
export default function Scope({ traces, min, max, step = 5, seconds, label }: { traces: Trace[]; min: number; max: number; step?: number; seconds: number; label: string }) {
  const W = 570, H = 200
  const x = (t: number) => 50 + t / seconds * W
  const y = (v: number) => 20 + (max - v) / (max - min) * H
  const lines = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step)
  return <svg viewBox="0 0 640 262" className="scope-screen" role="img" aria-label={label}>
    <g stroke="#595676" strokeWidth="1">
      {lines.map(v => <line key={v} x1="50" x2={50 + W} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#a5a2c8' : undefined} />)}
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={50 + i * W / 8} x2={50 + i * W / 8} y1="20" y2={20 + H} />)}
    </g>
    <g fontSize="13" fontFamily="var(--mono)" fill="#d2d3e2">
      {lines.map(v => <text key={v} x="43" y={y(v) + 4} textAnchor="end">{v}</text>)}
      <text x="50" y="248">0 ms</text><text x={50 + W} y="248" textAnchor="end">{seconds * 1000} ms</text>
      {traces.map((t, i) => <text key={t.label} x={150 + i * 140} y="248" fill={t.color}>● {t.label}</text>)}
    </g>
    {traces.map(t => <path key={t.label} fill="none" stroke={t.color} strokeWidth="2.4" strokeLinejoin="round"
      d={t.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join('')} />)}
  </svg>
}
