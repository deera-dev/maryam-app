export type Writer = {
  properties: { write: boolean; writeWithoutResponse: boolean }
  writeValueWithResponse: (data: Uint8Array) => Promise<void>
  writeValueWithoutResponse: (data: Uint8Array) => Promise<void>
}
export type Link = {
  connected: boolean
  connect: () => Promise<Link>
  disconnect: () => void
  getPrimaryService: (
    id: string,
  ) => Promise<{ getCharacteristics: () => Promise<Writer[]> }>
}
export type Device = { id: string; gatt?: Link }
type Bluetooth = {
  requestDevice: (options: {
    acceptAllDevices: boolean
    optionalServices: string[]
  }) => Promise<Device>
  getDevices?: () => Promise<Device[]>
}

export const readBluetooth = () =>
  (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth

export const hasBluetooth = () => readBluetooth() !== undefined

export const isDismissed = (error: unknown) =>
  error instanceof DOMException && error.name === 'NotFoundError'
