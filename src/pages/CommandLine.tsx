import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Prose, TryIt } from '../components/LessonKit'
import Terminal from '../components/Terminal'
import { newPi } from '../sim/shell'
import type { Question } from '../components/Quiz'

const ID = 'command-line'
const QUIZ: Question[] = [
  { text: 'You type cd .. and press Enter. What happens?', opts: ['The screen clears', 'You move up to the folder that holds this one', 'The folder is deleted'], right: 1, why: 'Two dots mean the folder above. One dot means the folder you’re in.' },
  { text: 'What does the | in grep ERROR log.txt | wc -l do?', opts: ['Hands the first command’s output to the second', 'Means “or”', 'Saves to a file'], right: 0, why: 'It’s called a pipe. Small commands joined by pipes do big jobs.' },
  { text: 'echo done > notes.txt. What happens to the old notes?', opts: ['They stay, with “done” added', 'They’re replaced', 'Linux asks first'], right: 1, why: '> replaces the file without asking. >> adds to the end.' },
  { text: 'What does sudo do?', opts: ['Runs a command as the administrator', 'Undoes the last command', 'Speeds a command up'], right: 0, why: 'You need it to change the system. It also switches off the safety net, so read the line twice.' },
]

export default function CommandLine() {
  const [pi, setPi] = useState(newPi)
  const [work, setWork] = useState(newPi)
  const ran = (test: RegExp) => pi.ran.some(c => test.test(c))
  const did = (test: RegExp) => work.ran.some(c => test.test(c))
  return <Lesson id={ID} goals={6} quiz={QUIZ} lead="A Raspberry Pi hidden in a shed has no screen or mouse. You control it by typing, and once you know a dozen commands it’s faster than clicking.">
    <Prose>
      <h2>Folders inside folders</h2>
      <p>Linux keeps everything in one tree of folders that starts at <code className="code-inline">/</code>. You’re always standing in one of them. Your own folder is <code className="code-inline">/home/pi</code>, which has the short name <code className="code-inline">~</code>.</p>
      <table>
        <thead><tr><th>Type</th><th>To</th></tr></thead>
        <tbody>
          <tr><td><code>pwd</code></td><td>see where you are</td></tr>
          <tr><td><code>ls</code></td><td>list what’s here</td></tr>
          <tr><td><code>cd logs</code></td><td>go into a folder</td></tr>
          <tr><td><code>cd ..</code></td><td>go back up</td></tr>
          <tr><td><code>cat notes.txt</code></td><td>show a file</td></tr>
        </tbody>
      </table>
    </Prose>
    <TryIt lesson={ID} title="Look around" goals={[
      ['List what’s in your home folder.', ran(/^ls\b/)],
      ['Read notes.txt.', ran(/^(cat|head|tail) .*notes\.txt/)],
      ['Go into the logs folder.', pi.cwd === '/home/pi/logs'],
    ]}>
      <Terminal pi={pi} onChange={setPi} />
      <p className="lab-note">Press the up arrow to bring back earlier commands. Nothing you type here can break anything.</p>
    </TryIt>
    <Prose>
      <h2>Change things, and join commands up</h2>
      <p><code className="code-inline">mkdir</code> makes a folder, <code className="code-inline">cp</code> copies, <code className="code-inline">mv</code> moves or renames, and <code className="code-inline">rm</code> deletes. There’s no recycle bin, so check the name before you press Enter.</p>
      <p><code className="code-inline">grep</code> prints only the lines that contain a word, and <code className="code-inline">wc -l</code> counts lines. A <strong>pipe</strong>, <code className="code-inline">|</code>, feeds one into the other:</p>
      <pre className="http">grep OK logs/monday.log | wc -l</pre>
    </Prose>
    <TryIt lesson={ID} first={3} title="Investigate the logs" goals={[
      ['Make a folder called backup in your home folder.', work.dirs.includes('/home/pi/backup')],
      ['Copy logs/tuesday.log into it.', '/home/pi/backup/tuesday.log' in work.files],
      ['Use a pipe to count the ERROR lines in logs/tuesday.log.', did(/grep .*ERROR.*\|\s*wc -l/)],
    ]}>
      <Terminal pi={work} onChange={setWork} />
    </TryIt>
    <Prose>
      <h2>Getting unstuck</h2>
      <ul>
        <li><kbd>Ctrl</kbd>+<kbd>C</kbd> stops a program that won’t finish.</li>
        <li><kbd>Tab</kbd> completes a half-typed name on a real Pi.</li>
        <li><code className="code-inline">man grep</code> opens the manual for grep. Press <kbd>q</kbd> to leave.</li>
        <li>“Permission denied” means the file belongs to the system. Only add <code className="code-inline">sudo</code> if you know why it’s needed.</li>
      </ul>
      <p>You’ll use all of these to set up the <Link to="/projects/pi-server">greenhouse logger</Link>.</p>
    </Prose>
  </Lesson>
}
