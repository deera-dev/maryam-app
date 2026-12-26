import { keepOnDevice, readFromDevice } from '@/lib/device-storage'

type Writer = {
  properties: { write: boolean; writeWithoutResponse: boolean }
  writeValueWithResponse: (data: Uint8Array) => Promise<void>
  writeValueWithoutResponse: (data: Uint8Array) => Promise<void>
}
type Link = {
  connected: boolean
  connect: () => Promise<Link>
  disconnect: () => void
  getPrimaryService: (
    id: string,
  ) => Promise<{ getCharacteristics: () => Promise<Writer[]> }>
}
type Device = { id: string; gatt?: Link }
type Bluetooth = {
  requestDevice: (options: {
    acceptAllDevices: boolean
    optionalServices: string[]
  }) => Promise<Device>
  getDevices?: () => Promise<Device[]>
}

const storageKey = 'maryam-label-printer'
const printerServices = [
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
]
const largestPart = 180
const smallestPart = 20
const idleTime = 60_000
const patience = 8_000

let kept: { link: Link; writer: Writer } | undefined
let idleTimer: ReturnType<typeof setTimeout> | undefined

const readBluetooth = () => (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth

export const hasBluetooth = () => readBluetooth() !== undefined

export const isDismissed = (error: unknown) =>
  error instanceof DOMException && error.name === 'NotFoundError'

const failure = (code: string) => Object.assign(new Error(code), { code })

function disconnect() {
  clearTimeout(idleTimer)
  if (kept?.link.connected) kept.link.disconnect()
  kept = undefined
}

async function openWriter(link: Link) {
  for (const id of printerServices) {
    const service = await link.getPrimaryService(id).catch(() => null)
    const writers = (await service?.getCharacteristics()) ?? []
    const writer = writers.find(
      ({ properties }) => properties.write || properties.writeWithoutResponse,
    )
    if (writer) return writer
  }
  throw failure('not_a_label_printer')
}

async function openDevice({ gatt }: Device) {
  if (!gatt) throw failure('not_a_label_printer')
  const late = new Promise<never>((_, reject) => {
    setTimeout(() => reject(failure('label_printer_away')), patience)
  })
  const link = await Promise.race([gatt.connect(), late])
  kept = { link, writer: await openWriter(link) }
  return kept
}

async function connect() {
  clearTimeout(idleTimer)
  if (kept?.link.connected) return kept
  const bluetooth = readBluetooth()
  if (!bluetooth) throw failure('no_bluetooth')

  const known = await bluetooth.getDevices?.().catch(() => [])
  const last = known?.find(({ id }) => id === readFromDevice(storageKey))
  if (last) {
    const reopened = await openDevice(last).catch(() => null)
    if (reopened) return reopened
  }
  const chosen = await bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: printerServices,
  })
  const connected = await openDevice(chosen)
  keepOnDevice(storageKey, chosen.id)
  return connected
}

async function write(writer: Writer, data: Uint8Array) {
  let size = largestPart
  let sent = 0
  while (sent < data.length) {
    const part = data.slice(sent, sent + size)
    try {
      await (writer.properties.writeWithoutResponse
        ? writer.writeValueWithoutResponse(part)
        : writer.writeValueWithResponse(part))
      sent += part.length
    } catch (error) {
      if (size === smallestPart) throw error
      size = Math.max(smallestPart, Math.floor(size / 2))
    }
  }
}

export async function sendOverBluetooth(commands: Uint8Array) {
  try {
    const { writer } = await connect()
    await write(writer, commands)
    idleTimer = setTimeout(disconnect, idleTime)
  } catch (error) {
    disconnect()
    throw error
  }
}
