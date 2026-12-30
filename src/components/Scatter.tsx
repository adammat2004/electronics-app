import { FEATURES, nearest, type Example, type Feature, type Gesture } from '../sim/ml'

const TONE: Record<Gesture, string> = { circle: '#7fa0ff', shake: '#fbbe68', other: '#9aa3b8' }
const NAMES: Record<Gesture, string> = { circle: 'Circle', shake: 'Shake', other: 'Nothing' }
const L = 44, T = 12, S = 25.6

/** Examples on two axes, over the areas the classifier would give each answer. */
export default function Scatter({ examples, features, k }: { examples: Example[]; features: [Feature, Feature]; k: number }) {
  const [fx, fy] = features
  const cells = Array.from({ length: 400 }, (_, i) => {
    const x = (i % 20 + .5) / 2, y = (Math.floor(i / 20) + .5) / 2
    return { x, y, label: nearest(examples, { strength: 5, rhythm: 5, height: 5, [fx]: x, [fy]: y }, features, k).label }
  })
  const kinds = [...new Set(examples.map(e => e.label))]
  return <figure className="plot scatter">
    <svg viewBox="0 0 480 300" role="img" aria-label={`${examples.length} examples by ${FEATURES[fx].toLowerCase()} and ${FEATURES[fy].toLowerCase()}. Coloured areas show the answer the classifier would give.`}>
      {cells.map(({ x, y, label }) => <rect key={`${x},${y}`} x={L + (x - .25) * S * 1.66} y={T + 256 - (y + .25) * S} width={S * .84} height={S * .51} fill={TONE[label]} opacity=".26" />)}
      {examples.map((e, i) => {
        const x = L + e[fx] * S * 1.66, y = T + 256 - e[fy] * S
        return e.label === 'circle' ? <circle key={i} cx={x} cy={y} r="5.5" fill={TONE.circle} stroke="#141925" /> : e.label === 'shake' ? <path key={i} d={`M${x} ${y - 6.5}l6.500 12h-13z`} fill={TONE.shake} stroke="#141925" /> : <rect key={i} x={x - 4.5} y={y - 4.5} width="9" height="9" fill={TONE.other} stroke="#141925" />
      })}
      <g fill="#d2d3e2" fontSize="15"><text x={L + 212} y="291" textAnchor="middle">{FEATURES[fx]}</text><text transform={`translate(26 ${T + 128}) rotate(-90)`} textAnchor="middle">{FEATURES[fy]}</text></g>
    </svg>
    <figcaption>{kinds.map(kind => <span key={kind}><i style={{ background: TONE[kind] }} />{NAMES[kind]}</span>)}</figcaption>
  </figure>
}
