import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import { loraAirtime, loraCurrent, loraRange, years } from '../sim/network'

type Radio = 'none' | 'wifi' | 'ble' | 'lora'
const RADIOS = [['none', 'Choose…'], ['wifi', 'Wi-Fi'], ['ble', 'Bluetooth LE'], ['lora', 'LoRa']] as const
const INITIAL = { tag: 'none' as Radio, camera: 'none' as Radio, soil: 'none' as Radio, sf: 7, minutes: 1, mast: 2 }
const FIELD = 5.2, FAR = 7.5

export default function FarmNetwork() {
  const [s, change, reset] = useExperiment('farm-network', INITIAL)
  const km = loraRange(s.sf, s.mast), lora = s.soil === 'lora'
  const air = loraAirtime(s.sf, 24)
  const duty = air / (s.minutes * 60000) * 100
  const life = years(2400, loraCurrent(s.sf, s.minutes))
  const lowest = [7, 8, 9, 10, 11, 12].find(sf => loraRange(sf, s.mast) >= FAR)
  const steps: Experiment[] = [
    {
      title: 'Tags in the milking parlour',
      body: 'Each cow wears a tag with a coin cell. A phone at the gate reads the tag as the cow walks past, a few metres away. The tags should run for a year or more.',
      task: 'Choose the radio for the cow tags.',
      hint: 'Small values, short range, tiny battery, and a phone at the other end.',
      error: s.tag === 'wifi' ? 'Wi-Fi would flatten a coin cell the same day.' : s.tag === 'lora' ? 'It would work, but phones have no LoRa radio.' : s.tag !== 'ble' ? 'Pick a radio for the cow tags.' : null,
      success: 'Bluetooth Low Energy. Each tag advertises about once a second and any phone can hear it.',
    },
    {
      title: 'A camera on the yard',
      body: 'The yard camera is 60 metres from the house, with power from the barn. It sends live video at about 2 million bits a second.',
      task: 'Choose the radio for the camera.',
      hint: 'Only one of these can carry video.',
      error: s.camera === 'ble' ? 'BLE manages a small fraction of that speed.' : s.camera === 'lora' ? 'LoRa sends a few thousand bits a second at best. One second of video would take minutes.' : s.camera !== 'wifi' ? 'Pick a radio for the camera.' : null,
      success: 'Wi-Fi, with an outdoor access point on the barn. Power isn’t a problem there, so its appetite doesn’t matter.',
    },
    {
      title: 'Soil sensors in the fields',
      body: `The nearest field sensor is ${FIELD} km from the house, where the LoRa gateway stands on a 2 m pole. There’s no power and no phone signal.`,
      task: 'Choose LoRa for the soil sensors and find the lowest spreading factor that reaches the first field.',
      hint: 'Start at SF7 and step up until the green circle passes the first field.',
      error: !lora ? 'Only one of these radios crosses kilometres.' : s.mast !== 2 ? 'Leave the mast at 2 m for now.' : km < FIELD ? `SF${s.sf} reaches ${km.toFixed(1)} km. The field is at ${FIELD} km.` : loraRange(s.sf - 1, s.mast) >= FIELD ? 'It reaches, but a lower spreading factor would too, and save power.' : null,
      success: 'It takes SF12, the slowest there is. That leaves nothing in hand for rain, leaves or a parked tractor.',
    },
    {
      title: 'Two years on two batteries',
      body: 'Each sensor runs on 2,400 mAh. At SF12 every message keeps the radio on for well over a second. Soil dries slowly, so nobody needs a reading every minute.',
      task: 'Still at SF12 with the 2 m mast, set how often to send so the battery lasts 2 years, within the 1% duty limit. Send at least every hour.',
      hint: 'Raise the gap between messages and watch both numbers.',
      error: !lora || s.sf !== 12 ? 'Keep LoRa at SF12 for this step.' : s.mast !== 2 ? 'Leave the mast at 2 m for now.' : duty > 1 ? `The duty cycle is ${duty.toFixed(1)}%. The limit is 1%.` : life < 2 ? `The battery lasts ${life.toFixed(1)} years. Send less often.` : null,
      success: 'The radio is nearly all of the budget. Halve the time on air and the battery lasts almost twice as long.',
    },
    {
      title: 'Raise the mast',
      body: `Now there’s a second field at ${FAR} km, out of reach even at SF12. More transmit power isn’t allowed. A higher gateway is: it sees over hedges and hills.`,
      task: 'Raise the gateway until the far field is in range at SF10 or lower. Then send every 15 minutes or faster and still get 4 years.',
      hint: 'Try the 15 m mast. Use the lowest spreading factor that still reaches.',
      error: !lora ? 'Set the soil sensors back to LoRa.' : km < FAR ? `SF${s.sf} from ${s.mast} m reaches ${km.toFixed(1)} km. The far field is at ${FAR} km.` : s.sf > 10 ? 'It reaches, but slowly. Raise the mast and lower the spreading factor.' : s.minutes > 15 ? 'Send at least every 15 minutes.' : duty > 1 ? `The duty cycle is ${duty.toFixed(1)}%.` : life < 4 ? `The battery lasts ${life.toFixed(1)} years. ${lowest && lowest < s.sf ? `SF${lowest} would reach as well.` : 'Send a little less often.'}` : null,
      success: 'One pole at the house improved every sensor in every field. In radio, height is usually the cheapest upgrade.',
    },
  ]
  const x = (d: number) => 46 + d * 52
  return <Lab id="farm-network" steps={steps} reset={reset} hardware={<>
    <p>Start with two LoRa boards before you plan a farm. Buy the version for your region: 868 MHz in Europe, 915 MHz in the USA.</p>
    <ol>
      <li>Connect an antenna to both boards before anything else.</li>
      <li>With the RadioHead or LoRa library, make one board send a number every 10 seconds and the other print it with its signal strength (RSSI).</li>
      <li>Leave one at home, up high, and walk away with the other. Note where messages stop at SF7. Repeat at SF10.</li>
      <li>Look up a public gateway near you on The Things Network. If there is one, register a board and you have a working LoRaWAN sensor.</li>
      <li>For outdoors, use a waterproof box and lithium AA cells, which cope with frost.</li>
    </ol>
  </>}>
    <svg className="lab-diagram wide-text" viewBox="0 0 560 196" role="img" aria-label={`Gateway mast ${s.mast} metres. ${lora ? `Range ${km.toFixed(1)} kilometres.` : 'No long-range radio yet.'} Fields at ${FIELD} and ${FAR} kilometres.`}>
      <path d="M0 146H560V196H0Z" fill="#dfe9d2" />
      {lora && <path d={`M${x(0)} 146A${km * 52} ${Math.min(120, 30 + km * 10)} 0 0 1 ${x(km)} 146`} fill="#0c7a5822" stroke="#0c7a58" strokeWidth="2.500" strokeDasharray="7 5" />}
      <path d="M20 146V116L46 96L72 116V146Z" fill="#fff" stroke="#23263d" strokeWidth="2.500" />
      <path d={`M80 146V${138 - s.mast * 5}`} stroke="#23263d" strokeWidth="3.500" /><circle cx="80" cy={134 - s.mast * 5} r="6" fill="#f08a24" />
      <rect x="100" y="126" width="26" height="20" fill={s.camera === 'wifi' ? '#0c7a58' : '#a9b1c2'} /><rect x="136" y="130" width="22" height="16" rx="6" fill={s.tag === 'ble' ? '#0c7a58' : '#a9b1c2'} />
      <text x="96" y="168" className="small">Yard and cows</text>
      {[[FIELD, 'Field'], [FAR, 'Far field']].map(([d, name]) => <g key={name}><path d={`M${x(Number(d))} 146v-24`} stroke="#23263d" strokeWidth="3" /><circle cx={x(Number(d))} cy="118" r="8" fill={lora && km >= Number(d) ? '#0c7a58' : '#c93a2b'} /><text x={x(Number(d))} y="168" textAnchor="middle" className="small">{name}</text><text x={x(Number(d))} y="187" textAnchor="middle" className="small">{d} km</text></g>)}
    </svg>
    <div className="lab-controls">
      <Pick label="Cow tags" value={s.tag} options={RADIOS} onChange={tag => change({ tag })} />
      <Pick label="Yard camera" value={s.camera} options={RADIOS} onChange={camera => change({ camera })} />
      <Pick label="Soil sensors" value={s.soil} options={RADIOS} onChange={soil => change({ soil })} />
    </div>
    <div className="lab-controls">
      <Slide label="Spreading factor" value={s.sf} min={7} max={12} text={`SF${s.sf}`} onChange={sf => change({ sf })} />
      <Slide label="Send every" value={s.minutes} min={1} max={60} unit="min" onChange={minutes => change({ minutes })} />
      <Pick label="Gateway mast" value={s.mast} options={[[2, '2 m'], [6, '6 m'], [15, '15 m']] as const} onChange={mast => change({ mast })} />
    </div>
    <Metrics items={lora ? [['Range', `${km.toFixed(1)} km`, km >= FAR ? 'good' : undefined], ['Duty cycle', `${duty.toFixed(2)}%`, duty <= 1 ? 'good' : 'bad'], ['Battery', `${life.toFixed(1)} years`, life >= 2 ? 'good' : 'bad']] : [['Range', '–'], ['Duty cycle', '–'], ['Battery', '–']]} />
    <p className="lab-note">Range is a rough figure for gentle countryside. Always test on the spot.</p>
  </Lab>
}
