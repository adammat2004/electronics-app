import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import { bleCurrent, years } from '../sim/network'
import type { Question } from '../components/Quiz'

const ID = 'bluetooth-le'
const QUIZ: Question[] = [
  { text: 'Why does a BLE tag last a year on a coin cell?', opts: ['Its battery is huge', 'Its radio is off almost all the time', 'It uses no radio'], right: 1, why: 'It wakes for about 3 thousandths of a second, says hello and sleeps again.' },
  { text: 'In GATT, what is a characteristic?', opts: ['One value you can read, write or be notified about', 'The device’s name', 'The signal strength'], right: 0, why: 'Characteristics are grouped into services. A battery service holds a battery level characteristic.' },
  { text: 'You want to stream video. Is BLE a good choice?', opts: ['Yes', 'No, use Wi-Fi'], right: 1, why: 'BLE is made for small, occasional values. Wi-Fi carries hundreds of times more.' },
]

export default function BluetoothLe() {
  const [ms, setMs] = useState(100)
  const [way, setWay] = useState<'read' | 'notify' | null>(null)
  const life = years(220, bleCurrent(ms))
  const messages = way === 'read' ? 7200 : 24
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Wi-Fi would empty a coin cell in an hour or two. Bluetooth Low Energy can run on one for over a year, because it hardly ever says anything.">
    <Prose>
      <h2>Hello, I’m here</h2>
      <p>A BLE device starts by <strong>advertising</strong>: it sends a tiny packet with its name every so often, then goes back to sleep. Phones nearby listen for those packets. That’s all a lost-key tag does.</p>
      <p>The gap between packets is your choice. A short gap means a phone finds the device quickly. A long one saves the battery.</p>
    </Prose>
    <TryIt lesson={ID} title="Set the advertising gap" goals={[
      ['See how short a coin cell lasts with a 100 ms gap.', ms <= 100],
      ['Make it last more than a year, but still be found within 1.5 seconds.', life > 1 && ms <= 1500],
    ]}>
      <div className="lab-controls"><Slide label="Gap between adverts" value={ms} min={50} max={5000} step={50} unit="ms" onChange={setMs} /></div>
      <Metrics items={[['Average current', `${bleCurrent(ms).toFixed(0)} µA`], ['Coin cell lasts', life < 1 ? `${Math.round(life * 365)} days` : `${life.toFixed(1)} years`, life > 1 ? 'good' : 'bad'], ['Found within about', `${(ms / 1000).toFixed(1)} s`, ms <= 1500 ? 'good' : 'bad']]} />
      <p className="lab-note">A CR2032 holds about 220 mAh. The model uses 15 µC for each advert and 2 µA asleep, which is typical of a modern BLE chip.</p>
    </TryIt>
    <Prose>
      <h2>Services and characteristics</h2>
      <p>Once a phone connects, the device offers a menu called <strong>GATT</strong>. It’s sorted into <strong>services</strong>, and each holds <strong>characteristics</strong>, which are single values:</p>
      <pre className="http">{'Heart Rate service\n  Heart Rate Measurement    notify\nBattery service\n  Battery Level             read, notify'}</pre>
      <p>Standard services have agreed numbers, so any app understands a heart-rate strap from any maker. For your own gadget you make up a long random number, a <strong>UUID</strong>.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Ask or be told?" goals={[
      ['A door sensor changes 24 times a day. See what checking it every 12 seconds costs.', way === 'read'],
      ['Let the sensor speak up only when the door moves.', way === 'notify'],
    ]}>
      <Choice label="How the phone learns about the door" value={way} options={[['read', 'Read it every 12 s'], ['notify', 'Subscribe to notifications']] as const} onChange={setWay} />
      {way && <Metrics items={[['Messages a day', messages.toLocaleString('en'), way === 'notify' ? 'good' : 'bad'], ['Door news arrives', way === 'read' ? 'up to 12 s late' : 'at once', way === 'notify' ? 'good' : 'bad']]} />}
    </TryIt>
    <Prose>
      <h2>On an ESP32</h2>
      <p>The ESP32 has BLE built in, and the Arduino BLE library follows the same shape: make a server, add a service, add a characteristic, start advertising. Test it with a free phone app such as nRF Connect, which shows you every service it finds.</p>
      <div className="tip">Anyone in range can connect to an unprotected device. If a characteristic opens a lock, turn on pairing with encryption.</div>
    </Prose>
  </Lesson>
}
