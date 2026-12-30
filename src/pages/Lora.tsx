import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Prose, Slide, Sort, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import { loraAirtime, loraRange } from '../sim/network'
import type { Question } from '../components/Quiz'

const ID = 'lora'
const QUIZ: Question[] = [
  { text: 'You raise the spreading factor from 7 to 12. What happens?', opts: ['Further and faster', 'Further but much slower', 'Nearer but faster'], right: 1, why: 'Each step doubles the length of every symbol, so the receiver has longer to pick it out of the noise.' },
  { text: 'What does a 1% duty cycle limit mean?', opts: ['You may transmit for 36 seconds in every hour', 'You may use 1% power', '1% of packets are lost'], right: 0, why: '1% of 3,600 seconds is 36. It keeps the shared band usable for everyone.' },
  { text: 'What does LoRaWAN add to LoRa?', opts: ['A network: gateways, addresses and encryption', 'More range', 'Video'], right: 0, why: 'LoRa is the radio signal. LoRaWAN is the system built around it.' },
]
const RADIOS: SortCase[] = [
  ['A camera in the hallway', 'Wi-Fi', 'Only Wi-Fi carries video, and there’s a socket nearby.'],
  ['A heart-rate strap', 'BLE', 'Small values, short range and a tiny battery.'],
  ['A water-level sensor in a reservoir 6 km away', 'LoRa', 'A few bytes an hour over a long distance.'],
  ['A lamp you switch from your phone, with no router', 'BLE', 'The phone connects to it directly.'],
]

export default function Lora() {
  const [sf, setSf] = useState(7)
  const [gap, setGap] = useState(1)
  const [radios, setRadios] = useState<Record<number, string>>({})
  const km = loraRange(sf), air = loraAirtime(sf, 24)
  const duty = air / (gap * 60000) * 100
  const reaches = km >= 4.5
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A LoRa radio can send a few bytes over several kilometres on less power than a torch bulb. The catch is speed: at full range, a sentence takes over a second.">
    <Prose>
      <h2>Slow speech carries further</h2>
      <p>Shouting across a valley, you’d stretch your words. LoRa does the same. It sweeps a tone up through the band for each symbol, and the <strong>spreading factor</strong>, SF7 to SF12, sets how long each sweep lasts. A longer sweep can be picked out from below the noise.</p>
      <p>LoRa uses bands that need no licence, such as 868 MHz in Europe and 915 MHz in the USA. The price is good manners: in Europe most channels allow each device to transmit only 1% of the time.</p>
    </Prose>
    <TryIt lesson={ID} title="Reach the far field" goals={[
      ['The gateway is 4.5 km away. Find the lowest spreading factor that reaches it.', reaches && loraRange(sf - 1) < 4.5],
      ['Go to SF12 and look at the time on air.', sf === 12],
      ['Stay at SF12 and send as often as you can within the 1% limit.', sf === 12 && duty <= 1 && air / ((gap - 1) * 60000) * 100 > 1],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 560 150" role="img" aria-label={`Range ${km.toFixed(1)} kilometres. The gateway is at 4.5.`}>
        <path d="M30 118H545" stroke="#8b7a4e" strokeWidth="3" />
        <path d={`M30 118A${km * 72} ${Math.min(105, km * 24)} 0 0 1 ${30 + km * 72} 118Z`} fill={reaches ? '#0c7a5833' : '#c93a2b22'} stroke={reaches ? '#0c7a58' : '#c93a2b'} strokeWidth="2.5" />
        <circle cx="30" cy="110" r="9" fill="#0b37c4" /><text x="14" y="142" className="small">Sensor</text>
        <path d="M354 118V58M342 118L354 58L366 118" stroke="#23263d" strokeWidth="3.500" fill="none" /><circle cx="354" cy="54" r="7" fill="#f08a24" /><text x="354" y="142" textAnchor="middle" className="small">Gateway, 4.5 km</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Spreading factor" value={sf} min={7} max={12} text={`SF${sf}`} onChange={setSf} />
        <Slide label="Send every" value={gap} min={1} max={15} unit="min" onChange={setGap} />
      </div>
      <Metrics items={[['Range', `${km.toFixed(1)} km`, reaches ? 'good' : 'bad'], ['Time on air', air < 1000 ? `${air.toFixed(0)} ms` : `${(air / 1000).toFixed(1)} s`], ['Duty cycle', `${duty.toFixed(2)}%`, duty <= 1 ? 'good' : 'bad']]} />
      <p className="lab-note">For 24 bytes at 125 kHz. Range is a rough figure for open country with a low antenna. Hills and buildings shorten it a lot.</p>
    </TryIt>
    <TryIt lesson={ID} first={3} title="Wi-Fi, BLE or LoRa?" goals={[['Choose a radio for each job.', sorted(RADIOS, radios)]]}>
      <Sort cases={RADIOS} options={['Wi-Fi', 'BLE', 'LoRa']} answers={radios} onAnswer={setRadios} />
    </TryIt>
    <Prose>
      <h2>From radio to network</h2>
      <p>Two LoRa boards can talk straight to each other. For more than a few sensors, use <strong>LoRaWAN</strong>. Sensors send to any <strong>gateway</strong> in range, and the gateway passes messages to a server over the internet. The Things Network has free public gateways in many towns.</p>
      <div className="tip">Always connect the antenna before you power a LoRa board. Without one, the transmitter’s power bounces back and can damage it.</div>
    </Prose>
  </Lesson>
}
