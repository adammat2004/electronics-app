export interface MapNode { id: string; x: number; y: number; label: string; sub?: string; tone?: 'on' | 'good' | 'bad' | 'off' }
export interface MapLink { a: string; b: string; tone?: 'on' | 'good' | 'bad' | 'off'; label?: string }

const FILL = { on: '#0b37c4', good: '#0c7a58', bad: '#c93a2b', off: '#e4e7ee' }
const LINE = { on: '#0b37c4', good: '#0c7a58', bad: '#c93a2b', off: '#b6bdcc' }
const W = 132, H = 58

/** Named boxes joined by lines, for anything where the question is who can reach whom. */
export default function NodeMap({ nodes, links, label, height = 230 }: { nodes: MapNode[]; links: MapLink[]; label: string; height?: number }) {
  const at = (id: string) => nodes.find(n => n.id === id)!
  return <svg className="lab-diagram node-map" viewBox={`0 0 560 ${height}`} role="img" aria-label={label}>
    {links.map(({ a, b, tone = 'off', label: text }) => {
      const p = at(a), q = at(b)
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2
      return <g key={a + b}>
        <path d={`M${p.x} ${p.y}L${q.x} ${q.y}`} stroke={LINE[tone]} strokeWidth="3.5" strokeDasharray={tone === 'off' || tone === 'bad' ? '7 6' : undefined} />
        {tone === 'bad' && <path d={`M${mx - 8} ${my - 8}l16 16m0 -16l-16 16`} stroke={LINE.bad} strokeWidth="4" strokeLinecap="round" />}
        {text && <text x={mx} y={my - 12} textAnchor="middle" className="small halo">{text}</text>}
      </g>
    })}
    {nodes.map(({ id, x, y, label: name, sub, tone = 'off' }) => <g key={id}>
      <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx="6" fill={FILL[tone]} stroke={tone === 'off' ? '#a9b1c2' : FILL[tone]} strokeWidth="1.5" />
      <text x={x} y={sub ? y - 3 : y + 6} textAnchor="middle" className={tone === 'off' ? undefined : 'light'}>{name}</text>
      {sub && <text x={x} y={y + 17} textAnchor="middle" className={`small${tone === 'off' ? '' : ' light'}`}>{sub}</text>}
    </g>)}
  </svg>
}
