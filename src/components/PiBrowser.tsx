import { useCallback, useEffect, useRef, useState } from 'react'
import type { WebResponse } from '../sim/python'

const FRAME_STYLE = '<style>body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:16px;color:#0F172A}</style>'

/** A pretend web browser on your laptop, opening the page the Pi's Flask app serves. */
export default function PiBrowser({ serving, request }: { serving: boolean; request: (path: string, manual: boolean) => Promise<WebResponse> | null }) {
  const [path, setPath] = useState('/')
  const [page, setPage] = useState<WebResponse | null>(null)
  const [auto, setAuto] = useState(false)
  const [loading, setLoading] = useState(false)
  const pathRef = useRef(path)

  const load = useCallback((manual = false) => {
    const r = request(pathRef.current, manual)
    if (!r) {
      setPage(null)
      return
    }
    setLoading(true)
    void r.then((res) => {
      setPage(res)
      setLoading(false)
    })
  }, [request])

  // Open the page as soon as the server starts.
  useEffect(() => {
    if (!serving) return
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [serving, load])

  useEffect(() => {
    if (!auto || !serving) return
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [auto, serving, load])

  return (
    <div className="browser">
      <div className="browser-bar">
        <span className="browser-dots" aria-hidden="true"><i /><i /><i /></span>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            load(true)
          }}
          style={{ display: 'flex', flex: 1, gap: 8, minWidth: 0 }}
        >
          <label className="browser-url">
            <span className="sr-only">Address</span>
            <span aria-hidden="true" className="muted">raspberrypi.local:5000</span>
            <input
              value={path}
              onChange={(e) => {
                const v = e.target.value.startsWith('/') ? e.target.value : `/${e.target.value}`
                pathRef.current = v
                setPath(v)
              }}
              aria-label="Page path"
            />
          </label>
          <button type="submit" className="btn btn-ghost" style={{ minHeight: 34, padding: '4px 12px', fontSize: 14 }} disabled={!serving}>{loading ? 'Loading…' : 'Refresh'}</button>
        </form>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13.5, whiteSpace: 'nowrap' }}>
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Every 5 s
        </label>
      </div>
      {serving && page ? (
        <iframe title="The Pi's web page" sandbox="" srcDoc={`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">${FRAME_STYLE}${page.body}`} className="browser-frame" />
      ) : (
        <div className="browser-empty">
          <strong>{serving ? 'Loading…' : 'This site can’t be reached'}</strong>
          <span className="muted">{serving ? '' : 'raspberrypi.local refused to connect. Press Run to start the web server on the Pi.'}</span>
        </div>
      )}
    </div>
  )
}
