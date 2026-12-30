import { expect, test } from 'vitest'
import { newPi, query, run, type Pi } from './shell'

function type(pi: Pi, ...lines: string[]) {
  let out = ''
  for (const line of lines) ({ pi, out } = run(pi, line))
  return { pi, out }
}

test('move around, read files and join commands together', () => {
  expect(type(newPi(), 'pwd').out).toBe('/home/pi')
  expect(type(newPi(), 'ls').out).toBe('greenhouse/  logs/  notes.txt')
  expect(type(newPi(), 'cd logs', 'cd ..', 'cd ./logs', 'pwd').out).toBe('/home/pi/logs')
  expect(type(newPi(), 'cat logs/monday.log | grep ERROR').out).toBe('12:00 ERROR sensor not found')
  expect(type(newPi(), 'cd logs', 'cat monday.log tuesday.log | grep ERROR | wc -l').out).toBe('3')
  expect(type(newPi(), 'grep ERROR logs/*.log | wc -l').out).toBe('3')
  expect(type(newPi(), 'tail -n 1 logs/monday.log').out).toBe('14:00 OK 34.8')
  expect(type(newPi(), 'cd nowhere').out).toContain('No such file')
  expect(type(newPi(), 'lss').out).toContain('command not found')
})

test('change files, but not other people’s', () => {
  const { pi, out } = type(newPi(), 'mkdir backup', 'cp logs/monday.log backup', 'mv notes.txt backup/old.txt', 'echo "a > b" > new.txt', 'echo more >> new.txt', 'cat new.txt')
  expect(out).toBe('a > b\nmore')
  expect(Object.keys(pi.files)).toEqual(expect.arrayContaining(['/home/pi/backup/monday.log', '/home/pi/backup/old.txt']))
  expect(pi.files['/home/pi/notes.txt']).toBeUndefined()
  expect(type(newPi(), 'cp notes.txt /etc').out).toContain('Permission denied')
  expect(type(newPi(), 'rm logs').out).toContain('Is a directory')
  expect(type(newPi(), 'rm -r logs', 'ls').out).not.toContain('logs')
})

test('a service has to be installed, and enabled to survive a reboot', () => {
  const ready = type(newPi(), 'cd greenhouse', 'mkdir data', 'python3 logger.py')
  expect(ready.out).toContain('saved')
  expect(type(newPi(), 'cd greenhouse', 'python3 logger.py').out).toContain('unable to open database')
  expect(type(ready.pi, 'sudo systemctl start greenhouse').out).toContain('not found')
  expect(type(ready.pi, 'sudo cp greenhouse.service /etc/systemd/system', 'systemctl start greenhouse').out).toContain('sudo')
  const started = type(ready.pi, 'sudo cp greenhouse.service /etc/systemd/system/', 'sudo systemctl start greenhouse')
  expect(started.pi.service).toMatchObject({ active: true, enabled: false })
  expect(type(started.pi, 'sudo reboot').pi.service.active).toBe(false)
  expect(type(started.pi, 'sudo systemctl enable greenhouse', 'sudo reboot', 'systemctl status greenhouse').out).toContain('active (running)')
  expect(type(started.pi, 'cd ~/greenhouse', 'sqlite3 data/readings.db "SELECT COUNT(*) FROM readings WHERE temp > 30"').out).toBe('3')
})

test('query the readings', () => {
  expect(query('SELECT MAX(temp) FROM readings')).toBe('34.8')
  expect(query('select time, temp from readings order by temp desc limit 2;')).toBe('14:00|34.8\n16:00|32.1')
  expect(query("SELECT * FROM readings WHERE time = '06:00'")).toBe('06:00|14.2|81')
  expect(query('SELECT AVG(humidity) FROM readings WHERE temp > 30')).toBe('45')
  expect(() => query('DROP TABLE readings')).toThrow()
})
