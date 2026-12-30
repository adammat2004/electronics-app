import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, Sort, TryIt } from '../components/LessonKit'
import NodeMap from '../components/NodeMap'
import { sorted, type SortCase } from '../content/sort'
import { hosts, maskOf, sameNetwork } from '../sim/network'
import type { Question } from '../components/Quiz'

const ID = 'ip-addresses'
const QUIZ: Question[] = [
  { text: 'A sensor is 192.168.1.50/24. Which address can it talk to directly?', opts: ['192.168.2.50', '192.168.1.7', '10.0.0.50'], right: 1, why: '/24 means the first three numbers name the network, so they must match.' },
  { text: 'A device needs to reach something outside its network. Where does it send the packet?', opts: ['To every device', 'To its gateway, the router', 'Nowhere'], right: 1, why: 'The router sits on both networks and passes it on.' },
  { text: 'What does DNS do?', opts: ['Turns a name into an address', 'Hands out addresses', 'Blocks strangers'], right: 0, why: 'DHCP hands addresses out. DNS looks names up.' },
  { text: 'Your sensor’s address changed overnight and your app lost it. What’s the best fix?', opts: ['Restart the app daily', 'Reserve its address in the router', 'Buy a new sensor'], right: 1, why: 'A DHCP reservation gives the same device the same address every time.' },
]

const PLACES: SortCase[] = [
  ['192.168.1.42', 'Private', 'Addresses that start 192.168 are only for use inside a home or office.'],
  ['10.0.5.9', 'Private', 'Everything from 10.0.0.0 to 10.255.255.255 is private.'],
  ['8.8.8.8', 'Public', 'That’s one of Google’s DNS servers. There’s only one 8.8.8.8 on the internet.'],
  ['172.20.0.3', 'Private', '172.16 to 172.31 is the third private range.'],
]
const PREFIXES = [[16, '/16'], [24, '/24'], [26, '/26'], [28, '/28']] as const

export default function IpAddresses() {
  const [net, setNet] = useState(0)
  const [last, setLast] = useState(20)
  const [prefix, setPrefix] = useState(24)
  const [size, setSize] = useState(24)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const ip = `192.168.${net}.${last}`, phone = '192.168.1.20', router = '192.168.1.1'
  const clash = ip === phone || ip === router
  const reach = !clash && last > 0 && last < 255 && sameNetwork(ip, phone, prefix)
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="You’ve typed an address like 192.168.1.42 to open a board’s web page. Those four numbers say which network a device is on and which device it is, and most “it won’t connect” problems start there.">
    <Prose>
      <h2>Street and house number</h2>
      <p>An IP address has two parts. The front names the <strong>network</strong>, like a street. The rest names the <strong>device</strong>, like a house number. The number after the slash says where the split is, counted in bits. Each of the four numbers is 8 bits, so <code className="code-inline">/24</code> means the first three are the street.</p>
      <p>Devices on the same street talk directly. For anywhere else they hand the packet to the <strong>gateway</strong>, which is your router.</p>
      <p>You’ll also see the split written as a <strong>subnet mask</strong>: /24 is 255.255.255.0.</p>
    </Prose>
    <TryIt lesson={ID} title="Put a sensor on the network" goals={[
      ['The sensor can’t reach the phone. Change its address so it can, keeping /24.', reach && prefix === 24],
      ['Give the sensor the phone’s address and see why every address must be different.', ip === phone],
      ['Move it back to 192.168.0.20 and reach the phone by changing only the prefix.', reach && net === 0 && last === 20],
    ]}>
      <NodeMap label={`Sensor ${ip} ${reach ? 'can' : 'cannot'} reach the phone at ${phone}.`} nodes={[
        { id: 's', x: 90, y: 165, label: 'Sensor', sub: ip, tone: reach ? 'good' : 'bad' },
        { id: 'r', x: 280, y: 55, label: 'Router', sub: router, tone: 'on' },
        { id: 'p', x: 470, y: 165, label: 'Phone', sub: phone, tone: 'on' },
      ]} links={[{ a: 's', b: 'p', tone: reach ? 'good' : 'bad' }, { a: 'r', b: 'p', tone: 'on' }]} />
      <div className="lab-controls">
        <Slide label="Third number" value={net} min={0} max={3} onChange={setNet} />
        <Slide label="Last number" value={last} min={1} max={60} onChange={setLast} />
        <Pick label="Prefix" value={prefix} options={PREFIXES} onChange={setPrefix} />
      </div>
      <p className={`verdict ${reach ? 'good' : 'bad'}`} role="status">{clash ? 'Two devices have this address. Packets reach one or the other, and both seem to work only now and then.' : reach ? `With ${maskOf(prefix)}, both are on the same network.` : `With ${maskOf(prefix)}, the sensor thinks the phone is on another network.`}</p>
    </TryIt>
    <Prose>
      <h2>Who hands them out</h2>
      <p>You rarely set addresses by hand. When a device joins, the router lends it one using <strong>DHCP</strong>, along with the gateway’s address and a <strong>DNS</strong> server to look up names. The loan runs out, so the address can change. If other devices need to find yours, reserve its address in the router’s settings.</p>
      <p>A bigger prefix leaves fewer bits for devices. That’s useful for keeping, say, cameras on a small network of their own.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Size a network" goals={[['Pick the smallest network that fits 40 sensors.', size === 26]]}>
      <div className="lab-controls"><Pick label="Network size" value={size} options={PREFIXES} onChange={setSize} /></div>
      <Metrics items={[['Mask', maskOf(size)], ['Room for', `${hosts(size).toLocaleString('en')} devices`, hosts(size) >= 40 ? 'good' : 'bad']]} />
      <p className="lab-note">{32 - size} bits are left, which makes {2 ** (32 - size)} addresses. The first names the network and the last reaches everyone at once, so neither can belong to a device.</p>
    </TryIt>
    <Prose>
      <h2>Private and public</h2>
      <p>There are far more gadgets than addresses, so homes reuse the same <strong>private</strong> ranges. Your router has one <strong>public</strong> address and swaps it in for everyone, which is called <strong>NAT</strong>. It’s also why nobody outside can reach your sensor unless you let them.</p>
    </Prose>
    <TryIt lesson={ID} first={4} title="Inside or outside?" goals={[['Sort the four addresses.', sorted(PLACES, answers)]]}>
      <Sort cases={PLACES} options={['Private', 'Public']} answers={answers} onAnswer={setAnswers} />
    </TryIt>
  </Lesson>
}
