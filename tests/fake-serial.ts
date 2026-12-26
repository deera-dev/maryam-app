import { vi } from 'vitest'

export function fakePort() {
  const received: Uint8Array[] = []
  const port = {
    isOn: true,
    writable: null as WritableStream<Uint8Array> | null,
    readable: null,
    getInfo: () => ({ bluetoothServiceClassId: 0x1101 as number | undefined }),
    open: vi.fn(async () => {
      if (!port.isOn) throw new DOMException('Failed to open', 'NetworkError')
      port.writable = new WritableStream({
        write: (part) => {
          if (!port.isOn) throw new Error('Lost')
          received.push(part)
        },
      })
    }),
    close: vi.fn(async () => {
      port.writable = null
    }),
    forget: vi.fn(async () => {}),
  }
  const printed = () => received.map((bytes) => String.fromCharCode(...bytes)).join('')
  return { port, received, printed }
}

type Port = ReturnType<typeof fakePort>['port']

export function offerSerial(known: Port[], requestPort: () => Promise<Port>) {
  const ports = [...known]
  for (const port of ports) port.forget.mockImplementation(async () => void leave(port))
  const leave = (port: Port) => ports.splice(ports.indexOf(port), 1)
  Object.assign(navigator, {
    serial: {
      getPorts: async () => [...ports],
      requestPort: async () => {
        const port = await requestPort()
        if (!ports.includes(port)) ports.push(port)
        return port
      },
    },
  })
}

export const removeSerial = () => Reflect.deleteProperty(navigator, 'serial')
