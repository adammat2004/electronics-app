import type { Project } from './projects'
import { GaugeCircuit, ParkingCircuit, SecurityCircuit } from '../components/KitCircuits'
import { RoverScene, TurntableScene, WifiLampCircuit } from '../components/KitScenes'
import { GAUGE_BUILD, PARKING_BUILD, SECURITY_BUILD } from './builds'
import {
  GAUGE_SKETCH, GAUGE_STEPS, LAMP_SKETCH, LAMP_STEPS, PARKING_SKETCH, PARKING_STEPS, ROVER_SKETCH, ROVER_STEPS,
  SECURITY_SKETCH, SECURITY_STEPS, TURNTABLE_SKETCH, TURNTABLE_STEPS,
} from './kitsketches'

/** Projects built around common kit modules, and the ESP32. */
export const KIT_PROJECTS: Project[] = [
  {
    id: 'parking-sensor', fileName: 'parking_sensor.ino', sketch: PARKING_SKETCH, steps: PARKING_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', 'HC-SR04 ultrasonic sensor', 'Piezo buzzer (passive)', '4 female-to-male jumper wires', '6 jumper wires'],
    Circuit: ParkingCircuit, build: PARKING_BUILD, sound: 12, sonar: { trig: 7, echo: 6 },
  },
  {
    id: 'security-light', fileName: 'security_light.ino', sketch: SECURITY_SKETCH, steps: SECURITY_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', 'HC-SR501 PIR motion sensor', '5 V relay module', 'Photoresistor and 10 kΩ resistor', '12 V LED strip or lamp with its own certified adapter', 'Jumper wires'],
    Circuit: SecurityCircuit, build: SECURITY_BUILD, motionPin: 2, analog: [{ pin: 14, kind: 'light' }],
    hardwareNote: 'Only switch low voltages, such as a 12 V LED strip. Hobby relay boards and breadboards aren’t safe for mains, even when the relay says 250 V.',
  },
  {
    id: 'turntable', fileName: 'turntable.ino', sketch: TURNTABLE_SKETCH, steps: TURNTABLE_STEPS,
    parts: ['Arduino Uno and USB cable', '28BYJ-48 stepper motor (5 V)', 'ULN2003 driver board', 'Separate 5 V supply', '6 jumper wires', 'A disc of stiff card'],
    Circuit: TurntableScene,
  },
  {
    id: 'rover', fileName: 'rover.ino', sketch: ROVER_SKETCH, steps: ROVER_STEPS,
    parts: ['Arduino Uno', 'Two-wheel robot chassis with 3–6 V geared motors', 'TB6612 motor driver board', 'HC-SR04 ultrasonic sensor', 'Battery pack for the motors', 'Power for the Arduino', 'Jumper wires'],
    Circuit: RoverScene, sonar: { trig: 12, echo: 11 }, rover: true,
    hardwareNote: 'Power the motors from their own battery pack, not the Arduino’s 5V pin, and join all the grounds. Switch the pack off before you change a wire.',
  },
  {
    id: 'oled-gauge', fileName: 'oled_gauge.ino', sketch: GAUGE_SKETCH, steps: GAUGE_STEPS,
    parts: ['Arduino Uno, USB cable and breadboard', '0.96" 128 × 64 I2C OLED (SSD1306)', '10 kΩ potentiometer', '9 jumper wires'],
    Circuit: GaugeCircuit, build: GAUGE_BUILD, oled: true, analog: [{ pin: 14, kind: 'pot' }],
  },
  {
    id: 'wifi-lamp', fileName: 'wifi_lamp.ino', sketch: LAMP_SKETCH, steps: LAMP_STEPS,
    parts: ['ESP32 development board and USB cable', 'Breadboard', 'LED and 220 Ω resistor', 'TMP36 temperature sensor', 'Jumper wires', 'A phone or laptop on the same Wi-Fi'],
    Circuit: WifiLampCircuit, board: 'esp32', web: true, host: '192.168.1.42', analog: [{ pin: 34, kind: 'temp' }],
    hardwareNote: 'This page has no password, so anyone on your Wi-Fi can use it. Keep it on your home network.',
  },
]
