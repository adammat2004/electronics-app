import { useMemo, useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Prose, Slide, Sort, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import { sendPackets } from '../sim/network'
import type { Question } from '../components/Quiz'

const ID = 'tcp-udp'
const QUIZ: Question[] = [
  { text: 'You’re sending a firmware update. Which do you use?', opts: ['TCP', 'UDP'], right: 0, why: 'One missing byte ruins firmware, so you need every packet, in order.' },
  { text: 'What is a port number for?', opts: ['Choosing which program on the device gets the message', 'Setting the speed', 'Naming the network'], right: 0, why: 'The address finds the device. The port finds the program.' },
  { text: '“Connection refused” usually means…', opts: ['the device is off', 'the device answered, but nothing is listening on that port', 'the cable is broken'], right: 1, why: 'A device that’s off gives no answer at all, so you’d get a timeout.' },
]
const JOBS: SortCase[] = [
  ['A web page from your ESP32', 'TCP', 'HTTP runs on TCP. A page with holes in it is no use.'],
  ['Live audio from a baby monitor', 'UDP', 'A late sound is worse than a missing one. Skip it and move on.'],
  ['A joystick steering a robot 50 times a second', 'UDP', 'The next position arrives in 20 ms, so an old one isn’t worth resending.'],
  ['Saving a reading to a database', 'TCP', 'You want to know that it arrived.'],
]

export default function TcpUdp() {
  const [protocol, setProtocol] = useState<'tcp' | 'udp'>('udp')
  const [loss, setLoss] = useState(0)
  const [jobs, setJobs] = useState<Record<number, string>>({})
  const r = useMemo(() => sendPackets(protocol, loss / 100), [protocol, loss])
  const text = r.arrived.map((ok, i) => ok ? 'The door is open now'[i] : '·').join('')
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Networks chop everything into small packets, and some get lost. TCP notices and sends them again. UDP doesn’t look back. Each is right for different jobs.">
    <Prose>
      <h2>A phone call or a postcard</h2>
      <p><strong>TCP</strong> is like a phone call. The two sides say hello first, every packet is confirmed, and anything missing is sent again. The receiver gets everything, in order, but has to wait for repeats.</p>
      <p><strong>UDP</strong> is like a postcard. Send it and forget it. It’s quick and simple, and now and then one never arrives.</p>
      <p>Both use a <strong>port</strong>, a number that says which program should get the message. A web page is normally on port 80, or 443 when it’s encrypted. SSH uses 22.</p>
    </Prose>
    <TryIt lesson={ID} title="Send a message over a bad link" goals={[
      ['Use UDP with at least 20% loss, and see letters go missing.', protocol === 'udp' && loss >= 20 && r.missing > 0],
      ['Switch to TCP at the same loss. Everything arrives. Look at what it cost.', protocol === 'tcp' && loss >= 20],
      ['See what TCP does on a terrible link: make the message take over a second.', protocol === 'tcp' && r.ms > 1000],
    ]}>
      <div className="lab-controls">
        <Choice label="Protocol" value={protocol} options={[['udp', 'UDP'], ['tcp', 'TCP']] as const} onChange={setProtocol} />
        <Slide label="Packets lost" value={loss} min={0} max={60} step={5} unit="%" onChange={setLoss} />
      </div>
      <pre className="http" aria-label="Message received">{text}</pre>
      <div className="samples" role="img" aria-label={`${20 - r.missing} of 20 packets arrived.`}>{r.arrived.map((ok, i) => <span key={i} className={ok ? 'on' : undefined}>{i + 1}</span>)}</div>
      <Metrics items={[['Arrived', `${20 - r.missing} of 20`, r.missing ? 'bad' : 'good'], ['Packets sent', `${r.sent}`], ['Time taken', `${r.ms} ms`, r.ms > 500 ? 'bad' : undefined]]} />
    </TryIt>
    <TryIt lesson={ID} first={3} title="Pick the protocol" goals={[['Match all four jobs.', sorted(JOBS, jobs)]]}>
      <Sort cases={JOBS} options={['TCP', 'UDP']} answers={jobs} onAnswer={setJobs} />
    </TryIt>
    <Prose>
      <h2>Reading the errors</h2>
      <ul>
        <li><strong>Timeout:</strong> no answer. The address is wrong, the device is off, or a firewall is dropping the packets.</li>
        <li><strong>Connection refused:</strong> the device is there, but no program is listening on that port. Check the port number and that the server is running.</li>
        <li><strong>Unknown host:</strong> the name couldn’t be turned into an address. Try the IP address instead.</li>
      </ul>
      <p>Start with <code className="code-inline">ping</code>, which only asks a device whether it’s there. If ping works and the page doesn’t, the problem is the port or the program.</p>
    </Prose>
  </Lesson>
}
