/** Small, real machine learning on made-up data. The same seed gives the same data every time. */
export function random(seed: number) {
  let s = seed * 7919 % 2147483647 || 1
  const next = () => (s = s * 48271 % 2147483647) / 2147483647
  return { next, normal: (mean = 0, spread = 1) => mean + spread * Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next()) }
}

export type Gesture = 'circle' | 'shake' | 'other'
export const FEATURES = { strength: 'Strength', rhythm: 'Turns per second', height: 'Height of the hand' } as const
export type Feature = keyof typeof FEATURES
export type Example = { label: Gesture } & Record<Feature, number>

/** Gestures described by three numbers. Other people move more gently and slowly than you. `other` is walking about and scratching. */
export function gestures(count: number, seed: number, who: 'you' | 'everyone' = 'you', kinds: Gesture[] = ['circle', 'shake']): Example[] {
  const r = random(seed)
  return Array.from({ length: count }, (_, i) => {
    const label = kinds[i % kinds.length]
    const gentle = who === 'everyone' ? .5 + .6 * r.next() : 1
    const [strength, rhythm] = label === 'circle' ? [r.normal(3.6, .5), r.normal(1.5, .25)] : label === 'shake' ? [r.normal(7, .9), r.normal(4.2, .6)] : [r.normal(1.4, .5), r.normal(2.6, 1)]
    const clip = (v: number) => Math.min(9.9, Math.max(.1, v))
    return { label, strength: clip(strength * gentle), rhythm: clip(rhythm * (label === 'other' ? 1 : .35 + .65 * gentle)), height: clip(r.normal(5, 1.8)) }
  })
}

/** Vote among the k nearest examples. `share` is how many of them agreed. */
export function nearest(train: Example[], x: Pick<Example, Feature>, features: [Feature, Feature], k: number) {
  const near = train.map(e => ({ label: e.label, d: Math.hypot(...features.map(f => e[f] - x[f])) })).sort((a, b) => a.d - b.d).slice(0, k)
  const votes = new Map<Gesture, number>()
  near.forEach(n => votes.set(n.label, (votes.get(n.label) ?? 0) + 1))
  const [label, count] = [...votes].sort((a, b) => b[1] - a[1])[0]
  return { label, share: count / near.length }
}

export const accuracy = (train: Example[], test: Example[], features: [Feature, Feature], k: number) =>
  test.filter(e => nearest(train, e, features, k).label === e.label).length / test.length * 100

/** Some examples get the wrong label, as happens when people label data. */
export const mislabel = (list: Example[], every: number): Example[] => list.map((e, i) => i % every === every - 1 ? { ...e, label: e.label === 'circle' ? 'shake' : 'circle' } : e)

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))

/** Train a network with one hidden layer (or none) by gradient descent on a truth table with two inputs. */
export function trainNetwork(targets: number[], hidden: number, rounds: number) {
  const r = random(11), inputs = [[0, 0], [0, 1], [1, 0], [1, 1]]
  const w1 = Array.from({ length: hidden }, () => [r.normal(), r.normal(), r.normal()])
  const w2 = Array.from({ length: (hidden || 2) + 1 }, () => r.normal())
  const forward = (x: number[]) => {
    const h = hidden ? w1.map(w => Math.tanh(w[0] * x[0] + w[1] * x[1] + w[2])) : x
    return { h, y: sigmoid(h.reduce((s, v, i) => s + v * w2[i], w2[w2.length - 1])) }
  }
  const loss: [number, number][] = []
  const rate = .3
  for (let n = 0; n <= rounds; n++) {
    let total = 0
    const seen = inputs.map((x, i) => ({ x, t: targets[i], ...forward(x) }))
    for (const { t, y } of seen) total += (y - t) ** 2 / 4
    if (n % Math.max(1, Math.round(rounds / 80)) === 0) loss.push([n, total])
    if (n === rounds) break
    for (const { x, t, h, y } of seen) {
      const e = y - t
      if (hidden) w1.forEach((w, i) => {
        const g = e * w2[i] * (1 - h[i] ** 2) * rate
        w[0] -= g * x[0]; w[1] -= g * x[1]; w[2] -= g
      })
      h.forEach((v, i) => { w2[i] -= e * v * rate })
      w2[w2.length - 1] -= e * rate
    }
  }
  const outputs = inputs.map(x => forward(x).y)
  return { outputs, loss, right: outputs.filter((y, i) => (y > .5 ? 1 : 0) === targets[i]).length }
}

/** Numbers to store in a network with one hidden layer, counting a bias for each neuron. */
export const weights = (inputs: number, hidden: number, outputs: number) => (inputs + 1) * hidden + (hidden + 1) * outputs

/** Round to the nearest of 2^bits evenly spaced levels from -1 to 1. */
export function quantise(v: number, bits: number) {
  const step = 2 / (2 ** bits - 1)
  return Math.round((v + 1) / step) * step - 1
}

export type Kernel = number[]
/** Slide a 3 × 3 kernel over a square image, without going past its edges. */
export function convolve(image: number[][], kernel: Kernel) {
  const n = image.length - 2
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => kernel.reduce((s, k, i) => s + k * image[y + Math.floor(i / 3)][x + i % 3], 0)))
}

export type Part = 'screw' | 'washer' | 'nut'
/** A part on a conveyor belt seen from above, `size` pixels square. Brightness from 0 to 1. */
export function partImage(kind: Part, size: number, seed: number, { turned = true, light = 1 }: { turned?: boolean; light?: number } = {}) {
  const r = random(seed)
  const angle = turned ? r.next() * Math.PI : (r.next() - .5) * .2
  const cx = (r.next() - .5) * .1, cy = (r.next() - .5) * .1
  const c = Math.cos(angle), s = Math.sin(angle)
  const inside = (px: number, py: number) => {
    const x = (px - cx) * c + (py - cy) * s, y = (py - cy) * c - (px - cx) * s
    const d = Math.hypot(x, y)
    if (kind === 'washer') return d < .33 && d > .17
    if (kind === 'nut') return Math.max(Math.abs(x), Math.abs(x) / 2 + Math.abs(y) * .866) < .3 && d > .12
    return Math.abs(y) < .07 && x > -.36 && x < .36 || Math.abs(y) < .16 && x >= .24 && x < .4
  }
  const out: number[] = []
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let hit = 0
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (inside((i + (a + .5) / 4) / size - .5, (j + (b + .5) / 4) / size - .5)) hit++
    out.push(Math.max(0, Math.min(1, (.12 + .8 * hit / 16) * light + r.normal(0, .03))))
  }
  return out
}

/** Stretch a picture so that its darkest pixel is 0 and its brightest is 1. */
export function normalise(image: number[]) {
  const lo = Math.min(...image), hi = Math.max(...image)
  return image.map(v => (v - lo) / (hi - lo || 1))
}

export interface Sorter { size: number; turned: boolean; even: boolean; examples: number }
export type Known = { kind: Part; image: number[] }

export function trainSorter({ size, turned, even, examples }: Sorter): Known[] {
  return Array.from({ length: examples }, (_, i) => {
    const kind: Part = i % 2 ? 'washer' : 'screw'
    const image = partImage(kind, size, 100 + i, { turned })
    return { kind, image: even ? normalise(image) : image }
  })
}

/** Compare a picture with every example. Confidence falls as the best match gets worse. */
export function recognise(known: Known[], picture: number[], even: boolean) {
  const image = even ? normalise(picture) : picture
  const best = known.map(k => ({ kind: k.kind, d: Math.sqrt(k.image.reduce((s, v, i) => s + (v - image[i]) ** 2, 0) / image.length) })).sort((a, b) => a.d - b.d)[0]
  return { kind: best.kind, confidence: Math.max(0, Math.round(100 * (1 - best.d * 2))) }
}

/** The upper tail of a normal curve (Abramowitz and Stegun 7.1.26). */
export function tail(z: number) {
  const t = 1 / (1 + .3275911 * Math.abs(z) / Math.SQRT2)
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z / 2)
  return z >= 0 ? (1 - erf) / 2 : (1 + erf) / 2
}

export interface Spotter { bands: number; hidden: number; bits: 32 | 8; threshold: number }
/** Half a second of sound as 25 slices of `bands` loudness values. */
export const SLICES = 25
/** Loud sounds that aren't glass, in an ordinary week at home. */
const SOUNDS = 2000

/**
 * A teaching model of a glass-break detector. A bigger network pulls the two
 * kinds of sound further apart, with less and less to gain; the threshold (as a
 * percentage) then decides how sure it has to be.
 */
export function spotter({ bands, hidden, bits, threshold }: Spotter) {
  const count = weights(bands * SLICES, hidden, 2)
  const apart = 5.6 * (1 - Math.exp(-count / 4500)) * (bands === 8 ? .8 : 1) - (bits === 8 ? .06 : 0)
  const cut = 1 + threshold / 100 * 3.5
  return {
    count,
    kB: count * bits / 8 / 1024,
    // An ESP32 manages roughly 20 million float or 80 million 8-bit multiply-adds a second in this kind of code.
    ms: count / (bits === 8 ? 80000 : 20000) + bands * .6,
    caught: 100 * tail(cut - apart),
    falseAlarms: SOUNDS * tail(cut),
    right: 100 * tail(-apart / 2),
  }
}

export interface Wand { features: [Feature, Feature]; examples: number; who: 'you' | 'everyone'; idle: boolean; votes: number; k: number }
/** Train the wand, then try it on new gestures and on someone who is only walking about. */
export function testWand({ features, examples, who, idle, votes, k }: Wand, tester: 'you' | 'everyone') {
  const train = gestures(examples * (idle ? 3 : 2), 5, who, idle ? ['circle', 'shake', 'other'] : ['circle', 'shake'])
  const answer = (e: Example) => {
    const { label, share } = nearest(train, e, features, k)
    return label === 'other' || share * k < votes - .01 ? 'nothing' : label
  }
  const real = gestures(100, 98, tester), walking = gestures(100, 97, tester, ['other'])
  return {
    train,
    right: real.filter(e => answer(e) === e.label).length,
    wrong: real.filter(e => answer(e) !== e.label && answer(e) !== 'nothing').length,
    falseCasts: walking.filter(e => answer(e) !== 'nothing').length,
  }
}
