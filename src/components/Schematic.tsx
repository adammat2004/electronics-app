import type { TwoResistorResult } from '../content/circuits'

/** Zig-zag resistor symbol between two points on a horizontal or vertical line. */
function zigzag(x1: number, y1: number, x2: number, y2: number) {
  const horizontal = y1 === y2
  const len = horizontal ? x2 - x1 : y2 - y1
  const lead = len * 0.18
  const body = len - lead * 2
  const n = 6
  const pts: string[] = []
  for (let i = 0; i <= n; i++) {
    const t = lead + (body * i) / n
    const off = i === 0 || i === n ? 0 : i % 2 ? -9 : 9
    pts.push(horizontal ? `${x1 + t} ${y1 + off}` : `${x1 + off} ${y1 + t}`)
  }
  return `M${x1} ${y1} L${pts.join(' L')} L${x2} ${y2}`
}

/** Seconds for a dash to travel one cycle; faster for more current. */
function flowSeconds(mA: number) {
  if (mA <= 0) return 0
  return Math.max(0.15, Math.min(4, 12 / mA))
}

function Flow({ d, mA }: { d: string; mA: number }) {
  const s = flowSeconds(mA)
  if (!s) return null
  return <path d={d} className="flow" fill="none" stroke="#F5A524" strokeWidth="3" strokeDasharray="3 15" strokeLinecap="round" style={{ animationDuration: `${s}s` }} />
}

function Label({ x, y, title, lines, anchor = 'middle' }: { x: number; y: number; title: string; lines: string[]; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily="Figtree Variable, sans-serif" fontSize="13" fill="#0F172A">
      <tspan fontWeight="700">{title}</tspan>
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy="16" fill="#4A5361">{l}</tspan>
      ))}
    </text>
  )
}

function Battery({ volts }: { volts: number }) {
  return (
    <g>
      <line x1="38" y1="144" x2="82" y2="144" stroke="#0F172A" strokeWidth="3" />
      <line x1="49" y1="160" x2="71" y2="160" stroke="#0F172A" strokeWidth="6" />
      <text x="88" y="142" fontFamily="Figtree Variable, sans-serif" fontSize="12" fill="#D93A30" fontWeight="700">+</text>
      <Label x={30} y={150} title={`${volts.toFixed(1)} V`} lines={['battery']} anchor="end" />
    </g>
  )
}

/** Two loose ends where a part was. */
const Gap = ({ x }: { x: number }) => <g fill="white" stroke="#D93A30" strokeWidth="3"><circle cx={x} cy="114" r="5" /><circle cx={x} cy="186" r="5" /></g>

const fmt = (n: number, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : '–')

export default function Schematic({ mode, volts, r1, r2, result, open = false }: { mode: 'series' | 'parallel'; volts: number; r1: number; r2: number; result: TwoResistorResult; open?: boolean }) {
  const wire = { stroke: '#0F172A', strokeWidth: 3, fill: 'none', strokeLinejoin: 'round' as const }
  if (mode === 'series') {
    const loop = 'M60 144 V60 H180 M300 60 H420 V110 M420 190 V250 H60 V160'
    return (
      <svg viewBox="-30 20 560 270" role="img" aria-label={`Series circuit: ${volts} volt battery, ${r1} ohm and ${r2} ohm resistors in one loop.${open ? ' R2 has been removed.' : ''} ${fmt(result.totalMilliamps)} milliamps flows through both.`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <path d={loop} {...wire} />
        <path d={zigzag(180, 60, 300, 60)} {...wire} />
        {open ? <Gap x={420} /> : <path d={zigzag(420, 110, 420, 190)} {...wire} />}
        <Flow d={`M60 144 V60 H180 ${zigzag(180, 60, 300, 60).replace('M', 'L')} H420 V110 ${zigzag(420, 110, 420, 190).replace('M', 'L')} V250 H60 V160`} mA={result.totalMilliamps} />
        <Battery volts={volts} />
        <Label x={240} y={34} title={`R1 ${r1} Ω`} lines={[]} />
        <Label x={240} y={92} title="" lines={[`${fmt(result.r1.volts, 2)} V across`]} />
        <Label x={438} y={140} title={open ? 'R2 removed' : `R2 ${r2} Ω`} lines={[`${fmt(result.r2.volts, 2)} V across`]} anchor="start" />
        <Label x={240} y={276} title={`${fmt(result.totalMilliamps)} mA`} lines={[]} />
      </svg>
    )
  }
  return (
    <svg viewBox="-30 20 560 270" role="img" aria-label={`Parallel circuit: ${volts} volt battery with ${r1} ohm and ${r2} ohm resistors side by side.${open ? ' R2 has been removed.' : ''} ${fmt(result.r1.mA)} and ${fmt(result.r2.mA)} milliamps, ${fmt(result.totalMilliamps)} in total.`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <path d="M60 144 V60 H380 M220 60 V110 M220 190 V250 M380 60 V110 M380 190 V250 M380 250 H60 V160" {...wire} />
      <path d={zigzag(220, 110, 220, 190)} {...wire} />
      {open ? <Gap x={380} /> : <path d={zigzag(380, 110, 380, 190)} {...wire} />}
      <circle cx="220" cy="60" r="4" fill="#0F172A" />
      <circle cx="220" cy="250" r="4" fill="#0F172A" />
      <Flow d="M60 144 V60 H220" mA={result.totalMilliamps} />
      <Flow d={`M220 60 V110 ${zigzag(220, 110, 220, 190).replace('M', 'L')} V250`} mA={result.r1.mA} />
      <Flow d={`M220 60 H380 V110 ${zigzag(380, 110, 380, 190).replace('M', 'L')} V250 H220`} mA={result.r2.mA} />
      <Flow d="M220 250 H60 V160" mA={result.totalMilliamps} />
      <Battery volts={volts} />
      <Label x={236} y={140} title={`R1 ${r1} Ω`} lines={[`${fmt(result.r1.mA)} mA`]} anchor="start" />
      <Label x={396} y={140} title={open ? 'R2 removed' : `R2 ${r2} Ω`} lines={[`${fmt(result.r2.mA)} mA`]} anchor="start" />
      <Label x={140} y={40} title={`${fmt(result.totalMilliamps)} mA total`} lines={[]} />
    </svg>
  )
}
