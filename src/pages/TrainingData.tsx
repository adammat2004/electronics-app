import { useMemo, useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, Sort, TryIt } from '../components/LessonKit'
import Scatter from '../components/Scatter'
import { sorted, type SortCase } from '../content/sort'
import { accuracy, gestures, mislabel } from '../sim/ml'
import type { Question } from '../components/Quiz'

const ID = 'training-data'
const QUIZ: Question[] = [
  { text: 'A model gets 100% on its training data and 70% on new data. What happened?', opts: ['It memorised the examples', 'It needs a faster chip', 'Nothing, 100% is perfect'], right: 0, why: 'That’s overfitting. It learned the mistakes and quirks along with the pattern.' },
  { text: 'Why keep some data back for testing?', opts: ['To save memory', 'To check it on examples it hasn’t seen', 'In case the rest is lost'], right: 1, why: 'Testing on training data is like giving a class the exam with the answers printed on it.' },
  { text: 'A fall detector is right 99% of the time. Falls are 1 event in 1,000. Is it good?', opts: ['Yes', 'You can’t tell yet'], right: 1, why: 'Always saying “no fall” would be right 99.9% of the time. Count the missed falls and the false alarms separately.' },
]
const K = [1, 3, 5, 9, 25, 59].map(k => [k, `${k}`] as const)
const BIAS: SortCase[] = [
  ['A cough counter trained only on adults, used in a nursery', 'Will fail', 'Children’s coughs are higher and shorter. It has never heard one.'],
  ['A fruit sorter trained and used under the same factory lamp', 'Should work', 'The examples look like what it will meet.'],
  ['A bird detector where every photo of a robin has snow in it', 'Will fail', 'It may have learned “snow”. Check what else your groups differ in.'],
  ['A motor-fault detector trained on 10,000 healthy recordings and 3 faulty ones', 'Will fail', 'Saying “healthy” every time scores 99.97%, so that’s what it learns.'],
]

export default function TrainingData() {
  const [k, setK] = useState(25)
  const [who, setWho] = useState<'you' | 'everyone'>('you')
  const [cases, setCases] = useState<Record<number, string>>({})
  const noisy = useMemo(() => mislabel(gestures(60, 5, 'everyone'), 7), [])
  const test = useMemo(() => gestures(100, 98, 'everyone'), [])
  const seen = accuracy(noisy, noisy, ['strength', 'rhythm'], k), fresh = accuracy(noisy, test, ['strength', 'rhythm'], k)
  const family = useMemo(() => [accuracy(gestures(40, 3, who), gestures(100, 99), ['strength', 'rhythm'], 3), accuracy(gestures(40, 3, who), test, ['strength', 'rhythm'], 3)], [who, test])
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A model can score full marks on its homework and fail in the real world. Two habits prevent that: test on data it has never seen, and collect data that looks like real life.">
    <Prose>
      <h2>Memorising isn’t learning</h2>
      <p>Split your examples before you start. Most go in the <strong>training set</strong>. The rest are the <strong>test set</strong>, which the model never sees until the end.</p>
      <p>If it does far better on the training set, it’s <strong>overfitting</strong>: it learned each example by heart, wrong labels included. If it does badly on both, it’s <strong>underfitting</strong>: it’s too simple to see the pattern.</p>
    </Prose>
    <TryIt lesson={ID} title="Find the sweet spot" goals={[
      ['One label in seven is wrong here. Make the model memorise them: 100% on training data.', seen === 100],
      ['Now let every example vote, and see it do badly on both.', k === 59],
      ['Find a value of k that gets over 95% on new gestures.', fresh > 95],
    ]}>
      <Scatter examples={noisy} features={['strength', 'rhythm']} k={k} />
      <div className="lab-controls"><Pick label="Neighbours that vote (k)" value={k} options={K} onChange={setK} /></div>
      <Metrics items={[['On training data', `${seen.toFixed(0)}%`], ['On new gestures', `${fresh.toFixed(0)}%`, fresh > 95 ? 'good' : 'bad']]} />
      <p className="lab-note">{k === 1 ? 'The islands of colour are wrong labels, learned by heart.' : fresh > 95 ? 'A wrong label is outvoted by its neighbours. 87% on training data is right: the other 13% were labelled wrongly.' : 'With so many voters, the edge between the groups is in the wrong place.'}</p>
    </TryIt>
    <Prose>
      <h2>Whose data is it?</h2>
      <p>You record 40 perfect gestures at your desk. Then you hand the wand to your grandmother, who moves more gently. The model has never met anyone like her.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Hand the wand to someone else" goals={[['Train it so that it works for everyone: at least 95%.', family[1] >= 95]]}>
      <Choice label="Who recorded the 40 examples?" value={who} options={[['you', 'Only you'], ['everyone', 'Five different people']] as const} onChange={setWho} />
      <Metrics items={[['When you use it', `${family[0].toFixed(0)}%`, 'good'], ['When others use it', `${family[1].toFixed(0)}%`, family[1] >= 95 ? 'good' : 'bad']]} />
    </TryIt>
    <TryIt lesson={ID} first={4} title="Spot the bad data" goals={[['Which of these will let you down?', sorted(BIAS, cases)]]}>
      <Sort cases={BIAS} options={['Should work', 'Will fail']} answers={cases} onAnswer={setCases} />
    </TryIt>
    <Prose>
      <h2>Two kinds of wrong</h2>
      <p>Always look at mistakes in two piles. A <strong>false alarm</strong> says yes when it should say no. A <strong>miss</strong> says no when it should say yes. You can usually trade one for the other, and which matters more depends on the job. A smoke alarm should never miss. A voice assistant that wakes for no reason gets unplugged.</p>
    </Prose>
  </Lesson>
}
