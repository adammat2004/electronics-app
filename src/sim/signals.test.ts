import { expect, test } from 'vitest'
import { aliasOf, antennaMatch, applyFilter, audio, constellation, fresnel, judgeFilter, loudness, pathLoss, quarterWave, sendBits, tankReadings } from './signals'

test('sampling too slowly shows a wave that isn’t there', () => {
  expect(aliasOf(9, 10)).toBe(1)
  expect(aliasOf(3, 40)).toBe(3)
  expect(aliasOf(9, 19)).toBe(9)
})

test('more smoothing means less wobble and more delay', () => {
  const calm = tankReadings(false)
  for (const kind of ['mean', 'smooth', 'median'] as const) {
    const little = judgeFilter(applyFilter(calm, kind, 5)), lots = judgeFilter(applyFilter(calm, kind, 31))
    expect(lots.wobble).toBeLessThan(little.wobble)
    expect(lots.delay).toBeGreaterThan(little.delay)
  }
})

test('only the median shrugs off wild readings without being slow', () => {
  const wild = tankReadings(true)
  const good = (kind: 'mean' | 'smooth' | 'median') => [3, 5, 7, 9, 11, 15, 21, 31].some(n => { const j = judgeFilter(applyFilter(wild, kind, n)); return j.worst < 4 && j.delay <= .5 })
  expect([good('mean'), good('smooth'), good('median')]).toEqual([false, false, true])
})

test('amplifier power, clipping and loudness', () => {
  expect(audio(1, 20, 5, 8)).toMatchObject({ clipped: true, peak: 4, watts: 1 })
  expect(audio(1, 10, 11.1, 4).watts).toBeCloseTo(12.5)
  expect(loudness(88, 10, 1)).toBeCloseTo(98)
  expect(loudness(88, 1, 2)).toBeCloseTo(82, 1)
})

test('fading breaks ASK before FSK or PSK, and dense constellations need a clean signal', () => {
  expect(sendBits('ask', 1, 0).wrong).toBe(0)
  expect(sendBits('ask', .4, 0).wrong).toBeGreaterThan(0)
  for (const kind of ['fsk', 'psk'] as const) expect(sendBits(kind, .4, .2).wrong).toBe(0)
  expect(constellation(8, .02).wrong).toBe(0)
  expect(constellation(8, .1).wrong).toBeGreaterThan(50)
  expect([constellation(6, .1).wrong > 0, constellation(4, .1).wrong]).toEqual([true, 0])
})

test('radio sums agree with the textbook', () => {
  expect(quarterWave(868)).toBeCloseTo(82, 0)
  expect(antennaMatch(quarterWave(433), 433)).toBeCloseTo(1)
  expect(antennaMatch(82, 433)).toBeLessThan(.2)
  expect(pathLoss(2, 868) - pathLoss(1, 868)).toBeCloseTo(6.02, 1)
  expect(pathLoss(5, 868)).toBeCloseTo(105.2, 1)
  expect(fresnel(5, 868)).toBeCloseTo(20.8, 1)
})
