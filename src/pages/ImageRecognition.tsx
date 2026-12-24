import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import PixelGrid from '../components/PixelGrid'
import { convolve, type Kernel } from '../sim/ml'
import type { Question } from '../components/Quiz'

const ID = 'image-recognition'
const QUIZ: Question[] = [
  { text: 'What does a convolution do?', opts: ['Slides a small filter over the picture and reports where it matches', 'Shrinks the file', 'Finds the average colour'], right: 0, why: 'The same few weights are used everywhere, so it finds a pattern wherever it is.' },
  { text: 'Who chooses the numbers in the filters of a trained network?', opts: ['The programmer', 'Training does', 'The camera'], right: 1, why: 'The first layer usually ends up with edge finders much like the ones you tried.' },
  { text: 'How is this different from tracking a ball by colour?', opts: ['It isn’t', 'It recognises shape, so it still works when colours change', 'It’s faster'], right: 1, why: 'Colour tracking is faster and simpler, but fails if two things share a colour or the light changes.' },
]
const N = 14
type Shape = 'box' | 'plus' | 'stripes'
const draw = (shape: Shape, dx: number) => Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x0) => {
  const x = x0 - dx
  if (shape === 'box') return x >= 3 && x <= 8 && y >= 4 && y <= 9 ? 1 : 0
  if (shape === 'plus') return (x === 5 || x === 6) && y >= 2 && y <= 11 || (y === 6 || y === 7) && x >= 1 && x <= 10 ? 1 : 0
  return y >= 2 && y <= 11 && y % 4 < 2 && x >= 1 && x <= 10 ? 1 : 0
}))
const KERNELS: Record<string, { name: string; k: Kernel }> = {
  blur: { name: 'Blur', k: [1, 1, 1, 1, 1, 1, 1, 1, 1].map(v => v / 9) },
  upright: { name: 'Upright edges', k: [-1, 0, 1, -1, 0, 1, -1, 0, 1] },
  level: { name: 'Level edges', k: [-1, -1, -1, 0, 0, 0, 1, 1, 1] },
}

export default function ImageRecognition() {
  const [shape, setShape] = useState<Shape>('box')
  const [kernel, setKernel] = useState('level')
  const [dx, setDx] = useState(0)
  const image = draw(shape, dx)
  const strength = (k: string) => convolve(image, KERNELS[k].k).map(r => r.map(v => k === 'blur' ? v : Math.abs(v) / 3))
  const out = strength(kernel)
  const total = (k: string) => strength(k).flat().reduce((a, b) => a + b, 0)
  const level = total('level'), upright = total('upright')
  const answer = level > upright * 2.5 ? 'stripes' : 'box or plus'
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="To a camera, a picture is a grid of numbers. A network finds shapes in it by sliding tiny filters across, looking for edges first, then corners, then whole objects.">
    <Prose>
      <h2>A filter that slides</h2>
      <p>Take nine numbers in a 3 × 3 square, called a <strong>kernel</strong>. Lay it on a corner of the picture, multiply each number by the pixel beneath it and add up the nine results. That’s one pixel of the output. Move along by one and repeat until you’ve covered the picture. This is <strong>convolution</strong>.</p>
      <p>With −1s on the left and 1s on the right, a plain area adds up to 0. The total is large only where dark changes to light from left to right, which is an edge.</p>
    </Prose>
    <TryIt lesson={ID} title="Find the edges" goals={[
      ['Blur the box.', kernel === 'blur' && shape === 'box'],
      ['Find only the left and right sides of the box.', shape === 'box' && kernel === 'upright'],
      ['Use the same filter on the stripes. Their long edges vanish.', shape === 'stripes' && kernel === 'upright'],
    ]}>
      <div className="pixel-row">
        <figure><PixelGrid pixels={image.flat()} size={N} label={`Picture of a ${shape}`} /><figcaption>Picture</figcaption></figure>
        <figure><div className="kernel" aria-label="Kernel">{KERNELS[kernel].k.map((v, i) => <span key={i}>{kernel === 'blur' ? '⅑' : `${v}`.replace('-', '−')}</span>)}</div><figcaption>Kernel</figcaption></figure>
        <figure><PixelGrid pixels={out.flat()} size={N - 2} label={`Result of ${KERNELS[kernel].name.toLowerCase()}`} /><figcaption>Result</figcaption></figure>
      </div>
      <div className="lab-controls">
        <Pick label="Picture" value={shape} options={[['box', 'Box'], ['plus', 'Plus'], ['stripes', 'Stripes']] as const} onChange={setShape} />
        <Pick label="Kernel" value={kernel} options={Object.entries(KERNELS).map(([id, k]) => [id, k.name] as const)} onChange={setKernel} />
      </div>
    </TryIt>
    <Prose>
      <h2>From edges to answers</h2>
      <p>One filter gives one map. Add up each map and you have a few numbers that say “lots of level edges, few upright ones”. Those are features, and they’re a much better start than raw pixels. They also hardly change when the object moves.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Recognise the stripes anywhere" goals={[
      ['Show it the stripes, and check that it says so.', shape === 'stripes' && answer === 'stripes'],
      ['Move the stripes 3 pixels. The totals don’t change.', shape === 'stripes' && dx === 3],
    ]}>
      <PixelGrid pixels={image.flat()} size={N} label={`Picture of a ${shape}, moved ${dx} pixels`} />
      <div className="lab-controls">
        <Pick label="Picture" value={shape} options={[['box', 'Box'], ['plus', 'Plus'], ['stripes', 'Stripes']] as const} onChange={setShape} />
        <Slide label="Move right" value={dx} min={0} max={3} unit="px" onChange={setDx} />
      </div>
      <Metrics items={[['Upright edges', upright.toFixed(0)], ['Level edges', level.toFixed(0)], ['Answer', answer]]} />
    </TryIt>
    <Prose>
      <h2>A convolutional network</h2>
      <p>A <strong>CNN</strong> stacks these layers. The first finds edges. The next looks at the edge maps and finds corners and curves, then the next finds parts of objects. After each layer the maps are shrunk, keeping only the strongest value in each small block, which is called <strong>pooling</strong>. A final layer votes on the answer.</p>
      <p>An ESP32-CAM can run a small one on a 96 × 96 grey picture. Try out the ideas in the <Link to="/projects/sorting-camera">sorting camera</Link>.</p>
    </Prose>
  </Lesson>
}
