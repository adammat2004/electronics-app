import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'distance-sensors'
const QUIZ: Question[] = [
  { text: 'The echo pulse lasts 2900 µs. How far away is the object?', opts: ['29 cm', '50 cm', '100 cm'], right: 1, why: '2900 ÷ 58 = 50 cm. The 58 already allows for the trip there and back.' },
  { text: 'Which sensor would you use to switch on a light when someone walks in?', opts: ['Ultrasonic', 'PIR motion sensor'], right: 1, why: 'A PIR covers a whole room and uses very little power. It can’t tell you how far away they are, but you don’t need that.' },
  { text: 'Someone sits reading and the motion-sensor light goes off. Why?', opts: ['The sensor is broken', 'PIRs only see changes in heat', 'They’re too warm'], right: 1, why: 'A still person gives a steady amount of heat. The sensor needs to see it move from one zone to another.' },
]

export default function DistanceSensors() {
  const [cm, setCm] = useState(40)
  const [tilt, setTilt] = useState(0)
  const [person, setPerson] = useState<'none' | 'still' | 'across'>('none')
  const heard = tilt <= 25 && cm <= 400
  const echo = cm * 58
  const wall = 90 + cm / 450 * 330
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Two cheap sensors let a project notice the world around it. One measures distance with sound, like a bat. The other spots warm bodies moving.">
    <Prose>
      <h2>Ultrasonic: timing an echo</h2>
      <p>The HC-SR04 sends eight pulses of sound at 40 kHz, too high for people to hear. Its ECHO pin then goes HIGH until the sound comes back. Your code times that pulse. Sound travels about 343 m/s, so each centimetre adds 58 µs, there and back.</p>
      <div className="formula">distance in cm = echo time in µs ÷ 58</div>
    </Prose>
    <TryIt lesson={ID} title="Catch an echo" goals={[
      ['Place the wall 100 cm away and read the echo time.', heard && Math.abs(cm - 100) < 3],
      ['Tilt the wall until the echo is lost.', cm <= 400 && !heard],
      ['With the wall straight, move it out of range.', tilt === 0 && cm > 400],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 190" role="img" aria-label={`Sensor facing a wall ${cm} centimetres away, tilted ${tilt} degrees. ${heard ? `Echo ${echo} microseconds.` : 'No echo returns.'}`}>
        <rect x="22" y="58" width="34" height="74" rx="5" fill="#1d6fb8" /><rect x="54" y="64" width="16" height="26" rx="4" fill="#b9bfc8" /><rect x="54" y="100" width="16" height="26" rx="4" fill="#b9bfc8" />
        <g fill="none" stroke="#0b37c4" strokeWidth="2.5" strokeLinecap="round">{[24, 44, 64].filter(r => 72 + r * 1.3 < wall - 10).map(r => <path key={r} d={`M${72 + r * .95} ${77 - r * .3}A${r} ${r} 0 0 1 ${72 + r * .95} ${77 + r * .3}`} />)}</g>
        <path d={`M76 78L${wall - 8} 92`} stroke="#0b37c4" strokeWidth="2" strokeDasharray="6 6" />
        <path d={tilt <= 25 ? `M${wall - 8} 98L78 112` : `M${wall - 8} 98L${wall - 80} ${98 + tilt * 1.5}`} stroke={heard ? '#0c7a58' : '#c0392b'} strokeWidth="2.5" strokeDasharray="6 6" opacity={cm > 400 ? .3 : 1} />
        <rect x={wall - 8} y="36" width="16" height="118" rx="3" fill="#a8754f" transform={`rotate(${-tilt} ${wall} 95)`} />
        <text x="240" y="26" textAnchor="middle">{cm} cm</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Distance" value={cm} min={5} max={450} step={5} unit="cm" onChange={setCm} />
        <Slide label="Tilt" value={tilt} min={0} max={60} step={5} unit="°" onChange={setTilt} />
      </div>
      <Metrics items={[['Echo pulse', heard ? `${echo} µs` : 'None', heard ? undefined : 'bad'], ['Your sketch gets', heard ? `${cm} cm` : '0', heard ? 'good' : 'bad'], ['Range', '2 to 400 cm']]} />
      <p className="lab-note">{heard ? 'Wait at least 60 ms between pings, so an old echo can’t be mistaken for a new one.' : 'Sound bounces like a ball. Off a slanted wall it goes somewhere else, and soft things such as curtains soak it up. pulseIn() gives up and returns 0.'}</p>
    </TryIt>
    <Prose>
      <h2>PIR: seeing heat move</h2>
      <p>PIR stands for passive infrared. Everything warm glows in infrared light that we can’t see. The white dome splits the view into zones, and the sensor compares them. When a warm body moves from one zone to the next, OUT goes HIGH for a few seconds.</p>
    </Prose>
    <TryIt lesson={ID} title="Set off a motion sensor" first={3} goals={[
      ['Have someone walk across the room.', person === 'across'],
      ['Find a way to be in the room without being noticed.', person === 'still'],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 200" role="img" aria-label={person === 'none' ? 'An empty room.' : person === 'still' ? 'A person sitting still. The sensor sees nothing change.' : 'A person walks across the zones. The sensor output goes high.'}>
        {[-40, -20, 0, 20, 40].map((a, i) => <path key={a} d="M0 0L-11 148H11Z" transform={`translate(240 28) rotate(${a})`} fill={person === 'across' && i % 2 ? '#f49719' : '#0b37c4'} opacity={person === 'across' ? .32 : .13} />)}
        <circle cx="240" cy="22" r="16" fill="#f4f5f2" stroke="#9aa1b2" strokeWidth="2.5" />
        {person !== 'none' && <g className={person === 'across' ? 'walker' : undefined} transform={person === 'still' ? 'translate(204 120)' : undefined}><g fill="#d9573f"><circle cx="0" cy="-16" r="11" /><path d="M-14 26Q-14 -2 0 -2T14 26V44H-14Z" /></g></g>}
        <text x="466" y="34" textAnchor="end">OUT {person === 'across' ? 'HIGH' : 'LOW'}</text>
      </svg>
      <div className="lab-controls"><Pick label="In the room" value={person} options={[['none', 'Nobody'], ['still', 'Someone sitting still'], ['across', 'Someone walking across']] as const} onChange={setPerson} /></div>
      <p className="lab-note">Give a real sensor about a minute to settle after power-up. Point it so that people walk across its view, not straight at it.</p>
    </TryIt>
    <Prose>
      <h2>Which one?</h2>
      <div className="table-scroll"><table>
        <thead><tr><th></th><th>HC-SR04 ultrasonic</th><th>HC-SR501 PIR</th></tr></thead>
        <tbody>
          <tr><td>Tells you</td><td>Distance</td><td>Something warm moved</td></tr>
          <tr><td>Covers</td><td>A narrow beam, about 15°</td><td>About 120°, up to 7 m</td></tr>
          <tr><td>Pins</td><td>TRIG and ECHO</td><td>OUT</td></tr>
          <tr><td>Good for</td><td>Parking, robots, water level</td><td>Lights, alarms</td></tr>
        </tbody>
      </table></div>
      <p>Use them in the <Link to="/projects/parking-sensor">parking sensor</Link> and the <Link to="/projects/security-light">security light</Link>.</p>
    </Prose>
  </Lesson>
}
