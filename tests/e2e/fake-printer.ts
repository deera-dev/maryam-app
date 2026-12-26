import type { Page } from '@playwright/test'

export async function addFakePrinter(page: Page) {
  await page.addInitScript(() => {
    const received: number[] = []
    const writer = {
      properties: { write: false, writeWithoutResponse: true },
      writeValueWithoutResponse: async (part: Uint8Array) => {
        received.push(...part)
      },
    }
    const gatt = {
      connected: false,
      connect: async () => Object.assign(gatt, { connected: true }),
      disconnect: () => Object.assign(gatt, { connected: false }),
      getPrimaryService: async () => ({ getCharacteristics: async () => [writer] }),
    }
    Object.defineProperty(navigator, 'bluetooth', {
      value: { requestDevice: async () => ({ id: 'printer', gatt }) },
    })
    Object.assign(window, { printedBytes: received })
  })
}

export const printedBytes = (page: Page) =>
  page.evaluate(() => (window as unknown as { printedBytes: number[] }).printedBytes)
