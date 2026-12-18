import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Pause, Play } from 'lucide-react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { cameraFrame, DEFAULT_RULE, evaluateRule, GOAL_RULE, HEIGHT, testRule, track, trackingScript, WIDTH, type Detection } from '../sim/vision'

const INITIAL = { low: 0, high: 179, minArea: 1, rule: DEFAULT_RULE, hidden: false, far: false }

function Frame({ pixels, objects, mask }: { pixels: Uint8ClampedArray | Uint8Array; objects: Detection[]; mask?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const frame = ctx.createImageData(WIDTH, HEIGHT)
    if (!mask) frame.data.set(pixels)
    else {
      for (let i = 0; i < pixels.length; i++) {
        const c = pixels[i] ? 255 : 16
        frame.data.set([c, c, c, 255], i * 4)
      }
    }
    ctx.putImageData(frame, 0, 0)
    if (!mask) {
      ctx.fillStyle = '#bca5ff1f'
      ctx.fillRect(136, 0, 48, HEIGHT)
      ctx.strokeStyle = '#c9b9ffba'
      ctx.setLineDash([4,4])
      ctx.strokeRect(136, -1, 48, HEIGHT + 2)
      ctx.setLineDash([])
    }
    objects.forEach(({ left, top, right, bottom, x, y }, i) => {
      ctx.strokeStyle = i === 0 ? '#3dffb6' : '#fcb46a'
      ctx.lineWidth = i === 0 ? 1.8 : 1
      ctx.strokeRect(left - 3, top - 3, right-left + 6, bottom-top + 6)
      if (i === 0) {
        ctx.beginPath()
        ctx.moveTo(x - 5, y)
        ctx.lineTo(x + 5, y)
        ctx.moveTo(x, y - 5)
        ctx.lineTo(x, y + 5)
        ctx.stroke()
      }
    })
  }, [pixels, objects, mask])
  return <figure>
    <figcaption>{mask ? 'Colour mask' : 'Simulated camera'}</figcaption>
    <canvas ref={ref} width={WIDTH} height={HEIGHT} aria-label={mask ? 'White pixels pass the hue test' : 'Coloured balls on a dark surface. The green box is the largest detection.'} />
  </figure>
}

export default function Vision() {
  const [values, change, reset] = useExperiment('vision-tracker', INITIAL)
  const { low, high, minArea, rule, hidden, far } = values
  const [position, setPosition] = useState(20)
  const [playing, setPlaying] = useState(false)
  const pixels = useMemo(() => cameraFrame(position, hidden, far), [position, hidden, far])
  const { mask, objects, target } = useMemo(() => track(pixels, { low, high, minArea }), [pixels, low, high, minArea])
  const output = evaluateRule(rule, target?.x ?? 0)
  const lit = !!target && output.lit
  const codeError = useMemo(() => testRule(rule), [rule])
  const script = trackingScript(values, rule)
  const visible = hidden ? 'Show the ball for this test.' : null
  const blue = useMemo(() => {
    // Grade the mask before area filtering so alternative working hue ranges count.
    const { objects } = track(cameraFrame(50, false), { low, high, minArea: 1 })
    if (!objects.some(o => Math.abs(o.x - 160) < 2 && o.area > 1100)) return 'Include the blue ball’s hue around 110.'
    return objects.filter(o => o.area > 100).length > 1
      ? 'Narrow the range around blue. Exclude orange, green and magenta.' : null
  }, [low, high])
  const one = blue ?? (objects.length > 1 ? 'There are still small detections. Increase minimum area.' : !target ? 'The ball is missing. Check its hue and lower the minimum area.' : null)
  const robust = useMemo(() => {
    const test = { low, high, minArea }
    const distant = track(cameraFrame(50, false, true), test)
    const empty = track(cameraFrame(50, true), test)
    return distant.objects.length === 1 && Math.abs(distant.target!.x - 160) < 2 && empty.objects.length === 0
  }, [low, high, minArea])

  useEffect(() => {
    if (!playing) return
    let direction = 1
    const interval = setInterval(() => {
      setPosition(x => {
        if (x >= 100) direction = -1
        else if (x <= 0) direction = 1
        return x + direction
      })
    }, 40)
    return () => clearInterval(interval)
  }, [playing])

  const steps: Experiment[] = [
    {
      title: 'Find the blue ball',
      body: 'A camera gives you a grid of pixels. HSV separates colour (hue) from saturation and brightness. OpenCV encodes hue from 0 to 179. The mask turns matching pixels white and everything else black.',
      task: 'Set the hue limits around blue, near 110. Exclude the orange, green and magenta balls. A few small blue dots are fine.',
      hint: 'Try a low hue of 100 and a high hue of 125. The coloured strip shows the full range.',
      error: visible ?? blue ?? (!target ? 'Lower the minimum area until the blue ball is detected.' : null),
      success: 'Your colour test isolates the blue pixels. The white dots are also blue, so we need one more test.',
    },
    {
      title: 'Remove false detections',
      body: 'A connected component is a group of touching white pixels. Its area is the number of pixels in that group. The raw mask stays the same when you filter the results by size.',
      task: 'Increase the minimum area until only the ball has a box. Keep the ball visible.',
      hint: 'The biggest noise spot covers about 81 pixels. Try 150 pixels as your minimum.',
      error: visible ?? one,
      success: 'The green rectangle marks the largest qualifying region. Small flecks can no longer trigger the detector on their own.',
    },
    {
      title: 'Read the centroid',
      body: 'Average the x coordinates of all pixels in the region to find its horizontal centre. Do the same for y. This point, the centroid, is the little cross in the box. Pixel (0, 0) is at the top left.',
      task: 'Play the scene or drag the ball to the right. Pause with its centroid at x = 240 or higher.',
      hint: 'The frame is 320 pixels wide. Move the position slider close to its right edge.',
      error: visible ?? one ?? (playing ? 'Pause the scene to take a measurement.' : (target?.x ?? 0) < 240 ? 'Move farther right until x reaches 240.' : null),
      success: 'Position is now a number your program can act on. The starter condition lights GPIO17 anywhere in the right half.',
    },
    {
      title: 'Program the indicator',
      body: 'The shaded zone is 24 pixels either side of centre. abs() returns the distance from zero, so abs(x − width / 2) is the distance from the middle, left or right.',
      task: 'Edit the Python condition so GPIO17 lights only within 24 pixels of centre, including both edges. Move the ball into the zone to test the LED.',
      hint: `Use ${GOAL_RULE}. With width = 320 this accepts x from 136 through 184.`,
      error: visible ?? one ?? codeError ?? (!lit ? 'Your rule passes. Move the ball into the centre to light the LED.' : null),
      success: 'The condition worked at the centre, at the edges and outside the band. The indicator can now guide alignment.',
    },
    {
      title: 'Test a lost target',
      body: 'An object looks smaller and can change colour in different light. Test a distant ball, then remove it entirely. When the target disappears, the LED should turn off instead of following a speck.',
      task: 'Enable Distant ball and tune the detector if needed. Then enable Hide ball. Check that the empty frame gives zero detections. We also test your settings on the distant frame.',
      hint: 'Try hue 100 to 125 with a minimum area of 150. Keep both checkboxes on for the final test.',
      error: blue ?? codeError ?? (!far ? 'Enable Distant ball.' : !robust ? 'The distant ball has about 317 pixels at hue 106. Include it while rejecting all the specks.' : !hidden ? 'Now hide the ball to check the no-target case.' : null),
      success: 'The tracker recognises the distant ball and switches off when it leaves. Download your script and try it with a real Pi camera.',
    },
  ]

  return (
    <Lab id="vision-tracker" steps={steps} reset={() => { reset(); setPlaying(false); setPosition(20) }} hardware={<>
      <p>Use a Raspberry Pi with a 40-pin header, compatible camera and ribbon, breadboard, red LED and 330 Ω resistor.</p>
      <ol>
        <li>Shut down and unplug the Pi. Follow the <a href="https://www.raspberrypi.com/documentation/accessories/camera-software.html" target="_blank" rel="noreferrer">camera guide</a> for your connector. Wire GPIO17 (pin 11) through 330 Ω to the LED’s long leg, and its short leg to ground (pin 6).</li>
        <li>Boot Raspberry Pi OS. Check the image with <code>rpicam-hello</code>. Install the libraries with <code>sudo apt install python3-picamera2 python3-opencv python3-gpiozero</code>.</li>
        <li>Download the script below to your Pi. From that folder run <code>python3 tracker.py</code>. Move a blue object in front of the camera and adjust the hue limits for your lighting. Press Ctrl+C to stop.</li>
      </ol>
    </>}>
      <div className="vision-frames">
        <Frame pixels={pixels} objects={objects} />
        <Frame pixels={mask} objects={objects} mask />
      </div>
      <div className="vision-motion">
        <button className="btn btn-ghost" onClick={() => setPlaying(!playing)}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Play'}</button>
        <input aria-label="Ball position" type="range" min="0" max="100" value={position} onChange={e => { setPosition(Number(e.target.value)); setPlaying(false) }} />
        <label><input type="checkbox" checked={far} onChange={e => change({ far: e.target.checked })} />Distant ball</label>
        <label><input type="checkbox" checked={hidden} onChange={e => change({ hidden: e.target.checked })} />Hide ball</label>
      </div>
      <div className="lab-controls">
        <label>Low hue<input type="number" min={0} max={179} value={low} onChange={e => change({ low: Math.min(179, Math.max(0, Math.round(Number(e.target.value)))) })} /></label>
        <label>High hue<input type="number" min={0} max={179} value={high} onChange={e => change({ high: Math.min(179, Math.max(0, Math.round(Number(e.target.value)))) })} /></label>
        <label>Minimum area (px)<input type="number" min={1} max={10000} value={minArea} onChange={e => change({ minArea: Math.min(10000, Math.max(1, Math.round(Number(e.target.value)))) })} /></label>
      </div>
      <div className="hue-strip" aria-hidden="true">
        <div style={{ left: low / 179 * 100 + '%', right: 100 - high / 179 * 100 + '%' }} />
      </div>
      {low > high && <p role="alert" className="feedback bad">Low hue must be at or below high hue.</p>}
      <dl className="lab-metrics">
        <div><dt>Detections</dt><dd>{objects.length}</dd></div>
        <div><dt>Largest area</dt><dd>{target?.area ?? 0} px</dd></div>
        <div><dt>Centroid (x, y)</dt><dd>{target ? `${Math.round(target.x)}, ${Math.round(target.y)}` : '—'}</dd></div>
      </dl>
      <div className="vision-code">
        <label htmlFor="rule">Python condition</label>
        <span className={lit ? 'led-on' : ''}><i /> GPIO17 {lit ? 'HIGH' : 'LOW'}</span>
        <div><code>led.value = </code><input id="rule" spellCheck={false} autoCapitalize="off" autoCorrect="off" value={rule} maxLength={100} onChange={e => change({ rule: e.target.value })} /></div>
        {output.error && <p role="alert">{output.error}</p>}
      </div>
      <details className="vision-source">
        <summary>Raspberry Pi script · tracker.py</summary>
        <p>On the Pi, OpenCV handles the mask and connected components. The browser uses a pixel model and a small Python interpreter for your condition.</p>
        <pre className="code-snippet">{script}</pre>
        {output.error ? <p>Fix the condition before downloading.</p> : <a className="btn btn-primary" download="tracker.py" href={'data:text/x-python;charset=utf-8,' + encodeURIComponent(script)}><Download size={16} /> Download tracker.py</a>}
      </details>
      <p className="lab-note">The camera scene runs locally. No camera access needed. Learn more about <a href="https://docs.opencv.org/4.x/da/d97/tutorial_threshold_inRange.html" target="_blank" rel="noreferrer">OpenCV colour masks</a> and <a href="https://datasheets.raspberrypi.com/camera/picamera2-manual.pdf" target="_blank" rel="noreferrer">Picamera2</a>.</p>
    </Lab>
  )
}
