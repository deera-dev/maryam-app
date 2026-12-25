import { expect, it } from 'vitest'
import { fitCode, fitSizes } from './draw-label'
import { labelJob, readCopies, toDots } from './label-job'

const pixels = (...levels: [ink: number, alpha: number][]) =>
  Uint8ClampedArray.from(levels.flatMap(([ink, alpha]) => [ink, ink, ink, alpha]))
const wide = (text: string, size: number) => text.length * size * 0.7

it('packs eight dots in a byte, where a set bit stays white', () => {
  const black = [0, 255] as [number, number]
  const white = [255, 255] as [number, number]
  const clear = [0, 0] as [number, number]
  expect([
    ...toDots(pixels(black, black, white, clear, black, black, black, white)),
  ]).toEqual([0b0011_0001])
})

it('writes one label job that is printed several times', () => {
  const job = String.fromCharCode(...labelJob(Uint8Array.from([0, 255]), 12))
  expect(job).toBe(
    'SIZE 40 mm,30 mm\r\nGAP 2 mm,0 mm\r\nDIRECTION 0\r\nCLS\r\nBITMAP 0,0,40,240,0,\u0000\u00ff\r\nPRINT 1,12\r\n',
  )
})

it.each([
  ['1', 1],
  [' 40 ', 40],
  ['999', 999],
  ['0', null],
  ['1000', null],
  ['2,5', null],
  ['', null],
])('reads %j as the number of labels', (typed, copies) => {
  expect(readCopies(typed)).toBe(copies)
})

it('breaks a long code over two lines when that prints it bigger', () => {
  expect(fitCode('w-133 bls', 180, wide).lines).toEqual(['W-133', 'BLS'])
  expect(fitCode('W-1', 180, wide).lines).toEqual(['W-1'])
})

it('keeps the sizes on one line until they get too small', () => {
  expect(fitSizes(['Midi', 'Jumbo'], wide).lines).toEqual(['MIDI · JUMBO'])
  expect(fitSizes(['Midi', 'Long', 'Jumbo', 'Super'], wide).lines).toEqual([
    'MIDI · LONG',
    'JUMBO · SUPER',
  ])
})
