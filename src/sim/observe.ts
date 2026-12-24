import type { PinState } from './sketch'

/** What the learner actually saw during one execution of their program. */
export type Observation =
  | 'high' | 'lowAfterHigh' | 'green' | 'amber' | 'red'
  | 'pressedOn' | 'pressedOff' | 'releasedOn' | 'releasedOff'
  | 'pwmChanged' | 'angleChanged' | 'fanRunning' | 'lightOn'
  | 'refresh'
  | 'relayOn' | 'relayOff' | 'quarterTurn' | 'avoided' | 'lampOn' | 'lampOff'
  | 'counted' | 'beep' | 'shiftCount' | 'buzz'

export type Evidence = Partial<Record<Observation, boolean>>

/** Capture transitions, including ones between React renders. */
export function pinObserver(id: string, record: (key: Observation) => void) {
  let high = false
  let pwm: number | undefined
  let angle: number | undefined
  let shifted: number | undefined
  let shifts = 0
  let relay = false
  let lamp = false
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
      if (pins[12]?.tone) record('beep')
    }
    if (id === 'shift-register') {
      const v = pins[11]?.shift
      if (v !== undefined && v !== shifted) {
        if (++shifts >= 3) record('shiftCount')
        shifted = v
      }
    }
    if (id === 'parking-sensor' && pins[12]?.tone) record('beep')
    if (id === 'security-light') {
      const on = !!pins[7]?.high
      if (on) record('relayOn')
      else if (relay) record('relayOff')
      relay = on
    }
    if (id === 'turntable' && (pins[8]?.steps ?? 0) >= 512) record('quarterTurn')
    if (id === 'wifi-lamp') {
      const on = !!pins[26]?.high
      if (on) record('lampOn')
      else if (lamp) record('lampOff')
      lamp = on
    }
    if (id === 'pi-alarm' && pins[27]?.high) record('buzz')
    if (id === 'traffic-light' || id === 'crossing') {
      if (pins[10]?.high) record('green')
      if (pins[11]?.high) record('amber')
      if (pins[12]?.high) record('red')
    }
  }
}

interface Measurements {
  evidence: Evidence
  inputChanged: boolean
  serial: string
  lcdText: string
}

export function remainingTask(id: string, { evidence: seen, inputChanged, serial, lcdText }: Measurements): string | null {
  switch (id) {
    case 'blink-led':
      return seen.lowAfterHigh ? null : 'Wait for pin 13 to switch on and back off again.'
    case 'button-led':
      return seen.pressedOn && seen.releasedOff
        ? null : 'Hold the button while the program runs, then release it. Watch how the LED responds.'
    case 'pi-blink':
      return seen.pressedOn && seen.releasedOff ? null : 'Hold the button until the LED lights, then let go and watch it switch off.'
    case 'fader':
      return seen.pwmChanged ? null : 'Watch the PWM value on pin 9 change as the LED fades.'
    case 'traffic-light':
      return seen.green && seen.amber && seen.red ? null : 'Watch until all three lights have had a turn.'
    case 'buzzer-counter':
      return seen.counted && seen.beep ? null : 'Press the button and watch the display count up.'
    case 'crossing':
      return seen.amber && seen.red ? null : 'Press the WAIT button and watch the lights change to amber, then red.'
    case 'shift-register':
      return seen.shiftCount ? null : 'Watch the LEDs count up in binary.'
    case 'parking-sensor':
      return inputChanged && seen.beep ? null : 'Move the car closer and listen for the beeps speeding up.'
    case 'security-light':
      return seen.relayOn && seen.relayOff ? null : 'Walk past the sensor, then wait for the light to switch itself off.'
    case 'turntable':
      return seen.quarterTurn ? null : 'Watch the turntable make at least two stops.'
    case 'rover':
      return seen.avoided ? null : 'Watch the rover drive up to something, then turn away without touching it.'
    case 'oled-gauge':
      return inputChanged && /\d+%/.test(lcdText) ? null : 'Turn the knob and watch the bar move.'
    case 'wifi-lamp':
      return seen.lampOn && seen.lampOff ? null : 'Use the page to turn the lamp on, then off again.'
    case 'pi-reaction':
      return /Best: \d+ ms/.test(serial) ? null : 'Play all three rounds: wait for the LED, then press the button.'
    case 'pi-alarm':
      return serial.includes('re-armed') ? null : 'Wait for “Armed”, hold the button to open the door, then let go and wait for it to re-arm.'
    case 'dimmer':
      return inputChanged && seen.pwmChanged ? null : 'Move the potentiometer far enough to change the LED brightness.'
    case 'night-light':
      return inputChanged && seen.lightOn ? null : 'Drag the light level down until the LED lights up.'
    case 'thermometer':
      return inputChanged && serial.includes('C') ? null : 'Change the room temperature and check the reading in the serial monitor.'
    case 'servo-dial':
      return inputChanged && seen.angleChanged ? null : 'Turn the knob to move the servo arm.'
    case 'fan':
      return inputChanged && seen.fanRunning ? null : 'Raise the temperature above 24 °C until the motor starts.'
    case 'weather':
      return inputChanged && lcdText.includes('hPa') ? null : 'Move a weather slider and check the LCD readings.'
    case 'reaction-timer':
      return /Reaction time: \d+ ms/.test(serial) ? null : 'Wait until the LED lights up, then press the button to record your time.'
    case 'pi-dashboard':
      return seen.refresh ? null : 'Press Refresh in the simulated browser to request the page again.'
    default:
      return 'Check the output of the running program.'
  }
}
