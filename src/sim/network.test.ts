import { expect, test } from 'vitest'
import { bleCurrent, hosts, loraAirtime, loraCurrent, loraRange, maskOf, sameNetwork, sendPackets, topicMatches, years } from './network'

test('addresses share a network only when the prefix agrees', () => {
  expect(sameNetwork('192.168.1.20', '192.168.1.200', 24)).toBe(true)
  expect(sameNetwork('192.168.1.20', '192.168.0.20', 24)).toBe(false)
  expect(sameNetwork('192.168.1.20', '192.168.0.20', 16)).toBe(true)
  expect(sameNetwork('192.168.1.20', '192.168.1.200', 26)).toBe(false)
  expect([24, 26, 28].map(hosts)).toEqual([254, 62, 14])
  expect([16, 24, 26].map(maskOf)).toEqual(['255.255.0.0', '255.255.255.0', '255.255.255.192'])
})

test('topic filters follow the MQTT rules', () => {
  expect(topicMatches('home/+/temperature', 'home/kitchen/temperature')).toBe(true)
  expect(topicMatches('home/+/temperature', 'home/kitchen/oven/temperature')).toBe(false)
  expect(topicMatches('home/#', 'home/kitchen/oven/temperature')).toBe(true)
  expect(topicMatches('home/#', 'home')).toBe(true)
  expect(topicMatches('home/#/temperature', 'home/kitchen/temperature')).toBe(false)
  expect(topicMatches('home/kitchen', 'home/kitchen/temperature')).toBe(false)
  expect(topicMatches('+', 'home/kitchen')).toBe(false)
})

test('TCP delivers everything late, UDP delivers most of it on time', () => {
  const tcp = sendPackets('tcp', .25), udp = sendPackets('udp', .25)
  expect(tcp.missing).toBe(0)
  expect(udp.missing).toBeGreaterThan(1)
  expect(tcp.sent).toBeGreaterThan(20)
  expect(tcp.ms).toBeGreaterThan(udp.ms)
  expect(sendPackets('udp', 0)).toMatchObject({ missing: 0, sent: 20 })
})

test('LoRa airtime matches the published figures and trades against range', () => {
  // 24 bytes at SF7 and SF12, from the Semtech calculator: about 62 ms and 1.5 s.
  expect(loraAirtime(7, 24)).toBeCloseTo(61.7, 0)
  expect(loraAirtime(12, 24)).toBeGreaterThan(1400)
  expect(loraAirtime(12, 24)).toBeLessThan(1700)
  expect(loraRange(12)).toBeGreaterThan(2.5 * loraRange(7))
  expect(loraRange(9, 12)).toBeGreaterThan(loraRange(9, 2))
  expect(years(2400, loraCurrent(12, 1))).toBeLessThan(1)
  expect(years(2400, loraCurrent(9, 30))).toBeGreaterThan(5)
  expect(years(220, bleCurrent(100))).toBeLessThan(.3)
  expect(years(220, bleCurrent(1000))).toBeGreaterThan(1)
})
