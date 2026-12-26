import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  fakePrinter,
  offerBluetooth,
  removeBluetooth,
  turnOffPrinters,
} from '../../../../tests/fake-bluetooth'
import { createBluetoothPrinter } from '../bluetooth-printer'
import { receiptJob } from './receipt-job'
import { centeredLines, pairLines, toPlainText, wrapText } from './receipt-lines'

const makePrinter = () =>
  createBluetoothPrinter({
    storageKey: 'test',
    unknownCode: 'unknown',
    awayCode: 'away',
    onChange: vi.fn(),
  })
const bytes = Uint8Array.from([1, 2, 3])

beforeEach(() => localStorage.clear())
afterEach(removeBluetooth)

it('keeps only letters that every receipt printer knows', () => {
  expect(toPlainText('Café · 2 × “Rp\u00a010” – 裙')).toBe('Cafe - 2 x "Rp 10" - ?')
})

it('breaks text between words, and a word that is too long', () => {
  expect(wrapText('Midi hitam putih', 10)).toEqual(['Midi hitam', 'putih'])
  expect(wrapText('ABCDEFGHIJKL', 10)).toEqual(['ABCDEFGHIJ', 'KL'])
  expect(centeredLines('Blok A\nLantai 2', 10).map(({ text }) => text)).toEqual([
    'Blok A',
    'Lantai 2',
  ])
})

it('puts an amount at the right edge, on its own line when it does not fit', () => {
  const texts = (name: string) => pairLines(name, '1.000', 10).map(({ text }) => text)
  expect(texts('Kas')).toEqual(['Kas  1.000'])
  expect(texts('Potongan')).toEqual(['Potongan', '     1.000'])
})

it('writes the logo, styles and paper cut that a printer understands', () => {
  const logo = { dots: Uint8Array.from([255, 0]), bytesPerRow: 1 }
  const lines = [{ text: 'A', isCentered: true, isStrong: true, isTall: true }]
  const start = [27, 64, 27, 97, 1, 29, 118, 48, 0, 1, 0, 2, 0, 255, 0, 10]
  const line = [27, 97, 1, 27, 69, 1, 29, 33, 1, 65, 10]
  expect([...receiptJob(lines, '58', logo)]).toEqual([...start, ...line, 27, 100, 4])
  expect([...receiptJob([], '80', null)]).toEqual([27, 64, 27, 100, 4, 29, 86, 66, 0])
})

it('asks for a printer once, and connects again by itself', async () => {
  const { device, gatt, received } = fakePrinter()
  const request = vi.fn(async () => device)
  offerBluetooth(request)
  const printer = makePrinter()
  await expect(printer.send(bytes, { mayAsk: false })).rejects.toMatchObject({
    code: 'away',
  })
  await printer.send(bytes)
  gatt.disconnect()
  await printer.send(bytes, { mayAsk: false })
  expect(request).toHaveBeenCalledTimes(1)
  expect(received).toHaveLength(2)
})

it('finds the last printer without asking when the browser still knows it', async () => {
  const { device, received } = fakePrinter()
  const request = vi.fn()
  localStorage.setItem('test', 'printer')
  offerBluetooth(request, async () => [{ id: 'other' }, device])
  const printer = makePrinter()
  await printer.recall()
  expect(printer.isReady()).toBe(true)
  await printer.send(bytes)
  expect(request).not.toHaveBeenCalled()
  expect(received).toHaveLength(1)
})

it('says that a printer is away, and offers another one the next time', async () => {
  const first = fakePrinter()
  offerBluetooth(async () => first.device)
  const printer = makePrinter()
  await printer.send(bytes)
  turnOffPrinters()
  await expect(printer.send(bytes, { mayAsk: false })).rejects.toMatchObject({
    code: 'away',
  })
  offerBluetooth(async () => {
    throw new DOMException('No tap', 'SecurityError')
  })
  await expect(printer.send(bytes)).rejects.toMatchObject({ code: 'away' })
  const second = fakePrinter()
  offerBluetooth(async () => second.device)
  await printer.send(bytes)
  expect(second.received).toHaveLength(1)
})

it('stops waiting for a printer that never answers', async () => {
  vi.useFakeTimers()
  const { device, gatt } = fakePrinter()
  gatt.connect = () => new Promise(() => undefined)
  offerBluetooth(async () => device)
  const sending = expect(makePrinter().send(bytes)).rejects.toMatchObject({
    code: 'away',
  })
  await vi.advanceTimersByTimeAsync(8_000)
  await sending
  vi.useRealTimers()
})

it('waits for an answer now and then, so a slow printer keeps up', async () => {
  const { device, writer, received } = fakePrinter({ answers: true })
  offerBluetooth(async () => device)
  await makePrinter().send(new Uint8Array(180 * 9))
  expect(received).toHaveLength(9)
  expect(writer.writeValueWithResponse).toHaveBeenCalledTimes(2)
})

it('starts a fresh connection for the next receipt', async () => {
  vi.useFakeTimers()
  const { device, gatt } = fakePrinter()
  offerBluetooth(async () => device)
  await makePrinter().send(bytes, { staysOpen: false })
  expect(gatt.connected).toBe(true)
  await vi.advanceTimersByTimeAsync(1_500)
  expect(gatt.connected).toBe(false)
  vi.useRealTimers()
})

it('refuses a device without a printer inside', async () => {
  offerBluetooth(async () => ({ id: 'headset' }))
  await expect(makePrinter().send(bytes)).rejects.toMatchObject({ code: 'unknown' })
  removeBluetooth()
  await expect(makePrinter().send(bytes)).rejects.toMatchObject({ code: 'no_bluetooth' })
})
