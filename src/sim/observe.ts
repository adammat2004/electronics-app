import type { PinState } from './sketch'

/** What the learner actually saw during one execution of their program. */
export type Observation =
  | 'high' | 'lowAfterHigh' | 'green' | 'amber' | 'red' | 'redAmber'
  | 'pressedOn' | 'pressedOff' | 'releasedOn' | 'releasedOff'
  | 'pwmChanged' | 'angleChanged' | 'fanRunning' | 'lightOn'
  | 'refresh' | 'hotPage' | 'coldPage'
  | 'counted' | 'beep' | 'pitchChanged' | 'shiftCount' | 'chaser' | 'buzz'

export type Evidence = Partial<Record<Observation, boolean>>

/** Capture transitions, including ones between React renders. */
export function pinObserver(id: string, record: (key: Observation) => void) {
  let high = false
  let pwm: number | undefined
  let angle: number | undefined
  let tone: number | undefined
  let shifted: number | undefined
  let shifts = 0
  return (pins: Record<number, PinState>, pressed: boolean, temp: number) => {
    const pin = pins[id === 'pi-blink' ? 17 : 13]
    if (pin?.mode === 'OUTPUT') {
      if (pin.high) {
        high = true
        record('high')
      } else if (high) record('lowAfterHigh')
      if (pressed) record(pin.high ? 'pressedOn' : 'pressedOff')
      else record(pin.high ? 'releasedOn' : 'releasedOff')
    }
    const output = pins[9]
    if (output?.pwm !== undefined) {
      if (pwm !== undefined && output.pwm !== pwm) record('pwmChanged')
      if (temp > 24 && output.pwm > 0) record('fanRunning')
      pwm = output.pwm
    }
    if (output?.high && output.mode === 'OUTPUT') record('lightOn')
    if (output?.servo !== undefined) {
      if (angle !== undefined && angle !== output.servo) record('angleChanged')
      angle = output.servo
    }
    if (id === 'buzzer-counter') {
      // Segments a–g on pins 3–9: anything but the 0 pattern means it counted.
      const segs = [3, 4, 5, 6, 7, 8, 9].map((n) => !!pins[n]?.high)
      if (segs.some(Boolean) && segs.join() !== [true, true, true, true, true, true, false].join()) record('counted')
      const hz = pins[12]?.tone
      if (hz) {
        record('beep')
        if (tone !== undefined && hz !== tone) record('pitchChanged')
        tone = hz
      }
    }
    if (id === 'shift-register') {
      const v = pins[11]?.shift
      if (v !== undefined && v !== shifted) {
        if (++shifts >= 3) record('shiftCount')
        if (shifted === 4 && v === 8) record('chaser')
        shifted = v
      }
    }
    if (id === 'pi-alarm' && pins[27]?.high) record('buzz')
    if (id === 'traffic-light' || id === 'crossing') {
      if (pins[10]?.high) record('green')
      if (pins[11]?.high) record('amber')
      if (pins[12]?.high) record('red')
      if (pins[11]?.high && pins[12]?.high) record('redAmber')
    }
  }
}

interface Measurements {
  evidence: Evidence
  inputChanged: boolean
  serial: string
  lcdText: string
}

export function remainingTask(id: string, code: boolean, { evidence: seen, inputChanged, serial, lcdText }: Measurements): string | null {
  switch (id) {
    case 'blink-led':
      return seen.lowAfterHigh ? null : 'Wait for pin 13 to switch on and back off again.'
    case 'button-led':
      return (code ? seen.pressedOff && seen.releasedOn : seen.pressedOn && seen.releasedOff)
        ? null : 'Hold the button while the program runs, then release it. Watch how the LED responds.'
    case 'pi-blink':
      return seen.pressedOn && seen.releasedOff ? null : 'Hold the button until the LED lights, then let go and watch it switch off.'
    case 'fader':
      return seen.pwmChanged ? null : 'Watch the PWM value on pin 9 change as the LED fades.'
    case 'traffic-light':
      if (code && !seen.redAmber) return 'Watch for red and amber to light together before green.'
      return seen.green && seen.amber && seen.red ? null : 'Watch until all three lights have had a turn.'
    case 'buzzer-counter':
      if (code) return seen.pitchChanged ? null : 'Press the button at least twice and listen for the beep getting higher.'
      return seen.counted && seen.beep ? null : 'Press the button and watch the display count up.'
    case 'crossing':
      if (code) return seen.redAmber ? null : 'Press WAIT and watch for red and amber together before green.'
      return seen.amber && seen.red ? null : 'Press the WAIT button and watch the lights change to amber, then red.'
    case 'shift-register':
      if (code) return seen.chaser ? null : 'Watch a single light move along the row: 1, 2, 4, 8…'
      return seen.shiftCount ? null : 'Watch the LEDs count up in binary.'
    case 'pi-reaction':
      if (code) return /Average: \d+/.test(serial) ? null : 'Play all three rounds and check that your average is printed.'
      return /Best: \d+ ms/.test(serial) ? null : 'Play all three rounds: wait for the LED, then press the button.'
    case 'pi-alarm':
      if (code) return /warning/i.test(serial) && seen.buzz ? null : 'Open the door (hold the button), see the warning, and keep it open until the alarm sounds.'
      return serial.includes('re-armed') ? null : 'Wait for “Armed”, hold the button to open the door, then let go and wait for it to re-arm.'
    case 'dimmer':
      return inputChanged && seen.pwmChanged ? null : 'Move the potentiometer far enough to change the LED brightness.'
    case 'night-light':
      if (code) return inputChanged && seen.pwmChanged ? null : 'Move the light slider and watch the PWM value change.'
      return inputChanged && seen.lightOn ? null : 'Drag the light level down until the LED lights up.'
    case 'thermometer':
      if (code) return serial.includes('F') || /\d+(?:\.\d+)? C\s*-?\d/.test(serial) ? null : 'Check that you print the Fahrenheit value in the serial monitor.'
      return inputChanged && serial.includes('C') ? null : 'Change the room temperature and check the reading in the serial monitor.'
    case 'servo-dial':
      return (code || inputChanged) && seen.angleChanged ? null : code ? 'Watch for the servo angle to change.' : 'Turn the knob to move the servo arm.'
    case 'fan':
      return inputChanged && seen.fanRunning ? null : 'Raise the temperature above 24 °C until the motor starts.'
    case 'weather':
      if (code) return lcdText.includes('Rain?') ? null : 'Move the pressure below 1000 hPa and wait for “Rain?” on the LCD.'
      return inputChanged && lcdText.includes('hPa') ? null : 'Move a weather slider and check the LCD readings.'
    case 'reaction-timer':
      if (code && !/Reaction time: \d+ ms\s*\D*\d+/.test(serial)) return 'Wait for the LED, press the button, then check for your best score.'
      return /Reaction time: \d+ ms/.test(serial) ? null : 'Wait until the LED lights up, then press the button to record your time.'
    case 'pi-dashboard':
      if (code) return seen.hotPage && seen.coldPage ? null : 'Visit /hot and refresh it at both 20 °C and 30 °C to test both answers.'
      return seen.refresh ? null : 'Press Refresh in the simulated browser to request the page again.'
    default:
      return 'Check the output of the running program.'
  }
}
