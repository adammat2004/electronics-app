import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide, Tick } from '../components/LessonKit'
import { antennaMatch, fresnel, pathLoss, quarterWave } from '../sim/signals'

const INITIAL = { mm: 164, station: 2, farm: 2, rate: 100, power: 14, txGain: 2, rxGain: 2, leaves: false, every: 1 }
const MHZ = 868, KM = 5, RIDGE = 38, BASE = 40, WANTED = 15, LIMIT = 16
/** The weakest signal the receiver can hear, by kilobits per second. Slower bits are easier to catch. */
const HEARS: Record<string, number> = { 100: -99, 19.2: -106, 4.8: -112, 1.2: -118 }

export default function RadioLink() {
  const [s, change, reset] = useExperiment('radio-link', INITIAL)
  const match = antennaMatch(s.mm, MHZ), wire = 10 * Math.log10(match)
  const radius = fresnel(KM, MHZ), clearance = BASE + (s.station + s.farm) / 2 - RIDGE, clear = clearance / radius
  // Loss over a single edge, which fades to nothing once 60% of the zone is clear.
  const v = -clear * Math.SQRT2, edge = v < -.78 ? 0 : 6.9 + 20 * Math.log10(Math.sqrt((v - .1) ** 2 + 1) + v - .1)
  const leaf = s.leaves ? 18 : 0, space = pathLoss(KM, MHZ)
  const received = s.power + s.txGain + s.rxGain + wire - space - edge - leaf, margin = received - HEARS[s.rate]
  const radiated = s.power + s.txGain
  const airtime = 900 / (s.rate * 1000), duty = airtime / (s.every * 60) * 100
  const cut = match < .95 ? `Only ${(match * 100).toFixed(0)}% of the power leaves the wire. A quarter wave at 868 MHz is about ${Math.round(quarterWave(MHZ))} mm.` : null
  const path = cut ?? (clear < .6 ? `Only ${(clear * 100).toFixed(0)}% of the zone is clear of the ridge. You want 60%.` : null)
  const legal = radiated > LIMIT ? `${radiated} dBm leaves the antenna. The limit is ${LIMIT}. Turn the power down, or put the big antenna at the farm.` : null
  const strong = path ?? legal ?? (margin < WANTED ? `The margin is ${margin.toFixed(0)} dB. You want ${WANTED}.` : null)
  const steps: Experiment[] = [
    {
      title: 'Cut the antenna',
      body: 'A weather station stands on a hill 5 km from a farm, on the far side of a valley. Both radios use 868 MHz and a straight wire as an antenna. The wires came with the kit and were cut for a different band.',
      task: 'Trim the wire until at least 95% of the power is radiated.',
      hint: '300 ÷ 868 gives the wavelength in metres. Take a quarter of it, then 5% off.',
      error: cut,
      success: 'Cut a little long at first and trim. It’s hard to add wire back on.',
    },
    {
      title: 'Clear the ridge',
      body: 'You can just see the farm over a ridge halfway. For radio that isn’t enough. The wave spreads into a cigar shape between the antennas, called the Fresnel zone, and anything that pokes into it steals power.',
      task: 'Raise the two poles until 60% of the zone’s radius is clear.',
      hint: 'The middle of the path rises by the average of the two poles. You need about 21 metres in total.',
      error: path,
      success: 'The last metres made the difference between “I can see it” and “it works”.',
    },
    {
      title: 'Slow down',
      body: `Now add it all up. The bars show each gain and loss. The result has to beat the weakest signal the receiver can hear, with ${WANTED} dB to spare for rain and bad days.`,
      task: `Get a margin of at least ${WANTED} dB. More than the legal power isn’t an option.`,
      hint: 'A slower data rate lets the receiver collect more energy for each bit.',
      error: strong,
      success: 'Weather data is a few dozen bytes. It never needed 100,000 bits a second.',
    },
    {
      title: 'Then summer comes',
      body: 'In May the trees near the farm grow leaves, and wet leaves absorb radio. 18 dB disappears. A directional Yagi antenna has 12 dBi of gain, but the legal limit counts what leaves the sending antenna, gain included.',
      task: `With the leaves out, get back to ${WANTED} dB without breaking the ${LIMIT} dBm limit.`,
      hint: 'Put the Yagi on the receiving side, where it transmits nothing.',
      error: !s.leaves ? 'Let the leaves grow first.' : strong,
      success: 'Gain works both ways, but only the sender has a limit. A directional receiver also hears less noise from behind.',
    },
    {
      title: 'Share the air',
      body: 'The band belongs to everyone, so each device may send for only 1% of the time. The station sends 100 bytes each time, and the farm wants fresh data every minute.',
      task: 'Send every minute, stay under 1% and keep the summer margin.',
      hint: 'At 1.2 kb/s each message takes three quarters of a second. Try the next rate up.',
      error: !s.leaves ? 'Keep the leaves on the trees.' : s.every > 1 ? 'The farm wants an update every minute.' : duty > 1 ? `You’d be sending ${duty.toFixed(2)}% of the time.` : strong,
      success: 'Fast enough to be polite, slow enough to be heard. That’s a radio engineer’s answer.',
    },
  ]
  const y = (m: number) => 200 - (m - 10) * 3.1, farmX = 520, hillX = 40
  const bars: [string, number][] = [['Transmitter', s.power], ['Antennas', s.txGain + s.rxGain + wire], ['5 km of air', -space], ['Ridge', -edge], ['Leaves', -leaf]]
  return <Lab id="radio-link" steps={steps} reset={reset} hardware={<>
    <p>You need two microcontroller boards with an RFM69 (868 MHz in Europe, 915 MHz in America) and some solid copper wire.</p>
    <ol>
      <li>Cut two pieces of wire to 82 mm and solder one to each module’s antenna pad. Keep them straight and upright.</li>
      <li>Send a counter once a second from one board. On the other, print the counter and the signal strength (RSSI) of each message.</li>
      <li>Walk away with one board and note the RSSI every 50 metres. Each doubling of the distance should cost about 6 dB in the open, and more near the ground.</li>
      <li>Hold it above your head and watch the RSSI rise.</li>
      <li>Look up the rules for your country before you add a larger antenna. Don’t climb roofs or trees for a test, and keep poles well away from power lines.</li>
    </ol>
  </>}>
    <svg className="lab-diagram" viewBox="0 0 560 230" role="img" aria-label={`Side view of the valley. The path clears the ridge by ${clearance.toFixed(1)} metres, which is ${(clear * 100).toFixed(0)} percent of the Fresnel zone.`}>
      <path d={`M0 ${y(BASE)}H60C110 ${y(BASE)} 120 212 180 205S250 ${y(RIDGE)} 280 ${y(RIDGE)}S330 214 390 208S450 ${y(BASE)} 500 ${y(BASE)}H560V230H0Z`} fill="#d5dccb" stroke="#77836a" strokeWidth="2" />
      <ellipse cx="280" cy={(y(BASE + s.station) + y(BASE + s.farm)) / 2} rx="240" ry={radius * 3.1} transform={`rotate(${Math.atan2(y(BASE + s.farm) - y(BASE + s.station), farmX - hillX) * 180 / Math.PI} 280 ${(y(BASE + s.station) + y(BASE + s.farm)) / 2})`} fill={clear >= .6 ? '#0c7a5822' : '#c93a2b22'} stroke={clear >= .6 ? '#0c7a58' : '#c93a2b'} strokeWidth="1.5" strokeDasharray="6 5" />
      <path d={`M${hillX} ${y(BASE + s.station)}L${farmX} ${y(BASE + s.farm)}`} stroke="#0b37c4" strokeWidth="2" />
      <path d={`M${hillX} ${y(BASE)}V${y(BASE + s.station)}M${farmX} ${y(BASE)}V${y(BASE + s.farm)}`} stroke="#22283a" strokeWidth="4" />
      {s.leaves && [430, 452, 474].map(x => <circle key={x} cx={x} cy={y(BASE) - 8 + Math.abs(x - 474) / 3} r="14" fill="#5c9a4c" />)}
      <text x="20" y="222">Station</text><text x="545" y="222" textAnchor="end">Farm</text><text x="280" y="222" textAnchor="middle">Ridge</text>
    </svg>
    <div className="lab-controls">
      <Slide label="Antenna wire" value={s.mm} min={50} max={180} unit="mm" onChange={v => change({ mm: v })} />
      <Slide label="Pole at the station" value={s.station} min={2} max={12} unit="m" onChange={v => change({ station: v })} />
      <Slide label="Pole at the farm" value={s.farm} min={2} max={15} unit="m" onChange={v => change({ farm: v })} />
      <Pick label="Data rate" value={s.rate} options={[[100, '100 kb/s'], [19.2, '19.2 kb/s'], [4.8, '4.8 kb/s'], [1.2, '1.2 kb/s']]} onChange={v => change({ rate: v })} />
      <Pick label="Send every" value={s.every} options={[[1, '1 minute'], [5, '5 minutes']]} onChange={v => change({ every: v })} />
    </div>
    <div className="lab-controls">
      <Pick label="Transmit power" value={s.power} options={[[4, '4 dBm (2.5 mW)'], [10, '10 dBm (10 mW)'], [14, '14 dBm (25 mW)'], [20, '20 dBm (100 mW)']]} onChange={v => change({ power: v })} />
      <Pick label="Station’s antenna" value={s.txGain} options={[[2, 'Wire, 2 dBi'], [12, 'Yagi, 12 dBi']]} onChange={v => change({ txGain: v })} />
      <Pick label="Farm’s antenna" value={s.rxGain} options={[[2, 'Wire, 2 dBi'], [12, 'Yagi, 12 dBi']]} onChange={v => change({ rxGain: v })} />
      <Tick label="Leaves on the trees" checked={s.leaves} onChange={v => change({ leaves: v })} />
    </div>
    <Metrics items={[...bars.map(([n, value]) => [n, `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(0)} dB`] as [string, string]), ['Arrives at', `${received.toFixed(0)} dBm`], ['Receiver hears', `${HEARS[s.rate]} dBm`], ['Margin', `${margin.toFixed(0)} dB`, margin >= WANTED ? 'good' : 'bad'], ['Leaves the antenna', `${radiated} dBm`, radiated <= LIMIT ? 'good' : 'bad'], ['On the air', `${duty.toFixed(2)}% of the time`, duty <= 1 ? 'good' : 'bad']]} />
    <p className="lab-note">The hills aren’t to scale: heights are stretched. The limits are typical European ones for this band, slightly rounded.</p>
  </Lab>
}
