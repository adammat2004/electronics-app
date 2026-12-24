import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Prose, Slide, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'soldering'
const QUIZ: Question[] = [
  { text: 'Where should the tip of the iron touch?', opts: ['The solder only', 'The pad and the leg together', 'The leg only'], right: 1, why: 'Both need to be hot enough to melt the solder themselves. That’s what makes it stick.' },
  { text: 'What does a good joint look like?', opts: ['A round ball', 'A smooth cone that hugs the leg', 'A flat grey patch'], right: 1, why: 'The curved sides show the solder flowed onto both the pad and the leg. Lead-free solder looks a little duller, which is normal.' },
  { text: 'A joint looks like a ball sitting on the pad. What’s the fix?', opts: ['Add more solder', 'Reheat pad and leg with a little flux until it flows', 'Glue it'], right: 1, why: 'The metal was too cold. Heat and flux let the solder wet both surfaces.' },
  { text: 'Why solder with a fan or window open?', opts: ['To cool the joint', 'To carry the flux fumes away from your face'], right: 1, why: 'The smoke comes from flux and irritates your lungs. Wash your hands afterwards too, especially with leaded solder.' },
]

type Joint = 'none' | 'cold' | 'good' | 'starved' | 'blob' | 'burnt'
const RESULT: Record<Exclude<Joint, 'none'>, [string, string]> = {
  cold: ['Cold joint', 'The solder balled up instead of flowing. It may work today and fail when it’s moved. Use more heat or hold it longer.'],
  good: ['Good joint', 'A smooth cone that hugs the leg. The solder flowed onto both the pad and the pin.'],
  starved: ['Not enough solder', 'There’s a gap around the leg. Feed in a little more.'],
  blob: ['Too much solder', 'It’s bulging, and could bridge to the next pad. Remove some with solder wick.'],
  burnt: ['Lifted pad', 'Too much heat for too long. The glue under the copper has let go. Use less time or a lower temperature.'],
}

/** Rough teaching model: a joint needs enough heat, but not too much, and the right amount of solder. */
function solder(temp: number, seconds: number, amount: number): Exclude<Joint, 'none'> {
  const heat = (temp - 200) / 100 * seconds
  if (heat < 2.4) return 'cold'
  if (heat > 9) return 'burnt'
  return amount < 3 ? 'starved' : amount > 7 ? 'blob' : 'good'
}

const SHAPE: Record<Joint, string> = {
  none: '', cold: 'M160 150C120 150 118 88 165 84H195C242 88 240 150 200 150Z', good: 'M112 150Q165 140 171 72H189Q195 140 248 150Z',
  starved: 'M132 150Q162 146 170 128H190Q198 146 228 150Z', blob: 'M92 150C88 70 150 55 180 55C210 55 272 70 268 150Z', burnt: 'M120 138Q165 130 171 84H189Q195 130 246 158Z',
}

export default function Soldering() {
  const [temp, setTemp] = useState(260)
  const [seconds, setSeconds] = useState(1)
  const [amount, setAmount] = useState(5)
  const [joint, setJoint] = useState<Joint>('none')
  const change = (set: (v: number) => void) => (v: number) => { set(v); setJoint('none') }
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="Solder is a metal glue that conducts. The trick is to heat the parts, not the solder, and let it flow where it’s hot.">
    <Prose>
      <h2>Five steps, about three seconds</h2>
      <ol>
        <li>Wipe the hot tip on a damp sponge or brass wool, and add a dab of fresh solder.</li>
        <li>Touch the tip to the pad and the leg at the same time. Count one second.</li>
        <li>Feed solder into the joint from the other side, not onto the iron.</li>
        <li>Take the solder away, then the iron.</li>
        <li>Keep still for a couple of seconds while it sets, then trim the leg.</li>
      </ol>
    </Prose>
    <TryIt lesson={ID} title="Make a joint" goals={[
      ['Make a cold joint, so you know what to look for.', joint === 'cold'],
      ['Overheat the pad until it lifts.', joint === 'burnt'],
      ['Make a good joint.', joint === 'good'],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 560 235" role="img" aria-label={joint === 'none' ? 'A pin through a circuit board pad, not soldered yet' : `Result: ${RESULT[joint][0]}`}>
        <rect x="30" y="156" width="300" height="38" fill="#1c7a56" /><rect x="168" y="156" width="24" height="38" fill="#f7f8fc" />
        <g transform={joint === 'burnt' ? 'rotate(5 100 150)' : undefined}><rect x="106" y="149" width="60" height="8" fill="#d08b3e" /><rect x="194" y="149" width="60" height="8" fill="#d08b3e" /></g>
        <rect x="172" y="38" width="16" height="180" rx="3" fill="#c9ced9" stroke="#9aa1b1" />
        {joint !== 'none' && <path d={SHAPE[joint]} fill={joint === 'cold' ? '#8d929e' : joint === 'burnt' ? '#77706a' : '#b9c0cf'} stroke="#7d8495" strokeWidth="2" />}
        {joint === 'good' && <path d="M152 138Q166 122 169 95" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" />}
        <text x="445" y="85" textAnchor="middle" style={{ fontSize: 18 }}>{joint === 'none' ? 'Ready' : RESULT[joint][0]}</text>
        <text x="445" y="115" textAnchor="middle">{temp} °C for {seconds} s</text>
        <text x="50" y="180" style={{ fill: 'white' }}>Board</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Iron" value={temp} min={220} max={450} step={10} unit="°C" onChange={change(setTemp)} />
        <Slide label="Contact time" value={seconds} min={1} max={10} unit="s" onChange={change(setSeconds)} />
        <Slide label="Solder" value={amount} min={1} max={10} unit="mm" onChange={change(setAmount)} />
        <button type="button" className="btn btn-primary" onClick={() => setJoint(solder(temp, seconds, amount))}>Solder it</button>
      </div>
      {joint !== 'none' && <p className={`verdict ${joint === 'good' ? 'good' : 'bad'}`} role="status">{RESULT[joint][1]}</p>}
      <p className="lab-note">For real joints, start at about 330 °C with leaded solder or 360 °C with lead-free, and adjust for your iron and board. This model only shows the trend.</p>
    </TryIt>
    <Prose>
      <h2>Stay safe</h2>
      <ul>
        <li>Treat the iron as hot whenever it’s plugged in. Keep it in its stand and never catch it if it falls.</li>
        <li>Wear eye protection. Molten solder spits and trimmed legs fly.</li>
        <li>Work somewhere with moving air, and wash your hands before you eat.</li>
        <li>Unplug the board and remove its battery before you solder.</li>
        <li>For a burn, cool it under running water for 20 minutes and get medical help if it’s large or blistered.</li>
      </ul>
      <p>A bad joint is one of the faults waiting at the <Link to="/projects/fault-finder">Fault-finding bench</Link>.</p>
    </Prose>
  </Lesson>
}
