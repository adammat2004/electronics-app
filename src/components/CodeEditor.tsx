import { useId, type ReactNode } from 'react'

interface Props {
  value: string
  onChange: (v: string) => void
  activeLine?: number | null
  error?: { line: number; message: string } | null
  warning?: string | null
  fileName?: string
  actions?: ReactNode
}

const LINE = 22

export default function CodeEditor({ value, onChange, activeLine, error, warning, fileName = 'sketch.ino', actions }: Props) {
  const id = useId()
  const lines = value.split('\n')
  const hl = error?.line ?? activeLine ?? null
  return (
    <div className="code">
      <div className="code-head">
        <label htmlFor={id}>{fileName}</label>
        {actions}
      </div>
      <div className="code-body">
        <div className="code-gutter" aria-hidden="true">
          {lines.map((_, i) => (
            <div key={i} className={hl === i + 1 ? 'on' : undefined}>{i + 1}</div>
          ))}
        </div>
        <div className="code-area">
          {hl !== null && (
            <div className="code-hl" style={{ top: (hl - 1) * LINE, borderLeftColor: error ? '#ff6b5e' : undefined, background: error ? 'rgb(255 107 94 / 0.18)' : undefined }} />
          )}
          <textarea
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            rows={lines.length}
            style={{ height: Math.max(lines.length, 6) * LINE }}
          />
        </div>
      </div>
      {error && <p className="code-error" role="alert">Line {error.line}: {error.message}</p>}
      {!error && warning && <p className="code-warn">{warning}</p>}
    </div>
  )
}
