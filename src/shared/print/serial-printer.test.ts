import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakePort, offerSerial, removeSerial } from '../../../tests/fake-serial'
import { createSerialPrinter } from './serial-printer'

const bytes = new Uint8Array(1_500).fill(7)
const makePrinter = () => createSerialPrinter('away', vi.fn())

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  removeSerial()
})

it('remembers the chosen printer after the app is opened again', async () => {
  const old = fakePort()
  const chosen = fakePort()
  offerSerial([old.port], async () => chosen.port)
  await makePrinter().choose()
  expect(old.port.forget).toHaveBeenCalledOnce()

  const reopened = makePrinter()
  expect(reopened.isReady()).toBe(false)
  expect(await reopened.recall()).toBe(true)
  await reopened.send(bytes)
  expect(chosen.received.map(({ length }) => length)).toEqual([1024, 476])
})

it('lets the printer finish before it closes, and before the next receipt', async () => {
  const { port, received } = fakePort()
  offerSerial([port], async () => port)
  const printer = makePrinter()
  await printer.recall()
  await printer.send(bytes)
  const next = printer.send(bytes)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(port.close).not.toHaveBeenCalled()
  expect(received).toHaveLength(2)
  await vi.advanceTimersByTimeAsync(1_000)
  await next
  expect(port.close).toHaveBeenCalledOnce()
  expect(received).toHaveLength(4)
})

it('says that the printer is away when it is off, and prints once it is back', async () => {
  const { port, received } = fakePort()
  offerSerial([port], async () => port)
  const printer = makePrinter()
  await printer.recall()
  port.isOn = false
  await expect(printer.send(bytes)).rejects.toMatchObject({ code: 'away' })
  port.isOn = true
  await printer.send(bytes)
  expect(received).toHaveLength(2)
})

it('stops waiting for a printer that never answers, and closes it when it does', async () => {
  const { port } = fakePort()
  let answer: (() => void) | undefined
  port.open.mockImplementationOnce(
    () => new Promise<void>((resolve) => (answer = resolve)),
  )
  offerSerial([port], async () => port)
  const printer = makePrinter()
  await printer.recall()
  const sending = expect(printer.send(bytes)).rejects.toMatchObject({ code: 'away' })
  await vi.advanceTimersByTimeAsync(15_000)
  await sending
  answer?.()
  await vi.advanceTimersByTimeAsync(0)
  expect(port.close).toHaveBeenCalled()
})

it('leaves ports that are not Bluetooth alone', async () => {
  const { port } = fakePort()
  port.getInfo = () => ({ bluetoothServiceClassId: undefined })
  offerSerial([port], async () => port)
  expect(await makePrinter().recall()).toBe(false)
  await expect(makePrinter().send(bytes)).rejects.toMatchObject({ code: 'away' })
})
