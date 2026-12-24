import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Outcomes, Pick, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'linux-services'
const QUIZ: Question[] = [
  { text: 'What’s the difference between start and enable?', opts: ['None', 'start runs it now, enable runs it at every boot', 'enable is faster'], right: 1, why: 'You usually want both: systemctl enable --now does the two at once.' },
  { text: 'Your service won’t run. Where do you look first?', opts: ['journalctl -u greenhouse', 'The router', 'The Python website'], right: 0, why: 'Everything the program prints, errors included, ends up in the journal.' },
  { text: 'Why use full paths like /usr/bin/python3 in a service file?', opts: ['They run faster', 'systemd doesn’t start in your folder', 'It looks tidy'], right: 1, why: 'A service has no “current folder” unless you set WorkingDirectory.' },
]

type Way = 'terminal' | 'background' | 'service' | 'restart'
type Event = 'close' | 'crash' | 'power'
const SURVIVES: Record<Way, Event[]> = { terminal: [], background: ['close'], service: ['close', 'power'], restart: ['close', 'crash', 'power'] }
const EVENTS: [Event, string, string, string][] = [
  ['close', 'You close the SSH window', 'The script was tied to the window, so it stops too.', 'It carries on without you.'],
  ['crash', 'The sensor glitches and the script crashes', 'Nobody restarts it.', 'systemd starts it again 5 seconds later.'],
  ['power', 'The power fails overnight', 'The Pi comes back. The script doesn’t.', 'It starts with the Pi, before anyone logs in.'],
]

export default function LinuxServices() {
  const [way, setWay] = useState<Way>('terminal')
  const [seen, setSeen] = useState<Record<string, boolean>>({})
  const [after, setAfter] = useState('none')
  const [exec, setExec] = useState('short')
  const [restart, setRestart] = useState('no')
  const choose = (v: Way) => { setWay(v); setSeen({ ...seen, [v]: true }) }
  const fixed = after === 'network' && exec === 'full' && restart !== 'no'
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="A script you start by hand stops when you log out, when it crashes and when the power fails. Linux has a caretaker called systemd that will look after it for you.">
    <Prose>
      <h2>Who’s watching your program?</h2>
      <p>When you type <code className="code-inline">python3 logger.py</code>, your terminal owns the program. Close the window and the program goes with it. For anything that should run all year, hand it to <strong>systemd</strong>, the first program Linux starts. It becomes a <strong>service</strong>.</p>
    </Prose>
    <TryIt lesson={ID} title="Survive a bad night" goals={[
      ['See what happens to a script started in a terminal.', way === 'terminal' && !!seen.terminal],
      ['Find the way of starting it that survives all three problems.', way === 'restart'],
    ]}>
      <div className="lab-controls">
        <Pick label="Start the script with" value={seen[way] ? way : 'none'} options={[...(seen[way] ? [] : [['none', 'Choose one…'] as const]), ['terminal', 'python3 logger.py'], ['background', 'nohup python3 logger.py &'], ['service', 'A service'], ['restart', 'A service with Restart=always']] as const} onChange={v => { if (v !== 'none') choose(v) }} />
      </div>
      {seen[way] && <Outcomes items={EVENTS.map(([id, name, lost, kept]) => { const ok = SURVIVES[way].includes(id); return [`${name}:`, ok ? kept : lost, ok] })} />}
    </TryIt>
    <Prose>
      <h2>The service file</h2>
      <p>A short text file in <code className="code-inline">/etc/systemd/system</code> tells systemd what to run and when. Then two commands bring it to life:</p>
      <pre className="http">{'sudo systemctl daemon-reload          # read the new file\nsudo systemctl enable --now greenhouse # start now, and at every boot'}</pre>
    </Prose>
    <TryIt lesson={ID} first={2} title="Fix the service file" goals={[['This logger uploads readings, but it fails at boot. Correct the three lines.', fixed]]}>
      <div className="lab-controls">
        <Pick label="After" value={after} options={[['none', 'leave it out'], ['network', 'network-online.target']]} onChange={setAfter} />
        <Pick label="ExecStart" value={exec} options={[['short', 'python3 logger.py'], ['full', '/usr/bin/python3 /home/pi/logger.py']]} onChange={setExec} />
        <Pick label="Restart" value={restart} options={[['no', 'no'], ['failure', 'on-failure'], ['always', 'always']]} onChange={setRestart} />
      </div>
      <pre className="http">{`[Unit]\nDescription=Greenhouse logger${after === 'network' ? '\nAfter=network-online.target\nWants=network-online.target' : ''}\n\n[Service]\nUser=pi\nExecStart=${exec === 'full' ? '/usr/bin/python3 /home/pi/logger.py' : 'python3 logger.py'}\nRestart=${restart === 'failure' ? 'on-failure' : restart}\n\n[Install]\nWantedBy=multi-user.target`}</pre>
      <p className={`verdict ${fixed ? 'good' : 'bad'}`} role="status">{exec === 'short' ? 'It can’t find logger.py. systemd doesn’t start in your home folder.' : after === 'none' ? 'The script runs before Wi-Fi is up, so its first upload fails.' : restart === 'no' ? 'It starts well, but one crash and it’s gone until the next reboot.' : 'It waits for the network, finds the script and gets back up after a crash.'}</p>
    </TryIt>
    <Prose>
      <h2>For jobs, not programs</h2>
      <p>Some work only needs doing now and then, such as a backup at 3 am. That’s a job for <strong>cron</strong>. Type <code className="code-inline">crontab -e</code> and add a line with the minute, hour, day, month and weekday, then the command:</p>
      <pre className="http">{'0 3 * * *  /home/pi/backup.sh'}</pre>
      <p>Set up a real service in the <Link to="/projects/pi-server">greenhouse logger</Link>.</p>
    </Prose>
  </Lesson>
}
