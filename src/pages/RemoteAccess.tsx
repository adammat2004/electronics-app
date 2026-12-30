import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, Sort, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import type { Question } from '../components/Quiz'

const ID = 'remote-access'
const QUIZ: Question[] = [
  { text: 'In ssh pi@greenhouse.local, what is “pi”?', opts: ['The kind of computer', 'The user name on the other computer', 'Your own name'], right: 1, why: 'It’s user@computer. The user has to exist on the machine you’re connecting to.' },
  { text: 'Which half of a key pair goes on the Raspberry Pi?', opts: ['The public key', 'The private key', 'Both'], right: 0, why: 'The public key is like a padlock you can hand out. The private key opens it and never leaves your laptop.' },
  { text: 'How do you copy photo.jpg from the Pi to your laptop?', opts: ['ssh photo.jpg', 'scp pi@greenhouse.local:photo.jpg .', 'ping photo.jpg'], right: 1, why: 'scp copies files over the same encrypted connection. The dot means “into this folder”.' },
]

const KEYS: SortCase[] = [
  ['Copying id_ed25519.pub to the Pi', 'Fine', 'The .pub file is the public half. It’s made to be shared.'],
  ['Emailing id_ed25519 to yourself so you have a copy', 'Never', 'That’s the private key. Anyone who reads the email can log in as you.'],
  ['Turning off password login once your key works', 'Fine', 'Then there’s no password left to guess.'],
  ['Putting the same private key on a friend’s laptop', 'Never', 'Give them their own key pair and add their public key to the Pi. You can remove it later.'],
]

// Guesses a stolen password list could make per second against an SSH server that answers slowly.
const GUESSES = 100

export default function RemoteAccess() {
  const [user, setUser] = useState('root')
  const [host, setHost] = useState('raspberry')
  const [tried, setTried] = useState('')
  const [length, setLength] = useState(5)
  const [auth, setAuth] = useState<'password' | 'key'>('password')
  const [keys, setKeys] = useState<Record<number, string>>({})
  const command = `ssh ${user}@${host}`
  const reply = host === 'raspberry' ? 'ssh: Could not resolve hostname raspberry' : host === '192.168.1.99' ? 'ssh: connect to host 192.168.1.99 port 22: No route to host'
    : user !== 'pi' ? `${user}@greenhouse.local: Permission denied` : 'pi@greenhouse:~ $'
  const days = 26 ** length / GUESSES / 86400 / 2
  const time = auth === 'key' ? 'Longer than the age of the universe' : days < 1 ? `${Math.max(1, Math.round(days * 24))} h` : days < 730 ? `${Math.round(days)} days` : `${Math.round(days / 365).toLocaleString('en')} years`
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="SSH gives you the command line of another computer over the network, with everything encrypted on the way. It’s how nearly every server in the world is looked after.">
    <Prose>
      <h2>One line to connect</h2>
      <p>You need three things: a <strong>user</strong> on the Pi, a <strong>name or address</strong> to find it by, and a way to prove it’s you.</p>
      <div className="formula">ssh user@computer</div>
      <p>On a home network, a Pi called greenhouse answers to <code className="code-inline">greenhouse.local</code>. If that doesn’t work, look up its IP address on your router. Switch SSH on in Raspberry Pi Imager when you write the card, and choose the user name there.</p>
    </Prose>
    <TryIt lesson={ID} title="Get in" goals={[
      ['Your Pi is called greenhouse and its user is pi. Build the right command and connect.', tried === 'ssh pi@greenhouse.local' || tried === 'ssh pi@192.168.1.42'],
      ['See what a wrong user name looks like.', tried === command && /denied/.test(reply)],
    ]}>
      <div className="lab-controls">
        <Pick label="User" value={user} options={[['root', 'root'], ['pi', 'pi'], ['greenhouse', 'greenhouse']]} onChange={v => { setUser(v); setTried('') }} />
        <Pick label="Computer" value={host} options={[['raspberry', 'raspberry'], ['greenhouse.local', 'greenhouse.local'], ['192.168.1.42', '192.168.1.42'], ['192.168.1.99', '192.168.1.99']]} onChange={v => { setHost(v); setTried('') }} />
        <button type="button" className="btn btn-primary" onClick={() => setTried(command)}>Connect</button>
      </div>
      <pre className="http" role="status">{`laptop $ ${command}`}{tried && `\n${reply}`}</pre>
      <p className="lab-note">{!tried ? 'The Pi’s address is 192.168.1.42.' : /resolve/.test(reply) ? 'No computer on the network answers to that name.' : /route/.test(reply) ? 'Nothing is using that address.' : /denied/.test(reply) ? 'You reached the Pi, but it doesn’t accept that user.' : 'You’re in. Type exit to leave.'}</p>
    </TryIt>
    <Prose>
      <h2>Keys beat passwords</h2>
      <p>Any Pi that can be reached from the internet gets login attempts within minutes, from programs that try common passwords all day. A <strong>key pair</strong> ends that. Make one with <code className="code-inline">ssh-keygen</code>, then send the public half to the Pi with <code className="code-inline">ssh-copy-id pi@greenhouse.local</code>.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Outlast the guessing" goals={[
      ['Find a password length that lasts more than 100 years.', auth === 'password' && days > 36500],
      ['Now switch to a key.', auth === 'key'],
    ]}>
      <div className="lab-controls">
        <Pick label="Log in with" value={auth} options={[['password', 'A password'], ['key', 'A key pair']] as const} onChange={setAuth} />
        {auth === 'password' && <Slide label="Random small letters" value={length} min={4} max={14} onChange={setLength} />}
      </div>
      <Metrics items={[['Average time to guess', time, auth === 'key' || days > 36500 ? 'good' : days < 365 ? 'bad' : undefined]]} />
      <p className="lab-note">Assumes {GUESSES} guesses a second and truly random letters. Real words and names fall far sooner, because they’re tried first.</p>
    </TryIt>
    <TryIt lesson={ID} first={4} title="Look after your keys" goals={[['Sort all four habits.', sorted(KEYS, keys)]]}>
      <Sort cases={KEYS} options={['Fine', 'Never']} answers={keys} onAnswer={setKeys} />
    </TryIt>
  </Lesson>
}
