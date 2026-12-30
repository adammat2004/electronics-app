import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Field, Outcomes, Prose, Tick, TryIt } from '../components/LessonKit'
import NodeMap from '../components/NodeMap'
import { topicMatches } from '../sim/network'
import type { Question } from '../components/Quiz'

const ID = 'mqtt'
const QUIZ: Question[] = [
  { text: 'How does a sensor know which phones want its readings?', opts: ['It keeps a list', 'It doesn’t. The broker knows', 'It asks the router'], right: 1, why: 'Senders and receivers only know the broker. You can add a tenth phone without touching the sensor.' },
  { text: 'Which filter gets the temperature of every room, and nothing else?', opts: ['home/#', 'home/+/temperature', 'home/temperature'], right: 1, why: '+ stands for exactly one level. # would bring in everything else as well.' },
  { text: 'A phone opens the app and sees nothing until the lamp next changes. What’s missing?', opts: ['The retain flag', 'A faster broker', 'A longer topic'], right: 0, why: 'The broker keeps the last retained message and gives it to each new subscriber at once.' },
]
const MESSAGES = [['home/kitchen/temperature', '21.4'], ['home/kitchen/light', 'on'], ['home/bedroom/temperature', '18.9'], ['home/bedroom/window', 'closed'], ['garden/shed/temperature', '6.2']] as const
const got = (filter: string) => MESSAGES.filter(([t]) => topicMatches(filter.trim(), t)).map(([t]) => t)

export default function Mqtt() {
  const [filter, setFilter] = useState('home/kitchen/light')
  const [retain, setRetain] = useState(false)
  const [will, setWill] = useState(false)
  const mine = got(filter)
  const is = (...topics: string[]) => mine.length === topics.length && topics.every(t => mine.includes(t as typeof mine[number]))
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="With web requests, the phone has to keep asking “anything new?”. MQTT turns that around. Devices post messages to a broker, and it delivers them the moment they arrive to everyone who asked.">
    <Prose>
      <h2>Publish and subscribe</h2>
      <p>Every message has a <strong>topic</strong>, written like a folder path, such as <code className="code-inline">home/kitchen/temperature</code>. A device <strong>publishes</strong> to a topic. Others <strong>subscribe</strong> to the topics they care about. In the middle sits the <strong>broker</strong>, often a program called Mosquitto on a Raspberry Pi.</p>
      <p>A subscription can use two wildcards:</p>
      <ul>
        <li><code className="code-inline">+</code> stands for any one level: <code className="code-inline">home/+/light</code></li>
        <li><code className="code-inline">#</code> stands for everything from there on, and only goes at the end: <code className="code-inline">home/#</code></li>
      </ul>
    </Prose>
    <TryIt lesson={ID} title="Subscribe to what you need" goals={[
      ['Get the kitchen temperature and nothing else.', is('home/kitchen/temperature')],
      ['Get the temperature of both rooms in the home, but not the shed.', is('home/kitchen/temperature', 'home/bedroom/temperature')],
      ['Get everything about the home in one subscription.', is('home/kitchen/temperature', 'home/kitchen/light', 'home/bedroom/temperature', 'home/bedroom/window')],
    ]}>
      <div className="lab-controls"><Field label="Your phone subscribes to" value={filter} onChange={setFilter} /></div>
      <Outcomes items={MESSAGES.map(([t, v]) => [t, mine.includes(t) ? `${v}, delivered` : 'not for you', mine.includes(t)])} />
      <p className="lab-note" role="status">{mine.length} of {MESSAGES.length} messages reach your phone. Capital letters count, and there’s no slash at the start.</p>
    </TryIt>
    <Prose>
      <h2>What about devices that weren’t listening?</h2>
      <p>A broker normally forgets a message as soon as it’s delivered. Two options fix the gaps that leaves:</p>
      <ul>
        <li><strong>Retain:</strong> the broker keeps the latest message on a topic and hands it to anyone who subscribes later.</li>
        <li><strong>Last will:</strong> a message the device leaves with the broker when it connects. If the device drops off, the broker sends it for them.</li>
      </ul>
    </Prose>
    <TryIt lesson={ID} first={3} title="Open the app at the wrong moment" goals={[
      ['Make a phone that joins late see the right lamp state.', retain],
      ['Make the app notice that the sensor’s battery died an hour ago.', will],
    ]}>
      <NodeMap height={210} label="A lamp and a sensor publish to a broker, which delivers to a phone." nodes={[
        { id: 'l', x: 86, y: 52, label: 'Lamp', sub: 'on since 6 pm', tone: 'on' }, { id: 's', x: 86, y: 158, label: 'Sensor', sub: 'battery dead', tone: 'off' },
        { id: 'b', x: 282, y: 105, label: 'Broker', tone: 'on' }, { id: 'p', x: 474, y: 105, label: 'Phone', sub: 'joined just now', tone: retain && will ? 'good' : 'off' },
      ]} links={[{ a: 'l', b: 'b', tone: 'on' }, { a: 's', b: 'b', tone: 'bad' }, { a: 'b', b: 'p', tone: retain || will ? 'good' : 'off' }]} />
      <div className="lab-controls"><Tick label="Lamp sends its state with retain" checked={retain} onChange={setRetain} /><Tick label="Sensor leaves a last will: “offline”" checked={will} onChange={setWill} /></div>
      <Outcomes items={[['Lamp:', retain ? 'on' : 'unknown until someone switches it', retain], ['Sensor:', will ? 'offline since 7 pm' : 'still shows 21.4 °C, an hour out of date', will]]} />
    </TryIt>
    <Prose>
      <h2>Will it arrive?</h2>
      <p>MQTT runs on TCP, but a Wi-Fi drop can still lose a message. So you choose a <strong>quality of service</strong>. QoS 0 sends once. QoS 1 repeats until it’s confirmed, so you might get it twice. QoS 2 makes sure of exactly once and takes the most messages.</p>
      <p>Use 0 for a temperature every minute, and 1 for a door alarm. Build a whole system in <Link to="/projects/smart-home">Smart home messages</Link>.</p>
    </Prose>
  </Lesson>
}
