import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { type Device, type Link, readBluetooth, type Writer } from './bluetooth'
import { findWriter, printerServices, writeInParts } from './bluetooth-writer'

type PrinterOptions = {
  storageKey: string
  unknownCode: string
  awayCode: string
  onChange: () => void
}

type SendOptions = { mayAsk?: boolean; staysOpen?: boolean }

const patience = 8_000
const idleTime = 60_000
const settleTime = 1_500

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time))

const failure = (code: string) => Object.assign(new Error(code), { code })

export function createBluetoothPrinter(options: PrinterOptions) {
  const { storageKey, unknownCode, awayCode, onChange } = options
  let device: Device | undefined
  let kept: { link: Link; writer: Writer } | undefined
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let isForgotten = false
  let queue: Promise<unknown> = Promise.resolve()

  const remember = (next: Device | undefined) => {
    device = next
    isForgotten = next === undefined
    if (next) keepOnDevice(storageKey, next.id)
    onChange()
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

  const send = async (
    commands: Uint8Array,
    { mayAsk = true, staysOpen = true }: SendOptions,
  ) => {
    try {
      if (!staysOpen) disconnect()
      const { writer } = await connect(mayAsk)
      await writeInParts(writer, commands)
      if (staysOpen) idleTimer = setTimeout(disconnect, idleTime)
    } catch (error) {
      disconnect()
      throw error
    }
  }

  return {
    choose,
    forget: () => {
      disconnect()
      remember(undefined)
      keepOnDevice(storageKey, null)
    },
    recall,
    isReady: () => device !== undefined,
    wasChosen: () => readFromDevice(storageKey) !== null,
    send: (commands: Uint8Array, options: SendOptions = {}) => {
      const sending = queue.then(() => send(commands, options))
      queue = sending
        .then(() =>
          options.staysOpen === false ? wait(settleTime).then(disconnect) : undefined,
        )
        .catch(() => undefined)
      return sending
    },
  }
}
