export type SerialPort = {
  readable: ReadableStream | null
  writable: WritableStream<Uint8Array> | null
  open: (options: { baudRate: number }) => Promise<void>
  close: () => Promise<void>
  forget?: () => Promise<void>
  getInfo: () => { bluetoothServiceClassId?: number | string }
}
type Serial = {
  requestPort: (options: {
    filters: { bluetoothServiceClassId: string }[]
  }) => Promise<SerialPort>
  getPorts: () => Promise<SerialPort[]>
}

export const readSerial = () => (navigator as Navigator & { serial?: Serial }).serial

export const hasSerial = () => readSerial() !== undefined

export const isBluetoothPort = (port: SerialPort) =>
  port.getInfo().bluetoothServiceClassId !== undefined
