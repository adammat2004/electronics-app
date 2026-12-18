import { FileCode2 } from 'lucide-react'
import { useId, useMemo, useRef, type KeyboardEvent, type ReactNode } from 'react'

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

// Tokenize each visible line into React text nodes. Never insert user HTML.
function highlight(line: string, python: boolean) {
  const pattern = python ? /(#.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g
    : /(\/\/.*|#include.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g
  const tokens = line.split(pattern)
  return tokens.map((token, i) => {
    if (i % 2 === 0) return token
    const style = token.startsWith('//') || (python && token.startsWith('#')) ? 'comment'
      : /^["']/.test(token) ? 'string'
      : /^(?:\d|HIGH$|LOW$|OUTPUT$|INPUT(?:_PULLUP)?$|A[0-5]$|true$|false$|False$|True$|None$)/.test(token) ? 'number'
      : /^(?:const|int|void|unsigned|long|float|bool|volatile|return|if|else|elif|for|while|def|from|import|as|in|not|or|and|break|continue)$|^#include/.test(token) ? 'keyword'
      : tokens[i+1]?.trimStart().startsWith('(') ? 'function' : null
    return style ? <span key={i} className={'tok-' + style}>{token}</span> : token
  })
}

export default function CodeEditor({ value, onChange, activeLine, error, warning, fileName = 'sketch.ino', actions }: Props) {
  const id = useId()
  const escaped = useRef(false)
  const indent = fileName.endsWith('.py') ? '    ' : '  '

  // Tab indents and Enter keeps the indent (Python needs it). Press Esc, then Tab, to leave the editor.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget
    if (e.key === 'Escape') {
      escaped.current = true
      return
    }
    const wasEscaped = escaped.current
    escaped.current = false
    const { selectionStart: a, selectionEnd: b } = ta
    const put = (text: string, caret: number) => {
      e.preventDefault()
      onChange(value.slice(0, a) + text + value.slice(b))
      requestAnimationFrame(() => ta.setSelectionRange(caret, caret))
    }
    if (e.key === 'Tab' && !e.shiftKey && !wasEscaped && !e.ctrlKey && !e.metaKey && !e.altKey) {
      put(indent, a + indent.length)
    } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      const lineStart = value.lastIndexOf('\n', a - 1) + 1
      const current = value.slice(lineStart, a)
      let lead = /^[ \t]*/.exec(current)?.[0] ?? ''
      if (/[:{]\s*$/.test(current)) lead += indent
      put(`\n${lead}`, a + 1 + lead.length)
    }
  }
  const lines = useMemo(() => value.split('\n'), [value])
  const colored = useMemo(() => lines.map((line, i) => (
    <span key={i}>{highlight(line, fileName.endsWith('.py'))}{'\n'}</span>
  )), [lines, fileName])
  const hl = error?.line ?? activeLine ?? null
  return (
    <div className="code">
      <div className="code-head">
        <label htmlFor={id}><FileCode2 size={17} />{fileName}</label>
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
            <div className="code-hl" style={{ top: (hl - 1) * LINE, boxShadow: error ? 'inset 3px 0 0 #dc2626' : undefined, background: error ? 'rgb(220 38 38 / 0.1)' : undefined }} />
          )}
          <pre className="code-colors" aria-hidden="true">{colored}</pre>
          <textarea
            wrap="off"
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            aria-describedby={`${id}-keys`}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            rows={lines.length}
            style={{ minHeight: Math.max(lines.length, 6) * LINE }}
          />
        </div>
      </div>
      <span id={`${id}-keys`} className="sr-only">Tab indents. Press Escape then Tab to move out of the editor.</span>
      {error && <p className="code-error" role="alert">Line {error.line}: {error.message}</p>}
      {!error && warning && <p className="code-warn">{warning}</p>}
    </div>
  )
}
