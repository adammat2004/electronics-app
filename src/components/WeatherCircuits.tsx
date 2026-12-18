import Scene from './hardware/Scene'
import { LCD_Y, scene } from './hardware/unoLayout'
import { Bme280, Lcd1602, Wire } from './hardware/Parts'
import { BottomPower } from './AnalogCircuits'
import type { LcdView } from '../sim/sketch'

/** A BME280 and a 16×2 I2C LCD sharing the Arduino's I2C bus (A4 = SDA, A5 = SCL). */
export function WeatherCircuit({ lcd }: { lcd?: LcdView | null }) {
  const lines = lcd?.connected ? lcd.lines : undefined
  const shown = lines?.map((l) => l.trimEnd()).filter(Boolean).join(', ')
  return (
    <Scene desk="lcd" label={`A BME280 sensor and a 16 by 2 LCD screen, both on the I2C bus: SDA to A4 and SCL to A5. ${shown ? `The screen shows: ${shown}.` : 'The screen is blank.'}`} ledL={false}>
      <BottomPower />
      {/* LCD power */}
      <Wire from={scene.hole('i', 10)} to={scene.railNear('bottom-', 10)} color="#2B2D31" sag={-6} title="Black wire: LCD GND to the − rail" />
      <Wire from={scene.hole('i', 11)} to={scene.railNear('bottom+', 12)} color="#E5484D" sag={-6} title="Red wire: LCD VCC to the + rail" />
      {/* BME280 power */}
      <Wire from={scene.hole('j', 20)} to={scene.railNear('bottom+', 20)} color="#E5484D" sag={-6} title="Red wire: BME280 VIN to the + rail" />
      <Wire from={scene.hole('j', 21)} to={scene.railNear('bottom-', 22)} color="#2B2D31" sag={-6} title="Black wire: BME280 GND to the − rail" />
      <Bme280 vin={scene.hole('f', 20)} gnd={scene.hole('f', 21)} scl={scene.hole('f', 22)} sda={scene.hole('f', 23)} />
      {/* The I2C bus */}
      <Wire from={scene.pin('A4')} to={scene.hole('g', 12)} color="#2F6FD0" sag={-34} title="Blue wire: A4 (SDA) to the LCD's SDA column" />
      <Wire from={scene.pin('A5')} to={scene.hole('g', 13)} color="#F0B90B" sag={-44} title="Yellow wire: A5 (SCL) to the LCD's SCL column" />
      <Wire from={scene.hole('h', 12)} to={scene.hole('h', 23)} color="#2F6FD0" sag={-26} title="Blue wire: SDA on to the BME280" />
      <Wire from={scene.hole('i', 13)} to={scene.hole('i', 22)} color="#F0B90B" sag={-14} title="Yellow wire: SCL on to the BME280" />
      <Lcd1602 gnd={scene.hole('j', 10)} vcc={scene.hole('j', 11)} sda={scene.hole('j', 12)} scl={scene.hole('j', 13)} body={{ x: 560, y: LCD_Y }} lines={lines} backlight={!!(lines && lcd?.backlight)} />
    </Scene>
  )
}
