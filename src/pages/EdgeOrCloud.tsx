import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Outcomes, Prose, Sort, Tick, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import type { Question } from '../components/Quiz'

const ID = 'edge-or-cloud'
const QUIZ: Question[] = [
  { text: 'What is edge computing?', opts: ['Processing data where it’s collected', 'Using the newest processors', 'A type of Wi-Fi'], right: 0, why: 'The “edge” is the edge of the network: the devices themselves, or a small computer beside them.' },
  { text: 'Which of these gets better when you process on the device?', opts: ['Size of model you can run', 'Privacy', 'Ease of changing the model'], right: 1, why: 'A recording that never leaves the room can’t leak. The cloud wins on size and on easy changes.' },
  { text: 'A camera decides on the device, then uploads a clip only when it sees a person. What’s that called?', opts: ['A hybrid', 'A mistake', 'Streaming'], right: 0, why: 'A small model on the device filters, and a big one in the cloud handles the few interesting moments.' },
]
const JOBS: SortCase[] = [
  ['Stop a saw blade when a hand comes near', 'Device', 'It has milliseconds. A round trip to a server takes longer than the accident.'],
  ['Compare the electricity use of 10,000 homes', 'Cloud', 'No single device has all the data.'],
  ['Wake up when someone says “Hey lamp”', 'Device', 'Otherwise it would have to stream the room’s sound all day.'],
  ['Translate a long recorded interview', 'Cloud', 'It needs a big model, and nobody minds waiting a minute.'],
]

export default function EdgeOrCloud() {
  const [where, setWhere] = useState<'cloud' | 'device' | 'both'>('cloud')
  const [offline, setOffline] = useState(false)
  const [jobs, setJobs] = useState<Record<number, string>>({})
  const cloud = where === 'cloud', works = !(cloud && offline)
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Your device has heard a sound. It could work out what it was, or send it to a big computer far away and ask. That choice decides its speed, its battery life and who gets to listen.">
    <Prose>
      <h2>Two places to think</h2>
      <p>In the <strong>cloud</strong> you can run a model of any size and improve it whenever you like. But the data has to get there, over a link that costs time, power and sometimes money.</p>
      <p>On the <strong>edge</strong>, meaning the device itself or a small computer nearby, answers come straight away and work with no internet. The model has to be small, and you have to update every device.</p>
    </Prose>
    <TryIt lesson={ID} title="A doorbell that knows a person from a cat" goals={[
      ['Send everything to the cloud, then cut the internet.', cloud && offline],
      ['Find the setup that works without internet and sends the least.', where === 'device' && offline],
      ['With the internet back, let the device filter and the cloud look closer.', where === 'both' && !offline],
    ]}>
      <Choice label="Where does it look at the video?" value={where} options={[['cloud', 'Cloud'], ['device', 'Device'], ['both', 'Device first, then cloud']] as const} onChange={setWhere} />
      <div className="lab-controls"><Tick label="Internet is down" checked={offline} onChange={setOffline} /></div>
      <Outcomes items={[
        ['Answer:', !works ? 'none' : cloud ? 'in about 600 ms, more on a bad day' : 'in about 80 ms', works && !cloud],
        ['Sends:', cloud ? 'about 10 GB of video a day' : where === 'both' ? 'about 20 MB a day: 10 short clips' : 'under 1 kB a day: “person at 14:02”', !cloud],
        ['Recognises:', !works ? 'nothing' : where === 'device' || offline ? 'people, cats and cars' : 'people, cats, cars, parcels and faces', works],
        ['Your video:', cloud ? 'is on someone else’s computer all day' : where === 'both' && !offline ? 'leaves home only when someone calls' : 'never leaves the doorbell', !cloud],
      ]} />
      <p className="lab-note">Typical figures for 1 megabit a second of video. Yours will depend on the camera and the link.</p>
    </TryIt>
    <TryIt lesson={ID} first={3} title="Device or cloud?" goals={[['Decide where each job belongs.', sorted(JOBS, jobs)]]}>
      <Sort cases={JOBS} options={['Device', 'Cloud']} answers={jobs} onAnswer={setJobs} />
    </TryIt>
    <Prose>
      <h2>Five questions to ask</h2>
      <ol>
        <li>How fast must the answer come?</li>
        <li>How much data would it have to send?</li>
        <li>What happens when the network is down?</li>
        <li>Would someone mind if the data leaked?</li>
        <li>How big does the model need to be?</li>
      </ol>
      <p>The first four pull towards the device and the last pulls towards the cloud. A <strong>gateway</strong>, such as a Raspberry Pi in the building, is a good middle ground.</p>
    </Prose>
  </Lesson>
}
