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
        <span>{title ?? 'Serial'} {!title && <span style={{ color: 'var(--muted)' }}>· 9600 baud</span>}</span>
        <button type="button" className="btn btn-ghost btn-tiny" onClick={onClear} disabled={!text}>Clear</button>
      </div>
      <pre ref={box} aria-live="off" tabIndex={0}>{text || (running ? (title ? 'Waiting for print()…' : 'Waiting for Serial.print…') : `Press Run to see what the ${title ? 'script' : 'sketch'} prints here.`)}</pre>
    </section>
  )
}
