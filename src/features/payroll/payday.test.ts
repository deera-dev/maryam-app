import { expect, it } from 'vitest'
import { moveWeek, readPayday, thisPayday } from './payday'

it('pays on the Saturday that closes the week', () => {
  expect(thisPayday('2026-12-20')).toBe('2026-12-26')
  expect(thisPayday('2026-12-25')).toBe('2026-12-26')
  expect(thisPayday('2026-12-26')).toBe('2026-12-26')
  expect(thisPayday('2026-12-27')).toBe('2027-01-02')
})

it('moves by whole weeks', () => {
  expect(moveWeek('2026-12-26', 1)).toBe('2027-01-02')
  expect(moveWeek('2026-12-26', -1)).toBe('2026-12-19')
})

it('reads a typed address safely', () => {
  expect(readPayday('2026-12-19')).toBe('2026-12-19')
  expect(readPayday('2026-12-16')).toBe('2026-12-19')
  expect(readPayday('nonsense')).toBe(thisPayday())
  expect(readPayday('2026-19-45')).toBe(thisPayday())
})
