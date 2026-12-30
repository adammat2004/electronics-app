import { useMemo } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import PixelGrid from '../components/PixelGrid'
import { Metrics, Pick, Slide, Tick } from '../components/LessonKit'
import { normalise, partImage, recognise, trainSorter, type Part } from '../sim/ml'

const INITIAL = { size: 8, turned: false, even: false, threshold: 0, bytes: 4, light: 1 }
const EXAMPLES = 60, TESTS = 60, ROOM = 20

export default function SortingCamera() {
  const [s, change, reset] = useExperiment('sorting-camera', INITIAL)
  const { size, turned, even, threshold, bytes, light } = s
  const r = useMemo(() => {
    const known = trainSorter({ size, turned, even, examples: EXAMPLES })
    const look = (kind: Part, seed: number) => ({ kind, image: partImage(kind, size, seed, { light }), ...{ guess: null as null | ReturnType<typeof recognise> } })
    const parts = Array.from({ length: TESTS }, (_, i) => look(i % 2 ? 'washer' : 'screw', 1000 + i))
    const nuts = Array.from({ length: TESTS }, (_, i) => look('nut', 2000 + i))
    for (const p of [...parts, ...nuts]) p.guess = recognise(known, p.image, even)
    return { parts, nuts }
  }, [size, turned, even, light])
  const sure = (p: typeof r.parts[number]) => p.guess!.confidence >= threshold
  const right = Math.round(r.parts.filter(p => sure(p) && p.guess!.kind === p.kind).length / TESTS * 100)
  const nuts = r.nuts.filter(sure).length
  const lowest = [...r.parts].map(p => p.guess!.confidence).sort((a, b) => a - b)[Math.floor(TESTS * .05)]
  const kB = EXAMPLES * size * size * bytes / 1024
  const dim = light < 1
  const steps: Experiment[] = [
    {
      title: 'Parts land any way up',
      body: 'A camera looks down at a belt of screws and washers and compares each picture with 60 examples. The examples were all photographed neatly, pointing the same way. On the belt, screws land at every angle.',
      task: 'Under bright light, get the shakiest matches up to 70% confidence or more.',
      hint: 'Turn the examples to random angles, so it has seen a screw pointing every way.',
      error: dim ? 'Set the light to bright for this step.' : lowest < 70 ? `Some parts match with only ${lowest}% confidence. The examples don’t look like the belt.` : null,
      success: 'Turning, moving and flipping your own examples is called augmentation. It’s the cheapest data you’ll ever get.',
    },
    {
      title: 'The lamp fails',
      body: 'One of the two lamps over the belt burns out. To a program that compares brightness, every picture is suddenly wrong.',
      task: 'Dim the light, then get at least 95% right again without touching the lamp.',
      hint: 'Stretch the brightness, so the darkest pixel is always 0 and the brightest is 1.',
      error: !dim ? 'Set the light to dim.' : right < 95 ? `${right}% right. A dim washer looks like a dark, empty belt.` : null,
      success: 'After stretching, a dim picture and a bright one look the same. Always prepare the pictures in exactly the same way for training and for use.',
    },
    {
      title: 'A stranger on the belt',
      body: 'Someone spills a box of nuts. The program only knows two answers, so each nut is called a washer or a screw. Look at the confidence, though: nuts score lower.',
      task: 'Set a minimum confidence that turns away all but one or two of the 60 nuts and still sorts at least 95% of the real parts. You may need a sharper picture.',
      hint: 'At 8 × 8 a nut looks almost like a washer. Try 16 × 16, with a minimum of about 68%.',
      error: !turned || !even ? 'Keep the turned examples and the stretched brightness.' : nuts > 2 ? `${nuts} of ${TESTS} nuts get through. Raise the minimum.` : right < 95 ? `Now it turns away good parts too: only ${right}% are sorted. ${size < 16 ? 'More pixels would separate them better.' : 'Lower the minimum a little.'}` : null,
      success: '“Not sure” is a useful answer. Those parts drop into a tray for a person to check.',
    },
    {
      title: 'Fit it on the camera',
      body: `The ESP32-CAM has ${ROOM} kB free for the examples. Each pixel is stored as a 4-byte float.`,
      task: `Get the examples into ${ROOM} kB and still turn away the nuts and sort 95%.`,
      hint: 'A pixel only needs 256 levels, which is one byte.',
      error: kB > ROOM ? `The examples take ${kB.toFixed(0)} kB.` : nuts > 2 ? `${nuts} nuts get through.` : right < 95 ? `Only ${right}% of parts are sorted.` : null,
      success: 'Doubling the width of the picture makes it four times bigger. One byte for each pixel pays for that.',
    },
    {
      title: 'A full shift',
      body: 'The lamp is repaired, so the belt is bright by day and dim by night. The settings mustn’t need changing in between.',
      task: 'Switch the light back to bright. Without changing anything else, the camera must still pass every test.',
      hint: 'If it fails in bright light, check that the stretched brightness is on and lower the minimum by a point or two.',
      error: dim ? 'Switch the light to bright.' : kB > ROOM ? `The examples take ${kB.toFixed(0)} kB.` : nuts > 2 ? `${nuts} nuts get through.` : right < 95 ? `Only ${right}% of parts are sorted.` : null,
      success: 'It copes with any angle, any light and things it has never seen. A bigger version of this checks nearly everything made in a factory.',
    },
  ]
  const samples = [r.parts[0], r.parts[1], r.parts[4], r.nuts[0]]
  return <Lab id="sorting-camera" steps={steps} reset={reset} hardware={<>
    <p>You need an ESP32-CAM board, a USB adapter to program it, a sheet of dark card and a desk lamp.</p>
    <ol>
      <li>Fix the camera about 15 cm above the card, looking straight down. Keep the lamp and the camera where they are from now on.</li>
      <li>Set the camera to grey pictures at 96 × 96. Average blocks of 6 × 6 pixels to get 16 × 16.</li>
      <li>Photograph 30 screws and 30 washers at different angles. Save each picture as 256 bytes in an array.</li>
      <li>Stretch the brightness, then compare a new picture with all 60 by adding up the squared differences. The smallest total wins.</li>
      <li>Light a green LED for a screw, a yellow one for a washer and a red one for “not sure”.</li>
      <li>For more kinds of parts, train a small convolutional network in Edge Impulse instead.</li>
    </ol>
  </>}>
    <div className="pixel-row">{samples.map(p => {
      const ok = sure(p), name = p.guess!.kind
      return <figure key={p.kind + p.image[0]}><PixelGrid pixels={even ? normalise(p.image) : p.image} size={size} label={`A ${p.kind} as the camera sees it`} /><figcaption>{!ok ? 'Not sure' : name === 'screw' ? 'Screw' : 'Washer'}, {p.guess!.confidence}%{ok && p.kind !== name && ' ✗'}</figcaption></figure>
    })}</div>
    <div className="lab-controls">
      <Pick label="Picture size" value={size} options={[[8, '8 × 8'], [16, '16 × 16'], [24, '24 × 24']] as const} onChange={v => change({ size: v })} />
      <Pick label="Light on the belt" value={light} options={[[1, 'Bright'], [.45, 'Dim']] as const} onChange={v => change({ light: v })} />
      <Pick label="Store each pixel as" value={bytes} options={[[4, '4-byte float'], [1, '1 byte']] as const} onChange={v => change({ bytes: v })} />
      <Slide label="Minimum confidence" value={threshold} min={0} max={95} unit="%" onChange={v => change({ threshold: v })} />
    </div>
    <div className="lab-controls">
      <Tick label="Turn the examples to random angles" checked={turned} onChange={v => change({ turned: v })} />
      <Tick label="Stretch the brightness" checked={even} onChange={v => change({ even: v })} />
    </div>
    <Metrics items={[['Parts sorted correctly', `${right}%`, right >= 95 ? 'good' : 'bad'], ['Nuts let through', `${nuts} of ${TESTS}`, nuts <= 2 ? 'good' : 'bad'], ['Examples take', `${kB.toFixed(0)} kB`, kB <= ROOM ? 'good' : 'bad']]} />
    <p className="lab-note">The pictures are drawn by the app with some camera noise. The matching is real, and is done again each time you change a setting.</p>
  </Lab>
}
