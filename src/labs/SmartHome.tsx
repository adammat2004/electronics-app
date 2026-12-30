import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import NodeMap from '../components/NodeMap'
import { Field, Outcomes, Tick } from '../components/LessonKit'
import { topicMatches } from '../sim/network'

const INITIAL = { watch: '', command: 'home/lamp', retain: false, will: false, tls: false, garden: '#' }
const TEMPS = ['home/lounge/temperature', 'home/bedroom/temperature', 'home/garden/temperature']
const OTHERS = ['home/hall/lamp', 'home/door/lock']
const LAMP = 'home/hall/lamp/set'

export default function SmartHome() {
  const [s, change, reset] = useExperiment('smart-home', INITIAL)
  const seen = [...TEMPS, ...OTHERS].filter(t => topicMatches(s.watch.trim(), t))
  const temps = TEMPS.every(t => seen.includes(t)), only = seen.length === TEMPS.length
  const lampHears = s.command.trim() === LAMP
  const canReport = topicMatches(s.garden.trim(), TEMPS[2])
  const canUnlock = topicMatches(s.garden.trim(), 'home/door/lock/set')
  const steps: Experiment[] = [
    {
      title: 'See every temperature',
      body: 'Three sensors publish to a broker on a Raspberry Pi: lounge, bedroom and garden, each as home/room/temperature. The hall lamp and the front door lock use the same broker.',
      task: 'Subscribe the phone to all three temperatures and nothing else, using one filter.',
      hint: 'Put a + where the room goes.',
      error: !seen.length ? 'Nothing matches that filter. Check the spelling, and don’t start with a slash.' : !temps ? `Only ${seen.join(', ')} arrives.` : !only ? 'You’re also getting the lamp and the lock.' : null,
      success: 'Add a kitchen sensor next year and it will show up without changing the phone.',
    },
    {
      title: 'Switch the lamp',
      body: 'A lamp uses two topics. It publishes its state to home/hall/lamp and listens for orders on home/hall/lamp/set. Keeping them apart means you can tell what you asked for from what really happened.',
      task: 'Make the phone’s button publish to the topic the lamp listens on.',
      hint: 'The order goes to home/hall/lamp/set.',
      error: !lampHears ? s.command.trim() === 'home/hall/lamp' ? 'That’s where the lamp reports its state. It isn’t listening there.' : `Nobody is listening on ${s.command.trim() || 'an empty topic'}.` : null,
      success: 'The lamp switches on, then publishes “on” to home/hall/lamp. The phone shows the real state, not a guess.',
    },
    {
      title: 'Open the app late',
      body: 'You open the app at bedtime. The lamp last changed at 6 pm, so the app shows a question mark until somebody touches the switch.',
      task: 'Make the broker remember the lamp’s last state for anyone who joins later.',
      hint: 'Tick the retain box.',
      error: !s.retain ? 'The broker forgets each message as soon as it’s delivered.' : null,
      success: 'New subscribers get the last state at once. Don’t retain orders, though: a lamp that reconnects would obey an old one.',
    },
    {
      title: 'Notice when something dies',
      body: 'The garden sensor’s battery ran out on Tuesday. The app still shows Tuesday’s temperature, and it looks perfectly healthy.',
      task: 'Have the sensor leave a message with the broker to send if it disappears.',
      hint: 'Tick the last will box.',
      error: !s.will ? 'The app has no way to tell “still 12 °C” from “gone”.' : null,
      success: 'If the broker hears nothing for a while, it publishes “offline” on the sensor’s behalf.',
    },
    {
      title: 'Lock it down',
      body: 'The garden sensor hangs outside where anyone could take it, and its broker password is inside. At the moment that password may publish to # (everything), and it travels unencrypted.',
      task: 'Encrypt the traffic. Then limit the garden sensor so it can still report but can’t open the front door.',
      hint: 'Turn on TLS and change the permission to home/garden/# or its exact topic.',
      error: !s.tls ? 'Anyone on the Wi-Fi can read the passwords. Turn on TLS.' : !canReport ? 'The garden sensor can’t publish its temperature any more.' : canUnlock ? 'With that permission a stolen sensor could still send home/door/lock/set.' : topicMatches(s.garden.trim(), LAMP) ? 'It can’t open the door, but it can still work the lamp. Give it only the garden.' : null,
      success: 'Whoever steals it gains the power to lie about the garden’s temperature. That’s least privilege at work.',
    },
  ]
  return <Lab id="smart-home" steps={steps} reset={reset} hardware={<>
    <p>You need a Raspberry Pi for the broker and one or two ESP32 boards.</p>
    <ol>
      <li>On the Pi: <code>sudo apt install mosquitto mosquitto-clients</code>. It runs as a service from then on.</li>
      <li>Make a user for each device with <code>mosquitto_passwd</code>, and set <code>allow_anonymous false</code> in the configuration.</li>
      <li>In one terminal run <code>mosquitto_sub -t 'home/#' -v</code>, with <code>-u</code> and <code>-P</code> for the user. In another, publish with <code>mosquitto_pub</code> and watch it arrive.</li>
      <li>On the ESP32, use the PubSubClient library. Publish your BME280’s readings, and pass the last will when you connect.</li>
      <li>Add an <code>acl_file</code> with a line such as <code>topic write home/garden/#</code> under the garden user. Then set up TLS with your own certificate.</li>
    </ol>
    <p>Control only low-voltage lamps this way. Leave door locks and mains wiring to approved products.</p>
  </>}>
    <NodeMap height={262} label="Sensors, a lamp and a door lock connected through a broker to a phone." nodes={[
      { id: 't', x: 86, y: 45, label: 'Room sensors', sub: 'lounge, bedroom', tone: temps ? 'good' : 'off' },
      { id: 'g', x: 86, y: 131, label: 'Garden', sub: s.will ? 'offline' : 'battery flat', tone: s.will ? 'good' : 'off' },
      { id: 'd', x: 86, y: 217, label: 'Door lock', sub: s.tls && !canUnlock ? 'protected' : 'exposed', tone: s.tls && !canUnlock ? 'good' : 'bad' },
      { id: 'b', x: 282, y: 131, label: 'Broker', sub: s.tls ? 'encrypted' : 'plain text', tone: 'on' },
      { id: 'p', x: 474, y: 45, label: 'Phone', sub: `${seen.length} topic${seen.length === 1 ? '' : 's'}`, tone: temps && only ? 'good' : 'off' },
      { id: 'l', x: 474, y: 217, label: 'Hall lamp', sub: lampHears ? 'on' : 'waiting', tone: lampHears ? 'good' : 'off' },
    ]} links={[{ a: 't', b: 'b', tone: 'on' }, { a: 'g', b: 'b', tone: 'bad' }, { a: 'd', b: 'b', tone: 'on' }, { a: 'b', b: 'p', tone: temps && only ? 'good' : 'off' }, { a: 'b', b: 'l', tone: lampHears ? 'good' : 'off' }]} />
    <div className="lab-controls">
      <Field label="Phone subscribes to" value={s.watch} onChange={watch => change({ watch })} />
      <Field label="Lamp button publishes to" value={s.command} onChange={command => change({ command })} />
      <Field label="Garden sensor may publish to" value={s.garden} onChange={garden => change({ garden })} />
    </div>
    <div className="lab-controls">
      <Tick label="Lamp state: retain" checked={s.retain} onChange={retain => change({ retain })} />
      <Tick label="Garden sensor: last will" checked={s.will} onChange={will => change({ will })} />
      <Tick label="Use TLS" checked={s.tls} onChange={tls => change({ tls })} />
    </div>
    <Outcomes items={[
      ['App shows:', seen.length ? seen.map(t => t.replace('home/', '').replace('/temperature', '')).join(', ') : 'nothing yet', temps && only],
      ['Hall lamp:', s.retain ? 'on, known as soon as the app opens' : 'unknown to anyone who joins late', s.retain],
      ['Stolen garden sensor:', canUnlock ? 'could unlock the front door' : 'can’t touch the door', !canUnlock],
    ]} />
  </Lab>
}
