import { expect, it } from 'vitest'
import { describeDevice } from './supabase'

it.each([
  [
    'Mozilla/5.0 (Linux; Android 16; Pixel 7) AppleWebKit/537.36 Chrome/145.0 Mobile Safari/537.36',
    'Android, Chrome',
  ],
  [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1 Version/19.0 Mobile Safari/604.1',
    'iPhone, Safari',
  ],
  [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/145.0 Safari/537.36 Edg/145.0',
    'Windows, Edge',
  ],
  ['something else', 'Unknown, Unknown'],
])('describes the device behind a browser: %s', (userAgent, device) => {
  expect(describeDevice(userAgent)).toBe(device)
})
