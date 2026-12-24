import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'web-requests'
const QUIZ: Question[] = [
  { text: 'Your board answers with 404. What does that mean?', opts: ['The Wi-Fi is down', 'It has no page at that address', 'The lamp is broken'], right: 1, why: 'The board heard you and replied, so the network is fine. The path was wrong.' },
  { text: 'You type 192.168.1.42 on your phone and nothing loads, but it works on your laptop. What do you check first?', opts: ['That the phone is on the same Wi-Fi', 'The LED', 'The baud rate'], right: 0, why: 'Addresses that start with 192.168 only work inside your own network, not over mobile data.' },
  { text: 'Another program wants your temperature. What’s the best thing to send?', opts: ['A web page with headings', 'Just the data, such as JSON', 'A photo'], right: 1, why: 'Programs want plain data. JSON is the usual format.' },
]
interface Reply { path: string; status: number; type: string; body: string }

export default function WebRequests() {
  const [lamp, setLamp] = useState(false)
  const [path, setPath] = useState('/')
  const [log, setLog] = useState<Reply[]>([])
  const reply = log.at(-1)
  const send = () => {
    const p = '/' + path.trim().replace(/^https?:\/\/[^/]*/, '').replace(/^\/+/, '')
    let r: Omit<Reply, 'path'>
    if (p === '/') r = { status: 200, type: 'text/html', body: `<h1>My room</h1><p>Lamp is ${lamp ? 'ON' : 'OFF'}</p>` }
    else if (p === '/lamp?state=on' || p === '/lamp?state=off') {
      setLamp(p.endsWith('on'))
      r = { status: 200, type: 'text/plain', body: `Lamp ${p.endsWith('on') ? 'on' : 'off'}` }
    } else if (p === '/lamp' || p.startsWith('/lamp?')) r = { status: 400, type: 'text/plain', body: 'Say ?state=on or ?state=off' }
    else if (p === '/data') r = { status: 200, type: 'application/json', body: `{"temperature": 21.5, "lamp": ${lamp}}` }
    else r = { status: 404, type: 'text/plain', body: `Not found: ${p}` }
    setLog([...log, { path: p, ...r }])
    setPath(p)
  }
  const got = (test: (r: Reply) => boolean) => log.some(test)
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="When you open a web page, your browser sends a short text message and gets one back. A two-euro Wi-Fi board can answer those messages too, so any phone in the house can be its remote control.">
    <Prose>
      <h2>Ask and answer</h2>
      <p>The one asking is the <strong>client</strong>: your browser. The one answering is the <strong>server</strong>: your board. The language they use is <strong>HTTP</strong>. A request names a <strong>method</strong>, usually GET, and a <strong>path</strong>, such as /lamp. The answer starts with a <strong>status code</strong>: 200 means OK, 404 means there’s nothing at that address.</p>
      <p>To find the board you need its <strong>IP address</strong>, a number your router hands out when it joins. Extra details go after a question mark: <code>/lamp?state=on</code>.</p>
    </Prose>
    <TryIt lesson={ID} title="Talk to a board" goals={[
      ['Ask for the home page at /.', got(r => r.path === '/' && r.status === 200)],
      ['Ask for a page that doesn’t exist and read the status code.', got(r => r.status === 404)],
      ['Switch the lamp on with /lamp?state=on.', got(r => r.path === '/lamp?state=on')],
      ['Ask for the readings as data at /data.', got(r => r.path === '/data')],
    ]}>
      <form className="request-bar" onSubmit={e => { e.preventDefault(); send() }}>
        <span>http://192.168.1.42</span>
        <input aria-label="Path" value={path} onChange={e => setPath(e.target.value)} spellCheck={false} autoCapitalize="none" autoComplete="off" />
        <button type="submit" className="btn btn-primary">Send</button>
      </form>
      <pre className="http" aria-live="polite">{reply ? <><b>→ The browser asks</b>{`\nGET ${reply.path} HTTP/1.1\nHost: 192.168.1.42\n\n`}<b>← The board answers</b>{`\nHTTP/1.1 ${reply.status} ${{ 200: 'OK', 400: 'Bad Request', 404: 'Not Found' }[reply.status]}\nContent-Type: ${reply.type}\n\n${reply.body}`}</> : 'Type a path and press Send.'}</pre>
      <Metrics items={[['Status', reply ? `${reply.status}` : 'None', reply ? reply.status === 200 ? 'good' : 'bad' : undefined], ['Lamp', lamp ? 'On' : 'Off', lamp ? 'good' : undefined], ['Requests sent', `${log.length}`]]} />
    </TryIt>
    <Prose>
      <h2>The same thing in a sketch</h2>
      <pre className="http">{'server.on("/", showPage);      // which function answers which path\nserver.on("/on", turnOn);\nserver.begin();\n\nvoid loop() {\n  server.handleClient();       // answer whoever is waiting\n}'}</pre>
      <p>handleClient() has to run often. A long delay() in loop() makes the page feel frozen.</p>
      <h2>Keep it safe</h2>
      <ul>
        <li>Keep the board on your home network. Don’t open a port on your router to it: anyone in the world could then switch your lamp.</li>
        <li>Plain HTTP isn’t encrypted. Don’t send passwords through it.</li>
        <li>Never publish a sketch with your Wi-Fi password in it.</li>
        <li>To reach a device from outside, send its readings out to a service instead. MQTT is the usual way to do that.</li>
      </ul>
      <p>Build the real thing in the <Link to="/projects/wifi-lamp">Wi-Fi lamp</Link>.</p>
    </Prose>
  </Lesson>
}
