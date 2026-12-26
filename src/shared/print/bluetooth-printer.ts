import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { type Device, type Link, readBluetooth, type Writer } from './bluetooth'
import { findWriter, printerServices, writeInParts } from './bluetooth-writer'

type PrinterOptions = {
  storageKey: string
  unknownCode: string
  awayCode: string
  idleTime?: number
}

const patience = 8_000

const failure = (code: string) => Object.assign(new Error(code), { code })

export function createBluetoothPrinter(options: PrinterOptions) {
  const { storageKey, unknownCode, awayCode, idleTime } = options
  const listeners = new Set<() => void>()
  let device: Device | undefined
  let kept: { link: Link; writer: Writer } | undefined
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let isForgotten = false
  let queue: Promise<unknown> = Promise.resolve()

  const remember = (next: Device | undefined) => {
    device = next
    isForgotten = next === undefined
    if (next) keepOnDevice(storageKey, next.id)
    for (const listener of listeners) listener()
  }

  const disconnect = () => {
    clearTimeout(idleTimer)
    if (kept?.link.connected) kept.link.disconnect()
    kept = undefined
  }

  const open = async ({ gatt }: Device) => {
    if (!gatt) throw failure(unknownCode)
    let timer: ReturnType<typeof setTimeout> | undefined
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(failure(awayCode)), patience)
    })
    const away = () => Promise.reject(failure(awayCode))
    const link = await Promise.race([gatt.connect().catch(away), late]).finally(() =>
      clearTimeout(timer),
    )
    const writer = await findWriter(link)
    if (!writer) {
      link.disconnect()
      throw failure(unknownCode)
    }
    kept = { link, writer }
    return kept
  }

  const recall = async () => {
    if (device || isForgotten) return device
    const known = await readBluetooth()
      ?.getDevices?.()
      .catch(() => [])
    const last = known?.find(({ id }) => id === readFromDevice(storageKey))
    if (last && !device) remember(last)
    return device
  }

  const choose = async () => {
    const bluetooth = readBluetooth()
    if (!bluetooth) throw failure('no_bluetooth')
    const chosen = await bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: printerServices,
    })
    disconnect()
    const connected = await open(chosen)
    remember(chosen)
    return connected
  }

  const connect = async (mayAsk: boolean) => {
    clearTimeout(idleTimer)
    if (kept?.link.connected) return kept
    if (!readBluetooth()) throw failure('no_bluetooth')
    const last = await recall()
    if (!last && !mayAsk) throw failure(awayCode)
    if (!last) return choose()
    return open(last).catch((error) => {
      if (!mayAsk) throw error
      remember(undefined)
      return choose().catch((refused) => {
        throw refused instanceof DOMException && refused.name === 'SecurityError'
          ? error
          : refused
      })
    })
  }

  const send = async (commands: Uint8Array, mayAsk: boolean) => {
    try {
      const { writer } = await connect(mayAsk)
      await writeInParts(writer, commands)
      if (idleTime) idleTimer = setTimeout(disconnect, idleTime)
    } catch (error) {
      disconnect()
      throw error
    }
  }

  return {
    choose,
    recall,
    isReady: () => device !== undefined,
    wasChosen: () => readFromDevice(storageKey) !== null,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    send: (commands: Uint8Array, { mayAsk = true } = {}) => {
      const sending = queue.then(() => send(commands, mayAsk))
      queue = sending.catch(() => undefined)
      return sending
    },
  }
}
