import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { isCardCode, readCardPlace, readTypedPlace } from './card-number'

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

it('takes the last digits as a card of this month', () => {
  const thisMonth = today().slice(2, 7).replace('-', '')
  expect(readTypedPlace(' 42 ')).toBe(`${thisMonth}-0042`)
  expect(readTypedPlace('0042')).toBe(`${thisMonth}-0042`)
  expect(readTypedPlace('KJ-2611-0042')).toBe('2611-0042')
  expect(readTypedPlace('kartu')).toBeNull()
})
