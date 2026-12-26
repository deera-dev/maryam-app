import { useSyncExternalStore } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { hasBluetooth } from './bluetooth'
import { createBluetoothPrinter } from './bluetooth-printer'
import { hasSerial } from './serial'
import { createSerialPrinter } from './serial-printer'

const awayCode = 'printer_away'
const wayKey = 'maryam-printer-way'
const listeners = new Set<() => void>()
const tellListeners = () => {
  for (const listener of listeners) listener()
}

const paired = createSerialPrinter(awayCode, tellListeners)
const nearby = createBluetoothPrinter({
  storageKey: 'maryam-receipt-printer',
  unknownCode: 'not_a_printer',
  awayCode,
  onChange: tellListeners,
})

export type SendOptions = { mayAsk?: boolean; staysOpen?: boolean }

const isPairedWay = () => readFromDevice(wayKey) === 'paired'

async function choosePaired() {
  await paired.choose()
  nearby.forget()
  keepOnDevice(wayKey, 'paired')
}

async function chooseNearby() {
  await nearby.choose()
  await paired.forget()
  keepOnDevice(wayKey, null)
}

export const thermalPrinter = {
  choosePaired,
  chooseNearby,
  chooseAgain: () => (isPairedWay() ? choosePaired() : chooseNearby()),
  forget: async () => {
    keepOnDevice(wayKey, null)
    nearby.forget()
    await paired.forget()
  },
  recall: async () => (await paired.recall()) || (await nearby.recall()) !== undefined,
  isReady: () => paired.isReady() || nearby.isReady(),
  isRemembered: paired.isReady,
  wasChosen: () => isPairedWay() || nearby.wasChosen(),
  send: async (commands: Uint8Array, options: SendOptions = {}) => {
    const { mayAsk = true, staysOpen = false } = options
    if (!(await paired.recall()) && mayAsk && isPairedWay()) await choosePaired()
    return paired.isReady()
      ? paired.send(commands)
      : nearby.send(commands, { mayAsk, staysOpen })
  },
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const canReachThermalPrinter = () => hasBluetooth() || hasSerial()

export const useThermalPrinterReady = () =>
  useSyncExternalStore(subscribe, thermalPrinter.isReady)
