import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Prose, TryIt } from '../components/LessonKit'
import MeterBench from '../components/MeterBench'
import { BENCH, across, readMeter } from '../sim/bench'
import type { Question } from '../components/Quiz'

const ID = 'multimeter'
const QUIZ: Question[] = [
  { text: 'How do you connect the meter to measure the voltage of a resistor?', opts: ['Across it, one probe each side', 'In line, after breaking the circuit'], right: 0, why: 'Voltage is a difference between two points, so you touch both sides with the circuit running.' },
  { text: 'You touch the probes to a 9 V battery with the meter still set to mA. What happens?', opts: ['It reads 9 mA', 'You short the battery and probably blow the fuse', 'Nothing'], right: 1, why: 'In current mode the meter is almost a plain wire. Move the dial and the red lead back to volts as soon as you finish.' },
  { text: 'What must you do before measuring resistance?', opts: ['Disconnect the power', 'Close every switch', 'Swap the probes'], right: 0, why: 'The meter supplies its own small voltage. Any other voltage spoils the reading.' },
  { text: 'The meter shows OL on the ohms range. What does it mean?', opts: ['Zero ohms', 'Low battery', 'Open: no path it can measure'], right: 2, why: 'OL is “over limit”. The resistance is too high to read, usually because there’s a break.' },
]

export default function Multimeter() {
  const [s, set] = useState(BENCH)
  const value = readMeter('none', s).value
  const real = (value ?? 0) !== 0
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A multimeter shows you what a circuit is really doing. Three settings cover almost everything: volts, ohms and milliamps.">
    <Prose>
      <h2>Which setting, which way</h2>
      <div className="table-scroll"><table className="compare">
        <thead><tr><th>Measure</th><th>Power</th><th>Probes</th></tr></thead>
        <tbody>
          <tr><th>Voltage (V)</th><td>On</td><td>Across the part, one each side</td></tr>
          <tr><th>Resistance (Ω)</th><td>Off, battery disconnected</td><td>Across the part</td></tr>
          <tr><th>Continuity (beep)</th><td>Off, battery disconnected</td><td>Either end of a wire or joint</td></tr>
          <tr><th>Current (mA)</th><td>On</td><td>In line: open the circuit and let the meter bridge the gap</td></tr>
        </tbody>
      </table></div>
      <p>The black lead stays in the socket marked <strong>COM</strong>. The red lead goes in <strong>VΩ</strong> for voltage and resistance, and in <strong>mA</strong> or <strong>10A</strong> for current.</p>
    </Prose>
    <TryIt lesson={ID} title="Measure a live circuit" goals={[
      ['Measure the battery voltage: volts, red on A, black on E.', s.mode === 'volts' && across(s, 'A', 'E') && real],
      ['Measure the voltage across the lit LED.', s.mode === 'volts' && across(s, 'D', 'E') && real],
      ['Disconnect the battery and measure the resistor.', s.mode === 'ohms' && !s.power && across(s, 'C', 'D')],
      ['Check that the solder joint has continuity.', s.mode === 'ohms' && !s.power && across(s, 'B', 'C')],
      ['Reconnect the battery and measure the current. Open the switch and use the meter to bridge the gap.', s.mode === 'amps' && s.power && !s.closed && across(s, 'A', 'B') && real],
    ]}>
      <MeterBench state={s} change={patch => set({ ...s, ...patch })} />
    </TryIt>
    <Prose>
      <h2>Habits that save meters</h2>
      <ul>
        <li>Move the red lead back to VΩ as soon as you finish measuring current. The next person to touch a battery will thank you.</li>
        <li>If your meter isn’t auto-ranging, start on a range higher than you expect.</li>
        <li>Hold the probes by the plastic, behind the finger guards.</li>
        <li>Measure a battery you trust first. If that reads wrong, suspect the meter.</li>
        <li>Low-voltage DC only. Mains needs a properly rated meter and proper training.</li>
      </ul>
      <p>Then use it on circuits that don’t work, at the <Link to="/projects/fault-finder">Fault-finding bench</Link>.</p>
    </Prose>
  </Lesson>
}
