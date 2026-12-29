import { expect, it } from 'vitest'
import { isEasyPassword } from './easy-password.ts'

it.each([
  '12345678',
  '87654321',
  '11111111',
  '11223344',
  '147258369',
  'abcabcabc',
  'abcd1234',
  'qwerty123',
  '1q2w3e4r',
  'password',
  'P@ssw0rd123',
  'kata sandi',
  'Kata-Sandi-1',
  'maryam123',
  'Maryam 2026!',
  'maryam0812',
  'gudang.kasir',
  'sayangku1',
  'bismillah',
  '17081945',
  '2026-12-29',
])('refuses %s', (password) => {
  expect(isEasyPassword(password)).toBe(true)
})

it.each([
  'gamis-biru-2026',
  'kopi hujan sore',
  'jeruk bali',
  'Tehmanis7pagi',
  'x8Kd92mQ',
  'sayang keluarga bahagia',
  'kata-sandi-uji-panjang',
  'liburan ke kota tua',
])('accepts %s', (password) => {
  expect(isEasyPassword(password)).toBe(false)
})

it('refuses the username, also with a few digits or signs around it', () => {
  expect(isEasyPassword('salmawati')).toBe(false)
  expect(isEasyPassword('salmawati', 'salmawati')).toBe(true)
  expect(isEasyPassword('Salma.Wati-99', 'salma.wati')).toBe(true)
  expect(isEasyPassword('wati salma', 'salma.wati')).toBe(true)
  expect(isEasyPassword('rina1990', 'rina1990')).toBe(true)
  expect(isEasyPassword('qe3b1ffb72341', 'qe3b1ffb7234')).toBe(true)
  expect(isEasyPassword('kopi hujan sore', '...')).toBe(false)
  expect(isEasyPassword('salmawati suka mangga', 'salma.wati')).toBe(false)
})

it('stays quick for the longest password', () => {
  const start = performance.now()
  isEasyPassword('qwertyuiop12'.repeat(6), 'a'.repeat(30))
  isEasyPassword(`${'ab'.repeat(35)}cd`)
  expect(performance.now() - start).toBeLessThan(200)
})
