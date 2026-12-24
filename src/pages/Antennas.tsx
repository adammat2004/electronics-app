import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { antennaMatch, pathLoss, quarterWave, wavelength } from '../sim/signals'
import type { Question } from '../components/Quiz'

const ID = 'antennas'
const QUIZ: Question[] = [
  { text: 'Roughly how long is a quarter-wave antenna for 2.4 GHz?', opts: ['3 cm', '30 cm', '3 m'], right: 0, why: 'The wave is 12.5 cm long, and a quarter of that is about 3 cm. That’s why Wi-Fi antennas are so small.' },
  { text: 'You move twice as far away, with nothing in between. How does the signal change?', opts: ['Half the power', 'A quarter of the power (−6 dB)', 'No power'], right: 1, why: 'The power spreads over a sphere, and twice the radius has four times the area.' },
  { text: 'What does an antenna with a gain of 10 dBi do?', opts: ['Adds power from a battery', 'Concentrates the same power in one direction', 'Filters noise'], right: 1, why: 'Like the reflector in a torch: brighter ahead, darker everywhere else. You have to aim it.' },
]
const BANDS = [[433, '433 MHz'], [868, '868 MHz'], [2400, '2,400 MHz']] as const
const SENSITIVITY = -110

export default function Antennas() {
  const [mm, setMm] = useState(120)
  const [band, setBand] = useState<number>(868)
  const [km, setKm] = useState(1)
  const [power, setPower] = useState(0)
  const [gain, setGain] = useState(2)
  const [air, setAir] = useState<number>(2400)
  const match = antennaMatch(mm, band), ideal = quarterWave(band)
  const loss = pathLoss(km, air), received = power + 2 + gain - loss, margin = received - SENSITIVITY
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A bit of wire of the right length can double your range for nothing. The wrong length can waste nine tenths of your power. You’ll cut one, then add up whether a signal will get there.">
    <Prose>
      <h2>Cut to fit the wave</h2>
      <p>Radio waves travel at the speed of light, so their length depends only on their frequency:</p>
      <div className="formula">wavelength in metres = 300 ÷ frequency in MHz</div>
      <p>A straight wire works best at a <strong>quarter of a wavelength</strong>, standing over a ground plane such as the circuit board’s ground. Current sloshes up and down it in step with the wave. In a real wire the wave is a little slower, so cut it about 5% shorter.</p>
    </Prose>
    <TryIt lesson={ID} title="Cut an antenna" goals={[
      ['For 868 MHz, trim the wire until at least 95% of the power goes out.', band === 868 && match >= .95],
      ['Switch to 433 MHz and find the right length again.', band === 433 && match >= .95],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 560 120" role="img" aria-label={`A wire ${mm} millimetres long. The best length is ${ideal.toFixed(0)} millimetres.`}>
        <rect x="20" y="42" width="64" height="40" rx="4" fill="#0b37c4" /><text x="52" y="68" textAnchor="middle" fill="#fff" style={{ fill: '#fff' }}>Radio</text>
        <path d={`M84 62H${84 + mm * 2}`} stroke={match > .9 ? '#0c7a58' : '#c76a1b'} strokeWidth="6" strokeLinecap="round" />
        <path d={`M84 92H${84 + mm * 2}`} stroke="#59617a" strokeWidth="1.5" /><text x={84 + mm} y="112" textAnchor="middle">{mm} mm</text>
      </svg>
      <div className="lab-controls">
        <Pick label="Radio" value={band} options={BANDS.slice(0, 2)} onChange={setBand} />
        <Slide label="Wire length" value={mm} min={40} max={220} unit="mm" onChange={setMm} />
      </div>
      <Metrics items={[['Wavelength', `${(wavelength(band) * 100).toFixed(1)} cm`], ['Power sent out', `${(match * 100).toFixed(0)}%`, match >= .95 ? 'good' : match < .5 ? 'bad' : undefined], ['Reflected back into the radio', `${(100 - match * 100).toFixed(0)}%`]]} />
      <p className="lab-note">Never switch on a powerful transmitter with no antenna connected. All of the power comes back, and it can destroy the output stage.</p>
    </TryIt>
    <Prose>
      <h2>Counting power in decibels</h2>
      <p>Radio power varies so enormously that it’s counted in decibels: +10 dB is ten times the power, +3 dB is double, and −10 dB is a tenth. Written as <strong>dBm</strong>, it’s compared with one milliwatt. So 0 dBm is 1 mW, 20 dBm is 100 mW, and −110 dBm is a hundredth of a billionth of a milliwatt.</p>
      <p>Now multiplying becomes adding. Start with what you send, add the antennas’ gain and take away the loss on the way. That sum is a <strong>link budget</strong>. If the result is above the weakest signal the receiver can hear, the link works. What’s left over is your <strong>margin</strong>.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Will it get there?" goals={[
      ['Double the distance from 1 km to 2 km, and check that it costs 6 dB.', km === 2],
      ['At 10 km, get a margin of at least 10 dB by changing to a lower frequency.', km === 10 && margin >= 10 && air < 2400],
      ['Back on 2,400 MHz at 10 km, get at least 10 dB with antenna gain and power instead.', km === 10 && margin >= 10 && air === 2400],
    ]}>
      <div className="lab-controls">
        <Pick label="Frequency" value={air} options={BANDS} onChange={setAir} />
        <Slide label="Distance" value={km} min={1} max={20} unit="km" onChange={setKm} />
        <Slide label="Transmit power" value={power} min={0} max={20} text={`${power} dBm (${(10 ** (power / 10)).toFixed(0)} mW)`} onChange={setPower} />
        <Pick label="Receiving antenna" value={gain} options={[[2, 'Simple wire, 2 dBi'], [9, 'Small Yagi, 9 dBi'], [15, 'Panel or dish, 15 dBi']] as const} onChange={setGain} />
      </div>
      <Metrics items={[['Sent', `${power} dBm`], ['Antennas', `+${2 + gain} dB`], ['Lost on the way', `−${loss.toFixed(0)} dB`], ['Received', `${received.toFixed(0)} dBm`], ['Margin', `${margin.toFixed(0)} dB`, margin >= 10 ? 'good' : margin < 0 ? 'bad' : undefined]]} />
      <p className="lab-note">The receiver hears down to {SENSITIVITY} dBm. This is for a clear line of sight. Walls, trees, people and rain all take more.</p>
    </TryIt>
    <Prose>
      <h2>Before you transmit</h2>
      <ul>
        <li><strong>Height beats power.</strong> Getting above obstacles often gains more than a transmitter ten times as strong.</li>
        <li><strong>Leave a margin</strong> of 10 to 20 dB for weather, leaves and bad luck.</li>
        <li><strong>Stay legal.</strong> In Europe you may use 433 and 868 MHz without a licence up to a power limit, and the limit includes the antenna’s gain. A better <em>receiving</em> antenna is always allowed.</li>
        <li><strong>Mind the polarisation.</strong> If one antenna stands up, the other should too.</li>
      </ul>
    </Prose>
  </Lesson>
}
