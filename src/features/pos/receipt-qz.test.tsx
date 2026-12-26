import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { thermalPrinter } from '@/shared/print/thermal-printer'
import {
  fakePrinter,
  offerBluetooth,
  removeBluetooth,
} from '../../../tests/fake-bluetooth'
import { fakeCanvas } from '../../../tests/fake-canvas'
import { fakeQz } from '../../../tests/fake-qz'
import { openSales } from '../../../tests/fake-sales'

const qz = vi.hoisted(() => ({ current: undefined as unknown }))
vi.mock('qz-tray', () => qz.current as object)

const { state, print, module } = fakeQz(['Printer kasir', 'Printer A4'])
qz.current = module

const sentText = () => atob(print.mock.calls.at(-1)?.[1][0]?.data ?? '')

async function returnOne(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Tambah 4 · Merah' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await screen.findByRole('heading', { name: 'RT-2612-0001' })
}

beforeEach(() => {
  fakeCanvas()
  Object.assign(state, { isRunning: true, isConnected: false })
  print.mockClear()
})
afterEach(async () => {
  removeBluetooth()
  await thermalPrinter.forget()
  vi.restoreAllMocks()
})

it('chooses the printer of this computer once, and prints the sample there', async () => {
  const { user } = openSales('/settings/printing')
  const section = within(await screen.findByRole('region', { name: 'Printer struk' }))
  await user.click(section.getByRole('button', { name: 'Cari printer di komputer ini' }))
  await user.selectOptions(
    await section.findByLabelText('Printer struk'),
    'Printer kasir',
  )
  expect(section.queryByRole('region', { name: 'Printer Bluetooth' })).toBeNull()
  await user.click(section.getByRole('button', { name: 'Cetak contoh struk' }))
  await waitFor(() => expect(sentText()).toContain('CONTOH'))
  expect(print.mock.calls.at(-1)?.[0]).toMatchObject({ printer: 'Printer kasir' })
  expect(localStorage.getItem('maryam-printers')).toBe('{"receipt":"Printer kasir"}')
})

it('prints by itself after a return, without choosing a printer again', async () => {
  localStorage.setItem('maryam-printers', '{"receipt":"Printer kasir"}')
  const { user } = openSales('/sales/sale/return')
  await returnOne(user)
  expect(await screen.findByText('Struk dikirim ke printer')).toBeInTheDocument()
  expect(sentText()).toContain('RT-2612-0001')
  await user.click(screen.getByRole('button', { name: 'Cetak struk' }))
  await waitFor(() => expect(print).toHaveBeenCalledTimes(2))
})

it('uses the connected Bluetooth printer while QZ Tray is away', async () => {
  localStorage.setItem('maryam-printers', '{"receipt":"Printer kasir"}')
  state.isRunning = false
  const { printed, device } = fakePrinter({ service: '000018f0' })
  offerBluetooth(async () => device)
  await thermalPrinter.chooseNearby()
  const { user } = openSales('/sales/sale/return')
  await returnOne(user)
  await waitFor(() => expect(printed()).toContain('RT-2612-0001'))
  expect(print).not.toHaveBeenCalled()
})

it('says which side failed, and leaves the other ways within reach', async () => {
  localStorage.setItem('maryam-printers', '{"receipt":"Printer kasir"}')
  print.mockRejectedValueOnce(new Error('Request blocked'))
  const { user } = openSales('/sales/sale')
  await user.click(await screen.findByRole('button', { name: 'Cetak struk' }))
  expect(await screen.findByText(/belum mau mencetak/)).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Cara cetak lain' }))
  expect(await screen.findByRole('button', { name: 'Cetak lewat dialog' })).toBeVisible()
})

it('does not offer the computer printer on a phone', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Android 16)')
  openSales('/settings/printing')
  expect(await screen.findByRole('region', { name: 'Printer Bluetooth' })).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Printer di komputer ini' })).toBeNull()
})
