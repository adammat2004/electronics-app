/** Addresses, message topics and long-range radio, as the networking lessons use them. */
export const toNumber = (ip: string) => ip.split('.').reduce((n, part) => n * 256 + Number(part), 0)

/** Whether two addresses share a network when its first `prefix` bits name it. */
export function sameNetwork(a: string, b: string, prefix: number) {
  const size = 2 ** (32 - prefix)
  return Math.floor(toNumber(a) / size) === Math.floor(toNumber(b) / size)
}

/** Addresses left for devices once the network and broadcast addresses are taken out. */
export const hosts = (prefix: number) => 2 ** (32 - prefix) - 2

export const maskOf = (prefix: number) => [0, 8, 16, 24].map(from => 256 - 2 ** (8 - Math.max(0, Math.min(8, prefix - from)))).join('.')

/** MQTT's rule: + stands for one level, # for everything from there down. */
export function topicMatches(filter: string, topic: string) {
  const f = filter.split('/'), t = topic.split('/')
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return i === f.length - 1
    if (i >= t.length || f[i] !== '+' && f[i] !== t[i]) return false
  }
  return f.length === t.length
}

/** Send numbered packets over a link that loses some. The same losses happen every time. */
export function sendPackets(protocol: 'tcp' | 'udp', loss: number, count = 20) {
  let seed = 7
  const lost = () => (seed = seed * 48271 % 2147483647) / 2147483647 < loss
  const arrived: boolean[] = []
  let sent = 0, ms = 0
  for (let i = 0; i < count; i++) {
    sent++
    ms += 10
    let ok = !lost()
    while (protocol === 'tcp' && !ok) {
      // Nothing came back in time, so send it again.
      sent++
      ms += 60
      ok = !lost()
    }
    arrived.push(ok)
  }
  return { arrived, sent, ms: ms + (protocol === 'tcp' ? 40 : 0), missing: arrived.filter(a => !a).length }
}

/** Time on air of a LoRa packet in ms: 125 kHz, coding rate 4/5, 8-symbol preamble (Semtech AN1200.13). */
export function loraAirtime(sf: number, bytes: number) {
  const symbol = 2 ** sf / 125
  const slow = sf >= 11 ? 1 : 0
  const payload = 8 + Math.max(0, Math.ceil((8 * bytes - 4 * sf + 28 + 16) / (4 * (sf - 2 * slow))) * 5)
  return (8 + 4.25 + payload) * symbol
}

/** Rough range in km over open farmland. Each step of spreading gains about 2.5 dB; a higher gateway sees further. */
export const loraRange = (sf: number, mast = 2) => 2.1 * 1.24 ** (sf - 7) * (mast / 2) ** .35

/** Average current in µA for a sensor that sends every `minutes`: 45 mA on air, 20 mA for 60 ms of sensing and listening, 8 µA asleep. */
export const loraCurrent = (sf: number, minutes: number, bytes = 24) => (45 * loraAirtime(sf, bytes) + 20 * 60) / (minutes * 60) + 8

/** Years from a battery in mAh, never more than the 10 years a lithium cell keeps on a shelf. */
export const years = (mAh: number, microamps: number) => Math.min(10, mAh * 1000 / microamps / 8760)

/** A Bluetooth beacon: 15 µC per advertisement and 2 µA asleep. */
export const bleCurrent = (ms: number) => 15000 / ms + 2
