import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Scatter from '../components/Scatter'
import { accuracy, gestures, nearest, type Feature } from '../sim/ml'
import type { Question } from '../components/Quiz'

const ID = 'machine-learning'
const QUIZ: Question[] = [
  { text: 'What does the learner give a machine learning program?', opts: ['Rules', 'Examples with the right answers', 'Nothing'], right: 1, why: 'You show it what a circle looks like, many times. It works out the rule.' },
  { text: 'What is a feature?', opts: ['A number that describes an example', 'A part of the screen', 'A mistake in the data'], right: 0, why: 'Good features differ between the things you want to tell apart.' },
  { text: 'A light should turn on when it’s dark. Do you need machine learning?', opts: ['Yes', 'No, one if statement does it'], right: 1, why: 'If you can write the rule in a line, write the rule. It’s smaller, faster and easier to test.' },
]
const PAIRS: [string, string, [Feature, Feature]][] = [['sr', 'Strength and rhythm', ['strength', 'rhythm']], ['hr', 'Height and rhythm', ['height', 'rhythm']], ['hs', 'Height and strength', ['height', 'strength']]]

export default function MachineLearning() {
  const [pair, setPair] = useState('hr')
  const [n, setN] = useState(8)
  const [s, setS] = useState(5), [r, setR] = useState(5)
  const [guess, setGuess] = useState<string | null>(null)
  const features = PAIRS.find(p => p[0] === pair)![2]
  const train = useMemo(() => gestures(n, 3), [n])
  const right = useMemo(() => accuracy(train, gestures(100, 99), features, Math.min(3, n)), [train, features, n])
  const many = useMemo(() => gestures(24, 3), [])
  const point = nearest(many, { strength: s, rhythm: r, height: 5 }, ['strength', 'rhythm'], 3)
  const isShake = s === 8 && r === 5
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="How would you write an if statement that recognises a circle drawn in the air? It’s nearly impossible. Showing a computer twenty circles is easy, and that’s the idea behind machine learning.">
    <Prose>
      <h2>Examples instead of rules</h2>
      <p>A motion sensor on your wrist gives hundreds of numbers a second. First you boil each gesture down to a few that describe it, called <strong>features</strong>: how strong it was, or how many turns it made each second. Now every gesture is a point on a chart.</p>
      <p>You record examples and <strong>label</strong> each one: circle or shake. To recognise a new gesture, find the labelled points nearest to it and let them vote. This method is called <strong>k-nearest neighbours</strong>, where k is how many get a vote.</p>
    </Prose>
    <TryIt lesson={ID} title="Be the classifier" goals={[
      ['A new gesture has strength 8 and 5 turns a second. Move the sliders there and say what it is.', isShake && guess === 'shake'],
    ]}>
      <Scatter examples={many} features={['strength', 'rhythm']} k={3} />
      <div className="lab-controls"><Slide label="Strength" value={s} min={1} max={9} onChange={v => { setS(v); setGuess(null) }} /><Slide label="Turns per second" value={r} min={1} max={9} onChange={v => { setR(v); setGuess(null) }} /></div>
      <Choice label="This gesture is a" value={guess} options={[['circle', 'Circle'], ['shake', 'Shake']]} onChange={setGuess} />
      {guess && <p className={`verdict ${guess === point.label ? 'good' : 'bad'}`} role="status">{guess === point.label ? 'The three nearest examples agree with you.' : `The three nearest examples are mostly ${point.label}s.`}</p>}
    </TryIt>
    <Prose>
      <h2>Choose what to measure</h2>
      <p>The computer can only use what you give it. If a feature is the same for both gestures, no amount of data will help. The height of your hand, for example, says nothing about whether you’re drawing a circle.</p>
      <p>To find out how good it is, try it on gestures it has never seen and count how many it gets right.</p>
    </Prose>
    <TryIt lesson={ID} first={1} title="Better examples, better features" goals={[
      ['With one example of each gesture, see it do badly: below 80%.', right < 80 && n === 2],
      ['Keep height and rhythm, and reach 95% by adding examples.', pair === 'hr' && right >= 95],
      ['Now reach 95% with only one example of each, by choosing better features.', n === 2 && right >= 95],
    ]}>
      <Scatter examples={train} features={features} k={Math.min(3, n)} />
      <div className="lab-controls">
        <Pick label="Features" value={pair} options={PAIRS.map(p => [p[0], p[1]] as const)} onChange={setPair} />
        <Slide label="Examples of each" value={n / 2} min={1} max={20} onChange={v => setN(v * 2)} />
      </div>
      <Metrics items={[['Right on 100 new gestures', `${right.toFixed(0)}%`, right >= 95 ? 'good' : right < 80 ? 'bad' : undefined]]} />
    </TryIt>
    <TryIt lesson={ID} first={4} title="When rules win" goals={[['Which of these jobs needs machine learning?', guess === 'cough']]}>
      <Choice label="Pick one" value={guess} options={[['fan', 'Turn a fan on above 28 °C'], ['cough', 'Count coughs in a bedroom'], ['door', 'Alarm if a door stays open 5 minutes']]} onChange={setGuess} />
      {['fan', 'cough', 'door'].includes(guess ?? '') && <p className={`verdict ${guess === 'cough' ? 'good' : 'bad'}`} role="status">{guess === 'cough' ? 'Nobody can write down exactly what a cough sounds like, but it’s easy to record some.' : 'That’s a comparison and a timer. An if statement is perfect.'}</p>}
    </TryIt>
    <Prose>
      <h2>The whole job</h2>
      <ol><li>Collect labelled examples.</li><li>Choose features, or let a network find them.</li><li>Train: build something that turns features into answers.</li><li>Test it on examples it hasn’t seen.</li><li>Put it on the device.</li></ol>
      <p>Go through all five in the <Link to="/projects/gesture-wand">gesture wand</Link>.</p>
    </Prose>
  </Lesson>
}
