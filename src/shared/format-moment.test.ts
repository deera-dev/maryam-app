import { expect, it } from 'vitest'
import { formatMoment } from './format-moment'

const now = Date.parse('2026-12-25T10:00:00Z')

it('names the day for this week, in Jakarta time', () => {
  expect(formatMoment('2026-12-22T07:20:00Z', now)).toBe('Selasa 14.20')
  expect(formatMoment('2026-12-24T18:05:00Z', now)).toBe('Jumat 01.05')
})

it('writes the date for anything older', () => {
  expect(formatMoment('2026-12-01T07:20:00Z', now)).toBe('1 Des 2026 14.20')
})
