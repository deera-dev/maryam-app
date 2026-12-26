import { vi } from 'vitest'

type FakePrinterOptions = { refuses?: number; service?: string; answers?: boolean }

const opened: { connected: boolean; connect: () => Promise<unknown> }[] = []

export function fakePrinter(options: FakePrinterOptions = {}) {
  const { refuses = 0, service = '0000ffe0', answers = false } = options
  const received: Uint8Array[] = []
  let refusals = refuses
  const receive = async (part: Uint8Array) => {
    if (refusals > 0) {
      refusals -= 1
      throw new Error('Too long')
    }
    received.push(part)
  }
  const writer = {
    properties: { write: answers, writeWithoutResponse: true },
    writeValueWithResponse: vi.fn(receive),
    writeValueWithoutResponse: vi.fn(receive),
  }
  const gatt = {
    connected: false,
    connect: async () => Object.assign(gatt, { connected: true }) as unknown,
    disconnect: () => Object.assign(gatt, { connected: false }),
    getPrimaryService: async (id: string) => {
      if (!id.startsWith(service)) throw new Error('No such service')
      return { getCharacteristics: async () => [writer] }
    },
  }
  opened.push(gatt)
  const printed = () => received.map((bytes) => String.fromCharCode(...bytes)).join('')
  return { received, printed, writer, gatt, device: { id: 'printer', gatt } }
}

export function offerBluetooth(
  requestDevice: () => Promise<unknown>,
  getDevices?: () => Promise<unknown[]>,
) {
  Object.assign(navigator, {
    bluetooth: { requestDevice, ...(getDevices ? { getDevices } : {}) },
  })
}

export function turnOffPrinters() {
  for (const gatt of opened) {
    Object.assign(gatt, { connected: false, connect: () => Promise.reject(new Error()) })
  }
}

export function removeBluetooth() {
  turnOffPrinters()
  Reflect.deleteProperty(navigator, 'bluetooth')
}
