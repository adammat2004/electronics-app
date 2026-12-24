import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { trackRise, trackWidth } from '../sim/pcb'
import type { Question } from '../components/Quiz'

const ID = 'pcb-design'
const QUIZ: Question[] = [
  { text: 'What is a via?', opts: ['A type of resistor', 'A plated hole that joins copper layers', 'The green coating'], right: 1, why: 'It lets a track change from one side of the board to the other.' },
  { text: 'Where does a chip’s 100 nF decoupling capacitor go?', opts: ['Anywhere on the board', 'As close to its power pins as you can', 'At the power connector'], right: 1, why: 'Even a few centimetres of track slows the current down when the chip suddenly needs it.' },
  { text: 'What do you send to a board factory?', opts: ['A photo', 'Gerber and drill files', 'Your Arduino sketch'], right: 1, why: 'There’s one Gerber file for each layer, plus a list of holes. Check them in a viewer before you order.' },
]

export default function PcbDesign() {
  const [amps, setAmps] = useState(.5)
  const [mm, setMm] = useState(.25)
  const [inner, setInner] = useState<'outer' | 'inner'>('outer')
  const [cap, setCap] = useState(20)
  const rise = trackRise(amps, mm, inner === 'inner')
  const need = trackWidth(amps, 10, inner === 'inner')
  const dip = 60 + cap * 14 // mV, a rough picture of a fast chip pulling a sudden pulse
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A breadboard is for trying things out. Once a circuit works, a printed circuit board makes it small, solid and easy to copy. You draw it on a computer and a factory posts it to you.">
    <Prose>
      <h2>From idea to board</h2>
      <ol>
        <li><strong>Schematic.</strong> Draw what connects to what. See <Link to="/theory/schematics">Reading schematics</Link>.</li>
        <li><strong>Footprints.</strong> Give each part its real shape: the pads it will be soldered to.</li>
        <li><strong>Placement.</strong> Connectors at the edges, parts that work together side by side. Good placement makes routing easy.</li>
        <li><strong>Routing.</strong> Draw the copper tracks. Most hobby boards have two layers.</li>
        <li><strong>Checks.</strong> The design rule check (DRC) finds shorts, gaps that are too small and missing connections.</li>
        <li><strong>Gerbers.</strong> Export the files and order. Five small boards often cost less than the postage.</li>
      </ol>
      <h2>How wide should a track be?</h2>
      <p>Copper on a board is only 35 µm thick, so a narrow track has noticeable resistance and heats up. The standard formula, IPC-2221, estimates by how much. Signals can be thin: 0.25 mm is fine. Power needs more.</p>
    </Prose>
    <TryIt lesson={ID} title="Size a power track" goals={[
      ['Carry 2 A with a rise of less than 10 °C, using a track no wider than 1.2 mm.', amps === 2 && inner === 'outer' && rise < 10 && mm <= 1.2],
      ['Move that same track to an inner layer and see what happens.', amps === 2 && inner === 'inner' && mm <= 1.2 && rise > 20],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 130" role="img" aria-label={`A ${mm} millimetre track carrying ${amps} amps warms up by ${rise.toFixed(0)} degrees.`}>
        <rect x="24" y="16" width="432" height="98" rx="8" fill="#0d4f3a" /><path d="M70 65H410" stroke={rise < 10 ? '#e3bb4f' : rise < 40 ? '#f49719' : '#ff5548'} strokeWidth={Math.max(3, mm * 18)} />
        <circle cx="70" cy="65" r="22" fill="#e3bb4f" /><circle cx="70" cy="65" r="9" fill="#0a2d22" /><circle cx="410" cy="65" r="22" fill="#e3bb4f" /><circle cx="410" cy="65" r="9" fill="#0a2d22" />
        <text x="240" y="40" textAnchor="middle" style={{ fill: 'white' }}>{amps} A</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Current" value={amps} min={.5} max={5} step={.5} unit="A" onChange={setAmps} />
        <Slide label="Track width" value={mm} min={.25} max={4} step={.05} unit="mm" onChange={setMm} />
        <Pick label="Layer" value={inner} options={[['outer', 'Outer'], ['inner', 'Inner']] as const} onChange={setInner} />
      </div>
      <Metrics items={[['Warms up by', rise > 300 ? 'Over 300 °C' : `${rise.toFixed(0)} °C`, rise < 10 ? 'good' : rise > 40 ? 'bad' : undefined], ['Needed for +10 °C', `${need.toFixed(2)} mm`], ['Copper', '35 µm (1 oz)']]} />
      <p className="lab-note">{inner === 'inner' ? 'Inside the board there’s no air to carry the heat away, so the track has to be more than twice as wide.' : 'The outside of the board is cooled by air.'}</p>
    </TryIt>
    <Prose>
      <h2>Keep the capacitor close</h2>
      <p>A chip draws its current in sharp gulps. The small capacitor beside it supplies each gulp, and the power supply tops it up afterwards. A long track is a small inductor, and an <Link to="/theory/inductors">inductor</Link> hates sudden change.</p>
    </Prose>
    <TryIt lesson={ID} title="Place the decoupling capacitor" first={2} goals={[
      ['Move it far away and see the supply dip by more than 500 mV.', dip > 500],
      ['Bring the capacitor close enough to keep the dip below 150 mV.', dip < 150],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 150" role="img" aria-label={`Capacitor ${cap} millimetres from the chip. The supply dips by ${dip} millivolts.`}>
        <rect x="16" y="12" width="448" height="126" rx="8" fill="#0d4f3a" />
        <path d={`M150 60H${175 + cap * 6}M150 92H${175 + cap * 6}`} stroke="#e3bb4f" strokeWidth="6" />
        <rect x="60" y="36" width="92" height="80" rx="4" fill="#23263d" /><text x="106" y="82" textAnchor="middle" style={{ fill: 'white' }}>Chip</text>
        <rect x={166 + cap * 6} y="54" width="22" height="44" rx="3" fill="#c8a26a" /><rect x={166 + cap * 6} y="54" width="22" height="9" fill="#d5dade" /><rect x={166 + cap * 6} y="89" width="22" height="9" fill="#d5dade" />
        <text x={177 + cap * 6} y="124" textAnchor="middle" style={{ fill: 'white' }}>100 nF</text>
      </svg>
      <div className="lab-controls"><Slide label="Distance from the chip" value={cap} min={1} max={40} unit="mm" onChange={setCap} /></div>
      <Metrics items={[['Supply dips by', `${dip} mV`, dip < 150 ? 'good' : dip > 500 ? 'bad' : undefined], ['Chip', dip > 500 ? 'May reset' : 'Fine', dip > 500 ? 'bad' : 'good'], ['Distance', `${cap} mm`]]} />
      <p className="lab-note">A simplified picture. The real dip depends on the chip, but closer is always better.</p>
    </TryIt>
    <Prose>
      <h2>Habits that save a second order</h2>
      <ul>
        <li>Fill the bottom layer with ground, and don’t cut it up with long tracks.</li>
        <li>Print the board at real size on paper and place your parts on it.</li>
        <li>Label every connector on the white silkscreen layer, with + and − too.</li>
        <li>Add a power LED and a few spare pads to clip a probe to.</li>
        <li>Put mounting holes in before you route, not after.</li>
      </ul>
      <p>Now route a real one in the <Link to="/projects/circuit-board">circuit board</Link> project.</p>
    </Prose>
  </Lesson>
}
