/** Keep only the last `max` lines of serial output. */
export function appendSerial(prev: string, chunk: string, max = 200) {
  const next = prev + chunk
  if (next.length < 6000) return next
  const lines = next.split('\n')
  return lines.slice(-max).join('\n')
}
