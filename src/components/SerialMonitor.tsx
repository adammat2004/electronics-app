import { useEffect, useRef } from 'react'

/** Dark panel showing text the sketch sends with Serial.print, like the Arduino IDE's Serial Monitor. */
export default function SerialMonitor({ text, onClear, running, title }: { text: string; onClear: () => void; running: boolean; title?: string }) {
  const box = useRef<HTMLPreElement>(null)
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [text])
  return (
    <section className="serial" aria-label={title ?? 'Serial monitor'}>
      <div className="serial-head">
        <span>{title ?? 'Serial monitor'} {!title && <span style={{ opacity: 0.6, fontWeight: 400 }}>· 9600 baud</span>}</span>
        <button type="button" className="btn btn-ghost-dark" style={{ minHeight: 28, padding: '2px 10px', fontSize: 12.5 }} onClick={onClear} disabled={!text}>Clear</button>
      </div>
      <pre ref={box} aria-live="off" tabIndex={0}>{text || (running ? (title ? 'Waiting for print()…' : 'Waiting for Serial.print…') : `Press Run to see what the ${title ? 'script' : 'sketch'} prints here.`)}</pre>
    </section>
  )
}

/** Keep only the last `max` lines of serial output. */
export function appendSerial(prev: string, chunk: string, max = 200) {
  const next = prev + chunk
  if (next.length < 6000) return next
  const lines = next.split('\n')
  return lines.slice(-max).join('\n')
}
