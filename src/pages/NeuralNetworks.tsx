import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { trainNetwork } from '../sim/ml'
import type { Question } from '../components/Quiz'

const ID = 'neural-networks'
const QUIZ: Question[] = [
  { text: 'What does one neuron do?', opts: ['Multiplies each input by a weight, adds them up and decides', 'Stores a picture', 'Searches the internet'], right: 0, why: 'That’s all. The cleverness comes from having many of them.' },
  { text: 'What changes while a network is trained?', opts: ['The number of layers', 'The weights', 'The inputs'], right: 1, why: 'Each round nudges every weight a little in the direction that makes the error smaller.' },
  { text: 'Why add a hidden layer?', opts: ['To separate things a straight line can’t', 'To save memory', 'To make training quicker'], right: 0, why: 'One neuron can only draw one straight line. Layers combine lines into shapes.' },
]
const INPUTS = [[0, 0], [0, 1], [1, 0], [1, 1]]

export default function NeuralNetworks() {
  const [w1, setW1] = useState(0), [w2, setW2] = useState(0), [bias, setBias] = useState(1)
  const [hidden, setHidden] = useState(0)
  const [rounds, setRounds] = useState(0)
  const out = INPUTS.map(([a, b]) => a * w1 + b * w2 + bias > 0 ? 1 : 0)
  const is = (t: number[]) => out.every((v, i) => v === t[i])
  const net = useMemo(() => trainNetwork([0, 1, 1, 0], hidden, rounds), [hidden, rounds])
  const top = Math.max(1, rounds)
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A neural network is a pile of very simple sums. One neuron can make a yes-or-no decision. A few thousand together can recognise a voice.">
    <Prose>
      <h2>One neuron</h2>
      <p>A neuron takes some inputs and gives each a <strong>weight</strong>: how much it counts, and whether it counts for or against. It adds them up with one more number, the <strong>bias</strong>. If the total is above zero, it says yes.</p>
      <div className="formula">total = motion × w₁ + dark × w₂ + bias</div>
    </Prose>
    <TryIt lesson={ID} title="Set the weights by hand" goals={[
      ['Turn the light on only when there’s motion AND it’s dark.', is([0, 0, 0, 1])],
      ['Change only the bias, and turn it on for motion OR dark.', is([0, 1, 1, 1])],
    ]}>
      <div className="lab-controls">
        <Slide label="Motion weight" value={w1} min={-5} max={5} onChange={setW1} />
        <Slide label="Dark weight" value={w2} min={-5} max={5} onChange={setW2} />
        <Slide label="Bias" value={bias} min={-10} max={10} onChange={setBias} />
      </div>
      <div className="table-scroll"><table className="truth-table"><thead><tr><th>Motion</th><th>Dark</th><th>Total</th><th>Light</th></tr></thead>
        <tbody>{INPUTS.map(([a, b], i) => <tr key={i}><td>{a ? 'yes' : 'no'}</td><td>{b ? 'yes' : 'no'}</td><td>{a * w1 + b * w2 + bias}</td><td>{out[i] ? 'ON' : 'off'}</td></tr>)}</tbody></table></div>
    </TryIt>
    <Prose>
      <h2>Let it find its own weights</h2>
      <p>Nobody sets a thousand weights by hand. <strong>Training</strong> starts with random ones, shows the network an example, measures how wrong it was, and nudges every weight a little to make that error smaller. Then it does that again, thousands of times.</p>
      <p>Some patterns defeat a single neuron. Take a hall light with a switch at each end. It’s on when exactly <strong>one</strong> switch is up, which you may remember as XOR. No choice of weights does that. Put a <strong>hidden layer</strong> of neurons in between and it can.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Train the hall light" goals={[
      ['Train a single neuron for 1,000 rounds. It can’t get all four right.', hidden === 0 && rounds >= 1000 && net.right < 4],
      ['Add a hidden layer of 4 and see it get all four.', hidden === 4 && net.right === 4],
      ['Get the error below 0.01.', hidden > 0 && rounds > 0 && net.loss[net.loss.length - 1][1] < .01],
    ]}>
      <Plot x={[0, top]} y={[0, .5]} xTicks={[[0, '0'], [top / 2, `${top / 2}`], [top, `${top} rounds`]]} yTicks={[[0, '0'], [.25, '0.25'], [.5, '0.5']]} lines={[{ label: 'Error', color: '#fbbe68', points: net.loss }]} label={`Error after ${rounds} rounds: ${net.loss[net.loss.length - 1][1].toFixed(3)}. ${net.right} of 4 right.`} />
      <div className="lab-controls">
        <Pick label="Hidden neurons" value={hidden} options={[[0, 'None'], [2, '2'], [4, '4'], [8, '8']] as const} onChange={setHidden} />
        <Slide label="Training rounds" value={rounds} min={0} max={2000} step={50} onChange={setRounds} />
      </div>
      <Metrics items={[...INPUTS.map(([a, b], i): [string, string, 'good' | 'bad'] => [`${a ? 'up' : 'down'}, ${b ? 'up' : 'down'}`, `${(net.outputs[i] * 100).toFixed(0)}%`, (net.outputs[i] > .5) === (a !== b) ? 'good' : 'bad'])]} />
      <p className="lab-note">This really trains in your browser. Each box shows how sure the network is that the light should be on. {hidden === 2 && net.right < 4 && 'Two hidden neurons could do it in theory, but from this random start training got stuck.'}</p>
    </TryIt>
    <Prose>
      <h2>Bigger networks</h2>
      <p>A network that hears a word has the same parts: a few hundred inputs, one or more hidden layers and an output for each answer. It has thousands of weights. You train it on a laptop or a server, often with TensorFlow or PyTorch, and then copy only the finished weights to the device.</p>
      <p>Running it is just multiplying and adding, which small chips do well. Next, <Link to="/theory/tiny-models">make it small enough to fit</Link>.</p>
    </Prose>
  </Lesson>
}
