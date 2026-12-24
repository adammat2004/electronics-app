import { useMemo } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Scatter from '../components/Scatter'
import { Metrics, Pick, Slide, Tick } from '../components/LessonKit'
import { testWand, type Feature, type Wand } from '../sim/ml'

const PAIRS: Record<string, [Feature, Feature]> = { sh: ['strength', 'height'], sr: ['strength', 'rhythm'], rh: ['rhythm', 'height'] }
const INITIAL = { pair: 'sh', examples: 4, who: 'you' as Wand['who'], tester: 'you' as Wand['who'], idle: false, k: 1, votes: 1 }

export default function GestureWand() {
  const [s, change, reset] = useExperiment('gesture-wand', INITIAL)
  const { pair, examples, who, tester, idle, k, votes } = s
  const r = useMemo(() => testWand({ features: PAIRS[pair], examples, who, idle, k, votes: Math.min(votes, k) }, tester), [pair, examples, who, idle, k, votes, tester])
  const bytes = r.train.length * 8
  const good = pair === 'sr'
  const needFamily = tester !== 'everyone' ? 'Hand the wand to the family for this test.' : null
  const steps: Experiment[] = [
    {
      title: 'Measure the right things',
      body: 'The wand holds a motion sensor. You’ve recorded a few circles and a few shakes, and the program describes each with two numbers. One of the two it uses now, the height of your hand, is the same for both gestures.',
      task: 'Change the features and record more examples until the wand gets at least 98 of your own 100 test gestures right.',
      hint: 'Use strength and turns per second, with 10 or more examples of each.',
      error: tester !== 'you' ? 'Test it on yourself first.' : !good ? 'Height says nothing about the gesture. Choose the other two features.' : r.right < 98 ? `It gets ${r.right}. Record more examples.` : null,
      success: 'Two good numbers beat ten poor ones. The groups are now well apart.',
    },
    {
      title: 'Let the family try',
      body: 'You recorded everything yourself. Other people swing more gently and more slowly, so their gestures land in places the wand has never seen.',
      task: 'Test it on the family. Then fix the training data until it gets at least 95 right for them.',
      hint: 'Record the examples from five people instead of only you.',
      error: needFamily ?? (!good ? 'Go back to strength and turns per second.' : r.right < 95 ? `It gets ${r.right} of the family’s gestures right. ${who === 'you' ? 'It has only ever seen yours.' : 'Record more examples.'}` : null),
      success: 'You didn’t change the program at all. Better data did it.',
    },
    {
      title: 'Teach it “nothing”',
      body: 'The wand only knows two words. Walk to the kitchen with it and it has to call every step a circle or a shake, so it casts spells all the way there.',
      task: 'Record ordinary movement as a third kind, and get the false spells below 15 in 100.',
      hint: 'Tick “Also record ordinary movement”.',
      error: needFamily ?? (!idle ? `It casts a spell for ${r.falseCasts} of 100 ordinary movements.` : r.falseCasts >= 15 ? `Still ${r.falseCasts} false spells. Record more examples of each.` : null),
      success: 'Every recogniser needs examples of “none of these”. It’s the group people most often forget.',
    },
    {
      title: 'Only act when sure',
      body: 'Some gestures land on a border. With one neighbour voting, the wand always sounds certain. With several, you can ask for a clear majority and do nothing otherwise.',
      task: 'Get the false spells down to 2 in 100 or fewer, and still recognise at least 90 real gestures.',
      hint: 'Try 3 neighbours and ask for all 3 to agree. Around 20 examples of each works well.',
      error: needFamily ?? (!idle ? 'Keep the ordinary movement examples.' : r.falseCasts > 2 ? `${r.falseCasts} false spells. Ask for more agreement.` : r.right < 90 ? `It’s too fussy: only ${r.right} real gestures work.` : null),
      success: 'You traded a few missed gestures for far fewer false ones. For a wand that’s right. For a fall alarm you’d choose the other way.',
    },
    {
      title: 'Fit it on the chip',
      body: 'This method keeps every example in memory and compares each new gesture with all of them. The board has 512 bytes to spare, and each example takes 8.',
      task: 'Get the examples into 512 bytes and still pass: 90 or more right, 2 or fewer false spells.',
      hint: '512 ÷ 8 is 64 examples, shared by three kinds. That’s 21 of each at most.',
      error: needFamily ?? (!idle ? 'Keep the ordinary movement examples.' : bytes > 512 ? `That’s ${bytes} bytes.` : r.falseCasts > 2 || r.right < 90 ? `${r.right} right and ${r.falseCasts} false spells. Adjust the votes, or use as many examples as fit.` : null),
      success: 'A working gesture recogniser in half a kilobyte. A neural network does the same job when there are too many examples to keep.',
    },
  ]
  return <Lab id="gesture-wand" steps={steps} reset={reset} hardware={<>
    <p>You need an ESP32 (or an Arduino Nano 33 BLE Sense, which has the motion sensor built in), an MPU-6050 motion sensor and a stick.</p>
    <ol>
      <li>Connect the MPU-6050 over I2C: 3.3 V, GND, SDA to GPIO21 and SCL to GPIO22. Tape it to the end of the stick.</li>
      <li>Read the acceleration 50 times a second. When it moves more than usual, keep the next second of readings.</li>
      <li>Work out the two features. Strength is the average size of the acceleration after taking away 1 g. Turns per second is how often one axis crosses its average, divided by two.</li>
      <li>Print them with a label and copy at least 20 of each kind into an array in your sketch. Ask other people to do some.</li>
      <li>Write the nearest-neighbour vote as a loop over the array, and light an LED for each gesture. Edge Impulse can do the same job with a neural network.</li>
    </ol>
  </>}>
    <Scatter examples={r.train} features={PAIRS[pair]} k={k} />
    <div className="lab-controls">
      <Pick label="Features" value={pair} options={[['sh', 'Strength and height'], ['sr', 'Strength and rhythm'], ['rh', 'Rhythm and height']]} onChange={v => change({ pair: v })} />
      <Slide label="Examples of each" value={examples} min={2} max={40} onChange={v => change({ examples: v })} />
      <Pick label="Recorded by" value={who} options={[['you', 'Only you'], ['everyone', 'Five people']] as const} onChange={v => change({ who: v })} />
      <Pick label="Tested on" value={tester} options={[['you', 'You'], ['everyone', 'The family']] as const} onChange={v => change({ tester: v })} />
    </div>
    <div className="lab-controls">
      <Pick label="Neighbours that vote" value={k} options={[[1, '1'], [3, '3'], [5, '5'], [7, '7']] as const} onChange={v => change({ k: v, votes: Math.min(votes, v) })} />
      <Slide label="Votes needed" value={Math.min(votes, k)} min={1} max={k} text={`${Math.min(votes, k)} of ${k}`} onChange={v => change({ votes: v })} />
      <Tick label="Also record ordinary movement" checked={idle} onChange={v => change({ idle: v })} />
    </div>
    <Metrics items={[['Gestures right', `${r.right} of 100`, r.right >= 95 ? 'good' : r.right < 90 ? 'bad' : undefined], ['False spells while walking', `${r.falseCasts} of 100`, r.falseCasts <= 2 ? 'good' : r.falseCasts > 15 ? 'bad' : undefined], ['Memory', `${bytes} bytes`, bytes <= 512 ? 'good' : 'bad']]} />
    <p className="lab-note">The gestures are made up, but the classifier is real and runs on them as you change the settings.</p>
  </Lab>
}
