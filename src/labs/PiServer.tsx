import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Terminal from '../components/Terminal'
import { newPi, type Pi } from '../sim/shell'

export default function PiServer() {
  const [pi, change, reset] = useExperiment<Pi>('pi-server', newPi())
  const { files, dirs, service, cwd, boots, ran } = pi
  const unit = '/etc/systemd/system/greenhouse.service'
  const count = /sqlite3 .*count\s*\(.*temp\s*>\s*30/i
  const steps: Experiment[] = [
    {
      title: 'Find the script',
      body: 'You’ve connected to a Raspberry Pi in the greenhouse with SSH. Someone left a logging script on it. Find it and read it before you run it.',
      task: 'Go into the greenhouse folder and show logger.py.',
      hint: 'Type ls to see the folders, then cd greenhouse, then cat logger.py.',
      error: cwd !== '/home/pi/greenhouse' && !ran.some(c => /logger\.py/.test(c)) ? 'You’re not in the greenhouse folder yet.' : !ran.some(c => /^(cat|head|tail|less) .*logger\.py/.test(c)) ? 'Now show the file with cat.' : null,
      success: 'It takes a reading every 300 seconds and puts it in data/readings.db. Look at the folder: is there anywhere called data?',
    },
    {
      title: 'Make it run once',
      body: 'Always run a program by hand before you automate it. You’ll see its error messages straight away.',
      task: 'Run logger.py with python3. If it fails, read the last line of the error and fix the cause.',
      hint: 'The database file goes in a folder called data, which doesn’t exist. Make it with mkdir data, inside greenhouse.',
      error: !('/home/pi/greenhouse/data/readings.db' in files) ? !dirs.includes('/home/pi/greenhouse/data') ? 'The script can’t open data/readings.db, because there’s no data folder in greenhouse.' : 'The folder is there. Run python3 logger.py from the greenhouse folder.' : null,
      success: 'Two readings saved. SQLite made the file itself, but it won’t make a missing folder.',
    },
    {
      title: 'Hand it to systemd',
      body: 'A service file is ready in the same folder. systemd only looks in /etc/systemd/system, which belongs to the system, so you’ll need sudo.',
      task: 'Copy greenhouse.service to /etc/systemd/system, then start the service.',
      hint: 'sudo cp greenhouse.service /etc/systemd/system and then sudo systemctl start greenhouse.',
      error: !(unit in files) ? 'The service file isn’t in /etc/systemd/system yet.' : !service.active ? 'The file is in place. Start the service with sudo systemctl start greenhouse.' : null,
      success: 'It’s running without you. Check it any time with systemctl status greenhouse, and read what it prints with journalctl -u greenhouse.',
    },
    {
      title: 'Pull the plug',
      body: 'Greenhouses have power cuts. A service that has only been started won’t come back by itself.',
      task: 'Make the service start at every boot. Then reboot the Pi and check that it’s active.',
      hint: 'sudo systemctl enable greenhouse, sudo reboot, then systemctl status greenhouse.',
      error: !service.enabled ? 'The service isn’t enabled, so a reboot will leave it stopped.' : boots < 2 ? 'Now prove it: reboot with sudo reboot.' : !service.active ? 'The Pi has rebooted, but the service isn’t running. Reboot once more now that it’s enabled.' : !/systemctl status/.test(ran.slice(ran.findLastIndex(c => /reboot/.test(c))).join()) ? 'Check it with systemctl status greenhouse.' : null,
      success: 'Active, and nobody logged in to start it. That’s the difference between a script and a server.',
    },
    {
      title: 'Ask it a question',
      body: 'A day has gone by, with a summary row every two hours. Tomatoes stop setting fruit in the heat, so you want to know how often it went above 30 °C.',
      task: 'Use sqlite3 to count the rows in readings where temp is above 30.',
      hint: 'From the greenhouse folder: sqlite3 data/readings.db "SELECT COUNT(*) FROM readings WHERE temp > 30"',
      error: !ran.some(c => count.test(c)) ? 'Query the database in greenhouse/data with COUNT(*) and a WHERE condition.' : null,
      success: 'Three of the eight, from noon to four o’clock. Open the vents before midday.',
    },
  ]
  return <Lab id="pi-server" steps={steps} reset={reset} hardware={<>
    <p>Any Raspberry Pi works, including a Zero 2 W. You never need to connect a screen.</p>
    <ol>
      <li>Write Raspberry Pi OS Lite to a card with Raspberry Pi Imager. In its settings, choose a host name, a user, your Wi-Fi and SSH with your public key.</li>
      <li>Connect a DHT22 sensor: power to 3.3 V, ground to GND and data to GPIO4, with a 10 kΩ resistor from data to 3.3 V if your module doesn’t have one.</li>
      <li>Connect with <code>ssh</code>, then write a <code>logger.py</code> that reads the sensor. Create the table first with <code>CREATE TABLE IF NOT EXISTS</code>.</li>
      <li>Install the service exactly as you did here. Change the user name and paths if yours aren’t <code>pi</code>.</li>
      <li>Keep the Pi and its power supply in a sealed box, away from watering. Use a supply rated for damp places.</li>
    </ol>
  </>}>
    <Terminal pi={pi} onChange={next => change(next)} />
    <p className="lab-note">A small imitation of Raspberry Pi OS. Type help for the commands it knows. Reset controls gives you a fresh Pi.</p>
  </Lab>
}
