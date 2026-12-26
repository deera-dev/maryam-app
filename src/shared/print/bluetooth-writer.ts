import type { Link, Writer } from './bluetooth'

export const printerServices = [
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '000018f0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
]
const largestPart = 180
const smallestPart = 20
const partsPerAnswer = 8

export async function findWriter(link: Link) {
  for (const id of printerServices) {
    const service = await link.getPrimaryService(id).catch(() => null)
    const writers = (await service?.getCharacteristics()) ?? []
    const writer = writers.find(
      ({ properties }) => properties.write || properties.writeWithoutResponse,
    )
    if (writer) return writer
  }
  return null
}

export async function writeInParts(writer: Writer, data: Uint8Array) {
  const { write, writeWithoutResponse } = writer.properties
  let size = largestPart
  let sent = 0
  let parts = 0
  while (sent < data.length) {
    const part = data.slice(sent, sent + size)
    const isLast = sent + part.length >= data.length
    const isCheck = isLast || (parts + 1) % partsPerAnswer === 0
    const waits = write && (!writeWithoutResponse || isCheck)
    try {
      await (waits
        ? writer.writeValueWithResponse(part)
        : writer.writeValueWithoutResponse(part))
      sent += part.length
      parts += 1
    } catch (error) {
      if (size === smallestPart) throw error
      size = Math.max(smallestPart, Math.floor(size / 2))
    }
  }
}
