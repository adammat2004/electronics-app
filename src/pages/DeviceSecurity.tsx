import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Outcomes, Prose, Sort, Tick, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import type { Question } from '../components/Quiz'

const ID = 'device-security'
const QUIZ: Question[] = [
  { text: 'What does TLS (the s in https) give you?', opts: ['Faster pages', 'Encryption, and proof of who you’re talking to', 'A stronger password'], right: 1, why: 'Without the proof, you could be sending your secrets to an impostor, nicely encrypted.' },
  { text: 'Why give each device its own password or key?', opts: ['So one stolen device can be shut out alone', 'It’s easier to remember', 'It saves memory'], right: 0, why: 'If they all share one, a single stolen sensor opens everything.' },
  { text: 'What’s the safest way to reach a device at home while you’re away?', opts: ['Open a port on the router', 'Use a VPN into your home network', 'Turn the firewall off'], right: 1, why: 'With a VPN only you can reach the network at all. An open port can be reached by everyone.' },
]
const HABITS: SortCase[] = [
  ['Uploading your sketch to GitHub with the Wi-Fi password in it', 'Risky', 'Programs scan GitHub for passwords all day. Keep them in a file you don’t upload.'],
  ['Putting smart plugs on the router’s guest network', 'Safer', 'If one is taken over, it still can’t reach your laptop.'],
  ['Using a library that hasn’t been updated since 2016', 'Risky', 'Known holes stay open. Check when it last changed.'],
  ['Signing firmware so the device refuses anything you didn’t write', 'Safer', 'Otherwise whoever controls the update controls the device.'],
]

export default function DeviceSecurity() {
  const [on, setOn] = useState({ password: false, tls: false, updates: false, port: true })
  const [habits, setHabits] = useState<Record<number, string>>({})
  const attacks: [string, string, boolean][] = [
    ['A bot tries admin / admin:', on.password ? 'refused' : 'it’s in, because that’s the password on the box', on.password],
    ['A neighbour listens to your Wi-Fi traffic:', on.tls ? 'sees only noise' : 'reads the video and your login', on.tls],
    ['Someone uses a hole found last year:', on.updates ? 'it was closed by an update' : 'the hole is still open', on.updates],
    ['The whole internet knocks on port 80:', on.port ? 'the router passes everyone through' : 'the router ignores them', !on.port],
  ]
  const safe = attacks.filter(a => a[2]).length
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="In 2016 a program called Mirai took over hundreds of thousands of cameras and routers by trying about 60 default passwords. Most smart devices fall to simple mistakes, and you can avoid them.">
    <Prose>
      <h2>Think like the attacker</h2>
      <p>Nobody picks your camera by hand. Programs try every address on the internet, looking for an easy one. Close the four common holes and they move on.</p>
      <ol>
        <li><strong>Default passwords.</strong> Give each device its own.</li>
        <li><strong>Plain traffic.</strong> Encrypt it with TLS, and check the server’s certificate.</li>
        <li><strong>Old software.</strong> Have a way to update, and use it.</li>
        <li><strong>Doors to the internet.</strong> Don’t open any port you don’t need.</li>
      </ol>
    </Prose>
    <TryIt lesson={ID} title="Harden a camera" goals={[
      ['Give it its own password. See which attacks still work.', on.password],
      ['Block all four attacks.', safe === 4],
    ]}>
      <div className="lab-controls">
        <Tick label="Set a unique password" checked={on.password} onChange={password => setOn({ ...on, password })} />
        <Tick label="Encrypt with TLS" checked={on.tls} onChange={tls => setOn({ ...on, tls })} />
        <Tick label="Update automatically" checked={on.updates} onChange={updates => setOn({ ...on, updates })} />
        <Tick label="Open port 80 on the router" checked={on.port} onChange={port => setOn({ ...on, port })} />
      </div>
      <Outcomes items={attacks} />
    </TryIt>
    <TryIt lesson={ID} first={2} title="Safer or riskier?" goals={[['Sort these four habits.', sorted(HABITS, habits)]]}>
      <Sort cases={HABITS} options={['Safer', 'Risky']} answers={habits} onAnswer={setHabits} />
    </TryIt>
    <Prose>
      <h2>Give each device as little as it needs</h2>
      <p>A garden thermometer only ever publishes one topic. So let it do that and nothing else. If someone steals it off the wall, they gain a thermometer, not your front door. This is called <strong>least privilege</strong>, and it limits the damage when everything else has failed.</p>
      <div className="tip">Only test the security of devices that are yours. Trying it on someone else’s is a crime in most countries, even if you mean well.</div>
    </Prose>
  </Lesson>
}
