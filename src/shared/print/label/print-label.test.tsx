import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeCanvas } from '../../../../tests/fake-canvas'
import { fakeQz } from '../../../../tests/fake-qz'
import { openSewing } from '../../../../tests/fake-sewing'

const qz = vi.hoisted(() => ({ current: undefined as unknown }))
vi.mock('qz-tray', () => qz.current as object)
const { state, print, module } = fakeQz([])
qz.current = module

const opened: { connected: boolean }[] = []
const text = (bytes: Uint8Array) => String.fromCharCode(...bytes)

function fakePrinter({ refuses = 0, service = '0000ffe0' } = {}) {
  const received: Uint8Array[] = []
  let refusals = refuses
  const writer = {
    properties: { write: false, writeWithoutResponse: true },
    writeValueWithoutResponse: async (part: Uint8Array) => {
      if (refusals > 0) {
        refusals -= 1
        throw new Error('Too long')
      }
      received.push(part)
    },
  }
  const gatt = {
    connected: false,
    connect: async () => Object.assign(gatt, { connected: true }),
    disconnect: () => Object.assign(gatt, { connected: false }),
    getPrimaryService: async (id: string) => {
      if (!id.startsWith(service)) throw new Error('No such service')
      return { getCharacteristics: async () => [writer] }
    },
  }
  opened.push(gatt)
  return { received, device: { id: 'printer', gatt } }
}

function connectBluetooth(requestDevice: () => Promise<unknown>) {
  vi.stubGlobal('navigator', Object.assign(navigator, { bluetooth: { requestDevice } }))
}

beforeEach(() => {
  fakeCanvas()
  Object.assign(state, { isRunning: true, isConnected: false })
})
afterEach(() => {
  for (const gatt of opened) gatt.connected = false
  Reflect.deleteProperty(navigator, 'bluetooth')
  vi.restoreAllMocks()
})

async function openLabel() {
  const { user } = openSewing('/sewing/one')
  await user.click(await screen.findByRole('button', { name: 'Cetak label' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Cetak label' }))
  return { user, sheet }
}

it('prints labels over the cable when a label printer is chosen', async () => {
  localStorage.setItem('maryam-printers', '{"label":"Printer label"}')
  const { user, sheet } = await openLabel()
  expect(sheet.getByRole('img', { name: 'Label W-001-WLF' })).toBeVisible()
  expect(sheet.getByText('Langsung ke Printer label, tanpa dialog.')).toBeVisible()
  await user.clear(sheet.getByLabelText('Jumlah label'))
  expect(sheet.getByText('Isi angka 1 sampai 999.')).toBeVisible()
  await user.type(sheet.getByLabelText('Jumlah label'), '12')
  await user.click(sheet.getByRole('button', { name: 'Cetak 12 label' }))
  expect(await screen.findByText('12 label dikirim ke printer')).toBeVisible()
  const [config, [job]] = print.mock.calls.at(-1) as [object, [{ data: string }]]
  expect(config).toMatchObject({ printer: 'Printer label', jobName: 'W-001-WLF' })
  expect(atob(job.data)).toMatch(/PRINT 1,12\r\n$/)
})

it('sends labels in smaller parts when a Bluetooth printer refuses long ones', async () => {
  const { received, device } = fakePrinter({ refuses: 1 })
  connectBluetooth(async () => device)
  const { user, sheet } = await openLabel()
  await user.click(sheet.getByRole('button', { name: 'Cetak 1 label' }))
  expect(await screen.findByText('1 label dikirim ke printer')).toBeVisible()
  expect(received[0]).toHaveLength(90)
  expect(received.map(text).join('')).toMatch(/^SIZE 40 mm,30 mm[\s\S]*PRINT 1,1\r\n$/)
})

it('explains a device that is not a label printer', async () => {
  const { device } = fakePrinter({ service: 'none' })
  connectBluetooth(async () => device)
  const { user, sheet } = await openLabel()
  await user.click(sheet.getByRole('button', { name: 'Cetak 1 label' }))
  expect(await sheet.findByText(/bukan printer label/)).toBeVisible()
})

it('stays quiet when nobody picks a printer', async () => {
  const request = vi.fn(async () => {
    throw new DOMException('Cancelled', 'NotFoundError')
  })
  connectBluetooth(request)
  const { user, sheet } = await openLabel()
  await user.click(sheet.getByRole('button', { name: 'Cetak 1 label' }))
  await waitFor(() => expect(request).toHaveBeenCalled())
  await waitFor(() =>
    expect(sheet.getByRole('button', { name: 'Cetak 1 label' })).toBeEnabled(),
  )
  expect(sheet.queryByRole('alert')).not.toBeInTheDocument()
})

it('says when this browser cannot reach a label printer', async () => {
  const { sheet } = await openLabel()
  expect(sheet.getByText(/Browser ini tidak bisa Bluetooth/)).toBeVisible()
  expect(sheet.getByRole('button', { name: 'Cetak 1 label' })).toBeDisabled()
})
