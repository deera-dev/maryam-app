import { expect, it } from 'vitest'
import { toCsv } from './csv'

it('keeps separators, quotes and formulas harmless', () => {
  expect(
    toCsv([
      ['Nama', 'Jumlah', null],
      ['Sari; "Contoh"', 12_000, "'000111"],
      ['=1+1', -5, ''],
    ]),
  ).toBe('Nama;Jumlah;\r\n"Sari; ""Contoh""";12000;\'000111\r\n\'=1+1;-5;')
})
