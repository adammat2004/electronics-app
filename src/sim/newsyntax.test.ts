import { expect, it } from 'vitest'
import { PROJECTS } from '../content/projects'
import { record } from './marker'

/** Things learners often write when an answer is all their own work. */
const say = async (id: string, code: string, ms = 1500) => {
  const r = await record(PROJECTS.find(p => p.id === id)!, code, { ms, press: [[200, 500]] })
  if (r.error) throw new Error(`line ${r.error.line}: ${r.error.message}`)
  return r.serial.trim().split(/\r?\n/)
}
const cpp = (body: string, before = '') => say('button-led', `${before}\nvoid setup() { Serial.begin(9600);\n${body}\n}\nvoid loop() { delay(100); }`)

it('Arduino: values, casts and shorthand', async () => {
  expect(await cpp('int x = 7, y = 2; Serial.println((float)x / y); Serial.println(int(3.9)); Serial.println(x > y ? "more" : "less");')).toEqual(['3.50', '3', 'more'])
  expect(await cpp('int a[] = {4, 5, 6}; Serial.println(sizeof(a) / sizeof(a[0])); Serial.println(F("hi")); Serial.println(5, BIN);')).toEqual(['3', 'hi', '101'])
})
it('Arduino: ++ and -- inside a longer line', async () => {
  expect(await cpp('int i = 0; int a[3] = {4, 5, 6}; int b = a[i++]; int c = a[++i]; Serial.println(b); Serial.println(c); Serial.println(i--); Serial.println(i); a[0]++; Serial.println(a[0]--);'))
    .toEqual(['4', '6', '2', '1', '5'])
  await expect(cpp('int i = 0; int b = 3++;')).rejects.toThrow('only works on a number variable')
})
it('Arduino: static, enum, constexpr and functions used before they are written', async () => {
  expect(await cpp('go(); go(); Serial.println(GREEN); Serial.println(SIZE);', 'enum { RED, GREEN };\nconstexpr int SIZE = 9;\nvoid go();\nvoid go() { static int n = 0; n++; Serial.println(n); }')).toEqual(['1', '2', '1', '9'])
})
it('Python: lambda, wait_for_press with a timeout and perf_counter', async () => {
  expect(await say('pi-blink', `
from gpiozero import Button
from time import perf_counter
from statistics import mean
button = Button(2)
double = lambda n: n * 2
print(double(4), mean([1, 2, 3]))
start = perf_counter()
print(button.wait_for_press(timeout=0.1))
print(button.wait_for_press(timeout=1))
print(round(perf_counter() - start, 1))
`)).toEqual(['8 2', 'False', 'True', '0.2'])
})
