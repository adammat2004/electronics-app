import { expect, test } from 'vitest'
import { accuracy, convolve, gestures, mislabel, partImage, quantise, recognise, spotter, tail, testWand, trainNetwork, trainSorter, weights, type Wand } from './ml'

test('memorising every example beats the training data and loses on new data', () => {
  const noisy = mislabel(gestures(60, 5, 'everyone'), 7), fresh = gestures(100, 98, 'everyone')
  const score = (k: number) => [accuracy(noisy, noisy, ['strength', 'rhythm'], k), accuracy(noisy, fresh, ['strength', 'rhythm'], k)]
  expect(score(1)[0]).toBe(100)
  expect(score(1)[1]).toBeLessThan(90)
  expect(score(5)[1]).toBeGreaterThan(95)
  expect(score(59)[1]).toBeLessThan(95)
})

test('one neuron learns AND but not XOR, and a hidden layer learns both', () => {
  expect(trainNetwork([0, 0, 0, 1], 0, 1000).right).toBe(4)
  for (const rounds of [500, 1000, 2000]) expect(trainNetwork([0, 1, 1, 0], 0, rounds).right).toBeLessThan(4)
  expect(trainNetwork([0, 1, 1, 0], 4, 1000).right).toBe(4)
  expect(trainNetwork([0, 1, 1, 0], 4, 2000).loss.at(-1)![1]).toBeLessThan(.01)
})

test('counting weights, rounding them and finding edges', () => {
  expect(weights(400, 256, 4)).toBe(401 * 256 + 257 * 4)
  expect(quantise(.4, 8)).toBeCloseTo(.4, 2)
  expect(Math.abs(quantise(.4, 2) - .4)).toBeGreaterThan(.05)
  expect(tail(1.96)).toBeCloseTo(.025, 3)
  expect(tail(-1)).toBeCloseTo(.841, 3)
  const half = Array.from({ length: 5 }, () => [0, 0, 1, 1, 1])
  expect(convolve(half, [-1, 0, 1, -1, 0, 1, -1, 0, 1])[0]).toEqual([3, 3, 0])
})

test('the gesture wand improves with each fix in the project', () => {
  const wand = (o: Partial<Wand>, who: 'you' | 'everyone') => testWand({ features: ['strength', 'rhythm'], examples: 20, who: 'everyone', idle: true, k: 3, votes: 3, ...o }, who)
  expect(wand({ features: ['strength', 'height'], idle: false, k: 1, votes: 1, who: 'you' }, 'you').right).toBeLessThan(98)
  expect(wand({ idle: false, k: 1, votes: 1, who: 'you' }, 'everyone').right).toBeLessThan(90)
  expect(wand({ idle: false, k: 1, votes: 1 }, 'everyone').falseCasts).toBeGreaterThan(90)
  const best = wand({}, 'everyone')
  expect(best.right).toBeGreaterThanOrEqual(90)
  expect(best.falseCasts).toBeLessThanOrEqual(2)
  expect(best.train.length * 8).toBeLessThanOrEqual(512)
})

test('the sound spotter can meet every limit at once, but not by accident', () => {
  const good = spotter({ bands: 16, hidden: 32, bits: 8, threshold: 70 })
  expect(good.right).toBeGreaterThan(99)
  expect(good.kB).toBeLessThan(20)
  expect(good.falseAlarms).toBeLessThan(1)
  expect(good.caught).toBeGreaterThan(95)
  expect(spotter({ bands: 16, hidden: 32, bits: 32, threshold: 70 }).kB).toBeGreaterThan(20)
  expect(spotter({ bands: 8, hidden: 64, bits: 8, threshold: 70 }).right).toBeLessThan(99)
})

test('the sorting camera copes with angles, light and strangers', () => {
  const known = trainSorter({ size: 16, turned: true, even: true, examples: 60 })
  for (const light of [1, .45]) {
    const parts = Array.from({ length: 60 }, (_, i) => ({ kind: i % 2 ? 'washer' as const : 'screw' as const, seed: 1000 + i }))
      .map(({ kind, seed }) => ({ kind, ...{ got: recognise(known, partImage(kind, 16, seed, { light }), true) } }))
    expect(parts.filter(p => p.got.kind === p.kind && p.got.confidence >= 68).length).toBeGreaterThanOrEqual(57)
    const nuts = Array.from({ length: 60 }, (_, i) => recognise(known, partImage('nut', 16, 2000 + i, { light }), true).confidence)
    expect(nuts.filter(c => c >= 68).length).toBeLessThanOrEqual(2)
  }
})
