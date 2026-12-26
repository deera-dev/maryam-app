import { expect, it } from 'vitest'
import { isCardCode, readCardPlace, readTypedNumber } from './card-number'

it.each([
  ['KJ-2612-0042', '2612-0042'],
  [' kj 2612 0042 ', '2612-0042'],
  ['26120042', '2612-0042'],
  ['KJ-2612-10042', '2612-10042'],
  ['0042', null],
  ['', null],
])('reads %s as %s', (text, place) => expect(readCardPlace(text)).toBe(place))

it('tells a card from another code', () => {
  expect(isCardCode('KJ-2612-0042')).toBe(true)
  expect(isCardCode('https://example.com/26120042')).toBe(false)
})

it('takes the last digits or a whole number', () => {
  expect(readTypedNumber(' 42 ')).toBe('42')
  expect(readTypedNumber('0042')).toBe('0042')
  expect(readTypedNumber('KJ-2611-0042')).toBe('2611-0042')
  expect(readTypedNumber('kartu')).toBeNull()
})
