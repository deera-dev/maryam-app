import { isBluetoothPort, readSerial, type SerialPort } from './serial'

const serialPortProfile = '00001101-0000-1000-8000-00805f9b34fb'
const baudRate = 9600
const partLength = 1024
const patience = 15_000
const settleTime = 1_500

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time))

function inTime<Result>(work: Promise<Result>) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Too late')), patience)
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}

const shut = (port: SerialPort) => port.close().catch(() => undefined)

async function open(port: SerialPort) {
  if (port.writable) await shut(port)
  const opening = port.open({ baudRate })
  await inTime(opening).catch((error) => {
    void opening.then(() => shut(port)).catch(() => undefined)
    throw error
  })
  if (!port.writable) throw new Error('Not writable')
  return port.writable.getWriter()
}

async function write(port: SerialPort, commands: Uint8Array) {
  const writer = await open(port)
  try {
    for (let sent = 0; sent < commands.length; sent += partLength) {
      await inTime(writer.write(commands.slice(sent, sent + partLength)))
    }
    await inTime(writer.close())
  } catch (error) {
    void writer.abort().catch(() => undefined)
    writer.releaseLock()
    void shut(port)
    throw error
  }
}

export function createSerialPrinter(awayCode: string, onChange: () => void) {
  let port: SerialPort | undefined
  let queue: Promise<unknown> = Promise.resolve()

  const remember = (next: SerialPort | undefined) => {
    if (port === next) return
    port = next
    onChange()
  }

  const known = async () => {
    const ports = await readSerial()
      ?.getPorts()
      .catch(() => [])
    return (ports ?? []).filter(isBluetoothPort)
  }

  const forgetOthers = async (chosen?: SerialPort) => {
    for (const other of await known()) if (other !== chosen) await other.forget?.()
  }

  const send = async (to: SerialPort, commands: Uint8Array) => {
    await write(to, commands).catch((error) => {
      throw Object.assign(new Error(awayCode, { cause: error }), { code: awayCode })
    })
  }

  return {
    choose: async () => {
      const chosen = await readSerial()?.requestPort({
        filters: [{ bluetoothServiceClassId: serialPortProfile }],
      })
      await forgetOthers(chosen)
      remember(chosen)
    },
    recall: async () => {
      if (!port) remember((await known())[0])
      return port !== undefined
    },
    forget: async () => {
      await forgetOthers()
      remember(undefined)
    },
    isReady: () => port !== undefined,
    send: (commands: Uint8Array) => {
      const to = port
      if (!to)
        return Promise.reject(Object.assign(new Error(awayCode), { code: awayCode }))
      const sending = queue.then(() => send(to, commands))
      queue = sending
        .then(() => wait(settleTime))
        .then(() => shut(to))
        .catch(() => undefined)
      return sending
    },
  }
}
