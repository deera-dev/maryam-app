import { describe, expect, it } from 'vitest'
import type { EntryColumn } from './entry-column'
import { readPastedRows } from './pasted-table'
import { isMonthFirst, tidyDate } from './typed-dates'

describe('dates from a spreadsheet', () => {
  it.each([
    ['31/12/2026', '2026-12-31'],
    ['5/1/26', '2026-01-05'],
    ['05.01.2026', '2026-01-05'],
    ['2026-1-5', '2026-01-05'],
    ['5 Januari 2026', '2026-01-05'],
    ['5-Agu-26', '2026-08-05'],
    ['17 Aug 2026', '2026-08-17'],
    ['31/2/2026', '31/2/2026'],
    ['12/31/2026', '12/31/2026'],
    ['besok', 'besok'],
    ['', ''],
  ])('reads %s as %s', (typed, kept) => {
    expect(tidyDate(typed)).toBe(kept)
  })

  it('knows a month written before its day', () => {
    expect(isMonthFirst('12/31/2026')).toBe(true)
    expect(isMonthFirst('31/12/2026')).toBe(false)
    expect(isMonthFirst('5/1/2026')).toBe(false)
  })

  it('leaves a whole column alone when one of its dates starts with the month', () => {
    const columns: EntryColumn[] = [
      { id: 'number', label: 'Nomor nota', headings: [], kind: 'text' },
      { id: 'date', label: 'Tanggal nota', headings: [], kind: 'date' },
    ]
    const read = (text: string) =>
      readPastedRows(text, columns, 0).map(({ date }) => date)
    expect(read('A-1\t5/1/2026\nA-2\t31/12/2026')).toEqual(['2026-01-05', '2026-12-31'])
    expect(read('A-1\t5/1/2026\nA-2\t12/31/2026')).toEqual(['5/1/2026', '12/31/2026'])
  })
})
