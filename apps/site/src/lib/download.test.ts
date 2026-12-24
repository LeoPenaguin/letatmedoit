import { expect, test } from 'vitest'
import { detectSystem, ordered } from './download.ts'

test.each([
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Safari/605.1.15', 'mac'],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15', 'ios'],
  ['Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140 Mobile', 'android'],
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140', 'windows'],
  ['Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/140.0', 'linux'],
  ['curl/8.7.1', undefined],
])('detects the system of %s', (agent, system) => {
  expect(detectSystem(agent)).toBe(system)
})

test('puts the detected system first, and keeps every other one', () => {
  expect(ordered('android').map(({ id }) => id)).toEqual(['android', 'mac', 'windows', 'linux', 'ios'])
  expect(ordered(undefined).map(({ id }) => id)).toEqual(['mac', 'windows', 'linux', 'ios', 'android'])
})
