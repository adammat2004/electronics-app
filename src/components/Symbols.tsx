export type SymbolKind = 'resistor' | 'battery' | 'led' | 'diode' | 'zener' | 'capacitor' | 'electrolytic' | 'switch' | 'button' | 'ground' | 'npn' | 'motor' | 'pot' | 'inductor' | 'nmos'

export const WIRE = '#343d61'

const LEADS: Record<SymbolKind, string> = {
  resistor: 'M-40 0H-24L-20 -9L-12 9L-4 -9L4 9L12 -9L20 9L24 0H40',
  battery: 'M-40 0H-5M5 0H40M-5 -18V18',
  led: 'M-40 0H-13M13 0H40M13 -14V14',
  diode: 'M-40 0H-13M13 0H40M13 -14V14',
  zener: 'M-40 0H-13M13 0H40M7 -18L13 -13V13L19 18',
  capacitor: 'M-40 0H-5M5 0H40M-5 -17V17M5 -17V17',
  electrolytic: 'M-40 0H-5M8 0H40M-5 -17V17M14 -17Q2 0 14 17M-22 -16H-12M-17 -21V-11',
  switch: 'M-40 0H-19M19 0H40M-16 -2L16 -20',
  button: 'M-40 0H-19M19 0H40M-20 -12H20M0 -12V-24',
  ground: 'M0 -20V0M-20 0H20M-12 8H12M-5 16H5',
  npn: 'M-40 0H-10M-10 -18V18M-10 -8L14 -24V-40M-10 8L14 24V40',
  motor: 'M-40 0H-20M20 0H40',
  inductor: 'M-40 0H-24A6 6 0 0 1 -12 0A6 6 0 0 1 0 0A6 6 0 0 1 12 0A6 6 0 0 1 24 0H40',
  nmos: 'M-40 0H-14M-14 -14V14M-6 -18V-8M-6 -5V5M-6 8V18M-6 -13H14V-40M-6 13H14V40M-6 0H14V13',
  pot: 'M-40 0H-24L-20 -9L-12 9L-4 -9L4 9L12 -9L20 9L24 0H40M0 32V14',
}

/** A schematic symbol centred on (x, y), 80 units long. Rotate by 90 to stand it up. */
export function Sym({ kind, x, y, rot = 0, color = WIRE }: { kind: SymbolKind; x: number; y: number; rot?: number; color?: string }) {
  const diode = kind === 'led' || kind === 'diode' || kind === 'zener'
  return <g transform={`translate(${x} ${y}) rotate(${rot})`} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <path d={LEADS[kind]} />
    {kind === 'battery' && <path d="M5 -9V9" strokeWidth="6" strokeLinecap="butt" />}
    {diode && <path d="M-13 -14V14L13 0Z" fill={color} />}
    {kind === 'led' && <path d="M-2 -19L7 -30M1 -30H7V-24M10 -17L19 -28M13 -28H19V-22" strokeWidth="2" />}
    {(kind === 'switch' || kind === 'button') && <><circle cx="-17" r="3.5" fill="white" /><circle cx="17" r="3.5" fill="white" /></>}
    {kind === 'npn' && <><circle r="29" strokeWidth="2" /><path d="M14 24L3 21L9 13Z" fill={color} strokeWidth="1" /></>}
    {kind === 'nmos' && <path d="M-6 0L3 -5V5Z" fill={color} strokeWidth="1" />}
    {kind === 'motor' && <circle r="20" />}
    {kind === 'pot' && <path d="M-5 20L0 12L5 20Z" fill={color} strokeWidth="1" />}
    {kind === 'motor' && <text x="0" y="6" textAnchor="middle" transform={`rotate(${-rot})`} fill={color} stroke="none" style={{ fontWeight: 700, fontSize: 17 }}>M</text>}
  </g>
}

export const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="5" fill={WIRE} />

/** Wires. Current flows along the path in the order it is drawn. */
export function Wire({ d, mA = 0 }: { d: string; mA?: number }) {
  return <>
    <path d={d} fill="none" stroke={WIRE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
    {Math.abs(mA) > .01 && <path d={d} className="flow" fill="none" stroke="#f49719" strokeWidth="3" strokeDasharray="4 14" strokeLinecap="round"
      style={{ animationDuration: `${Math.max(.2, Math.min(4, 8 / Math.abs(mA)))}s`, animationDirection: mA < 0 ? 'reverse' : undefined }} />}
  </>
}
