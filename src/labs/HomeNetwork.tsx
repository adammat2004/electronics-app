import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import NodeMap from '../components/NodeMap'
import { Outcomes, Pick, Slide } from '../components/LessonKit'

type Place = 'home' | 'away'
type Access = 'none' | 'forward' | 'vpn'
const INITIAL = { net: 0, last: 42, wifi: 'guest' as 'guest' | 'main', port: 80, place: 'home' as Place, access: 'none' as Access }
const TV = 42

export default function HomeNetwork() {
  const [s, change, reset] = useExperiment('home-network', INITIAL)
  const ip = `192.168.${s.net}.${s.last}`
  const onNet = s.net === 1, clash = onNet && s.last === TV, routerClash = onNet && s.last === 1
  const inPool = s.last >= 100 && s.last <= 200
  const addressOk = onNet && !clash && !routerClash
  const near = s.place === 'home' ? s.wifi === 'main' : s.access !== 'none'
  const ping = addressOk && near
  const page = ping && s.port === 8080
  const steps: Experiment[] = [
    {
      title: 'Join the right network',
      body: 'A greenhouse sensor used to work in an old house. Now nothing can reach it. Its address was typed in by hand years ago. The router here is 192.168.1.1, and the network is a /24.',
      task: 'Change the sensor’s address so that it’s on the same network as the router.',
      hint: 'With /24, the first three numbers have to match the router’s: 192.168.1.',
      error: !onNet ? `${ip} is on the 192.168.${s.net} network. The router is on 192.168.1.` : null,
      success: 'Now they share a street. The sensor can send to the router directly.',
    },
    {
      title: 'Two houses, one number',
      body: 'It works for a minute, then stops, then the TV loses its picture. Someone else is using that address. The router lends out 100 to 200 by itself, so anything you set by hand should stay out of that range.',
      task: 'Give the sensor an address that’s free, and outside the router’s range of 100 to 200.',
      hint: 'Avoid 1 (the router), 42 (the TV) and 100 to 200. Something like 50 is good.',
      error: !onNet ? 'Go back to the 192.168.1 network.' : clash ? 'The TV already has 192.168.1.42.' : routerClash ? 'That’s the router’s own address.' : inPool ? 'The router could lend that address to a visitor tomorrow.' : null,
      success: 'A free address that will stay free. An even better way is to let DHCP hand it out and reserve it in the router.',
    },
    {
      title: 'The phone that can’t see',
      body: 'Your laptop reaches the sensor, but your phone gets a timeout. The phone has joined “Home-Guest”. Guest networks give visitors the internet and hide everything else.',
      task: 'Get a ping from the phone to the sensor.',
      hint: 'Move the phone to the main Wi-Fi.',
      error: s.place !== 'home' ? 'Set the phone to At home for now.' : !addressOk ? 'The sensor’s address isn’t right any more.' : s.wifi === 'guest' ? 'The guest network blocks the phone from everything inside the house.' : null,
      success: 'Ping works, so the path is fine. The guest network was doing its job. It’s a good home for gadgets you don’t trust.',
    },
    {
      title: 'Refused!',
      body: 'The page still won’t open, but the error has changed from “timed out” to “connection refused”. That’s progress: the sensor answered. Its serial monitor says: Server started on port 8080.',
      task: 'Open the sensor’s page from the phone.',
      hint: 'A browser uses port 80 unless you add another, like http://192.168.1.50:8080.',
      error: !ping ? 'The phone can’t ping the sensor. Fix that first.' : s.port !== 8080 ? `Nothing is listening on port ${s.port}. Read the serial message again.` : null,
      success: 'There it is. Refused means “wrong door”, and a timeout means “wrong house, or nobody in”.',
    },
    {
      title: 'Check it from the bus',
      body: 'Away from home, your phone is outside the router. Its public address reaches the router, but the router doesn’t know who should get the message. You could open a port to the sensor, or connect the phone to your home through a VPN.',
      task: 'Take the phone away from home and open the page, without letting the rest of the internet in.',
      hint: 'A VPN makes your phone act as if it’s at home, and only your phone has the key.',
      error: s.place !== 'away' ? 'Set the phone to Away.' : s.access === 'none' ? 'From outside, the router drops the request.' : s.access === 'forward' ? 'It works for you, and for every bot on the internet. This sensor has no password.' : !page ? 'The way in is safe, but the address or port isn’t right any more.' : null,
      success: 'Only your phone gets in. Many home routers have WireGuard or another VPN built in.',
    },
  ]
  return <Lab id="home-network" steps={steps} reset={reset} hardware={<>
    <p>Do this on your own network with any ESP32 or Raspberry Pi that serves a page, such as your <a href="#/projects/wifi-lamp">Wi-Fi lamp</a>.</p>
    <ol>
      <li>Find your computer’s address and gateway: <code>ipconfig</code> on Windows, <code>ip addr</code> on Linux, or the network settings on a Mac.</li>
      <li>Open your router’s page at the gateway address and find its list of connected devices.</li>
      <li>Reserve an address for the board there. Restart the board and check that it gets that address.</li>
      <li><code>ping</code> the board, then open its page. Stop the server in your code and see “refused”. Unplug the board and see “timed out”.</li>
      <li>Leave port forwarding off. If you need access from outside, look for a VPN in the router’s settings.</li>
    </ol>
  </>}>
    <NodeMap height={250} label={`Sensor at ${ip}. Ping ${ping ? 'works' : 'fails'}. The page ${page ? 'opens' : 'does not open'}.`} nodes={[
      { id: 's', x: 92, y: 190, label: 'Sensor', sub: ip, tone: addressOk ? 'good' : 'bad' },
      { id: 'tv', x: 280, y: 190, label: 'TV', sub: '192.168.1.42', tone: clash ? 'bad' : 'off' },
      { id: 'r', x: 280, y: 62, label: 'Router', sub: '192.168.1.1', tone: 'on' },
      { id: 'p', x: 470, y: s.place === 'home' ? 190 : 62, label: 'Phone', sub: s.place === 'away' ? 'on the bus' : s.wifi === 'main' ? '192.168.1.20' : 'guest Wi-Fi', tone: near ? 'good' : 'bad' },
    ]} links={[{ a: 's', b: 'r', tone: addressOk ? 'good' : 'bad' }, { a: 'tv', b: 'r', tone: clash ? 'bad' : 'on' }, { a: 'r', b: 'p', tone: near ? 'good' : 'bad' }]} />
    <div className="lab-controls">
      <Slide label="Sensor’s third number" value={s.net} min={0} max={3} onChange={net => change({ net })} />
      <Slide label="Sensor’s last number" value={s.last} min={1} max={254} onChange={last => change({ last })} />
    </div>
    <div className="lab-controls">
      <Pick label="Phone is" value={s.place} options={[['home', 'At home'], ['away', 'Away']] as const} onChange={place => change({ place })} />
      <Pick label="Phone’s Wi-Fi" value={s.wifi} options={[['guest', 'Home-Guest'], ['main', 'Home']] as const} onChange={wifi => change({ wifi })} />
      <Pick label="Port in the browser" value={s.port} options={[[80, '80 (normal)'], [443, '443 (https)'], [8080, '8080']] as const} onChange={port => change({ port })} />
      <Pick label="Way in from outside" value={s.access} options={[['none', 'None'], ['forward', 'Open a port'], ['vpn', 'VPN']] as const} onChange={access => change({ access })} />
    </div>
    <Outcomes items={[['ping:', ping ? 'reply in 4 ms' : 'request timed out', ping], ['browser:', page ? '23.4 °C, humidity 61%' : ping ? `connection refused on port ${s.port}` : 'timed out', page], ['strangers:', s.access === 'forward' ? 'can open the page too' : 'kept out by the router', s.access !== 'forward']]} />
  </Lab>
}
