import type { ReactNode } from 'react'
import type { Block } from '../content/coding/types'

/** `code` and **bold** inside a line of lesson text. */
export function Inline({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i): ReactNode =>
    i % 2 === 0 ? part : part.startsWith('`') ? <code key={i} className="code-inline">{part.slice(1, -1)}</code> : <strong key={i}>{part.slice(2, -2)}</strong>)
}

export default function RichText({ blocks }: { blocks: Block[] }) {
  return blocks.map((b, i) => {
    if (typeof b === 'object') return 'code' in b ? <pre key={i} className="code-block" tabIndex={0}>{b.code}</pre> : <div key={i} className="tip"><Inline text={b.tip} /></div>
    if (b.startsWith('- ')) return <ul key={i}>{b.split('\n').map(line => <li key={line}><Inline text={line.slice(2)} /></li>)}</ul>
    return <p key={i}><Inline text={b} /></p>
  })
}
