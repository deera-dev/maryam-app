import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { keepLoadedPaper } from '@/shared/print/loaded-paper'
import { thermalPrinter } from '@/shared/print/thermal-printer'
import {
  fakePrinter,
  offerBluetooth,
  removeBluetooth,
} from '../../../tests/fake-bluetooth'
import { fakeCanvas } from '../../../tests/fake-canvas'
import { openSales } from '../../../tests/fake-sales'
import { fakePort, offerSerial, removeSerial } from '../../../tests/fake-serial'

async function returnOne(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Tambah 4 · Merah' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await screen.findByRole('heading', { name: 'RT-2612-0001' })
}

const openPrinterSettings = async () => {
  const { user } = openSales('/settings/printing')
  const section = within(await screen.findByRole('region', { name: 'Printer struk' }))
  return { user, section }
}

beforeEach(() => {
  fakeCanvas()
})
afterEach(async () => {
  await thermalPrinter.forget()
  removeBluetooth()
  removeSerial()
  vi.restoreAllMocks()
})

it('chooses a paired printer and says that it is remembered', async () => {
  const { port, printed } = fakePort()
  offerSerial([], async () => port)
  const { user, section } = await openPrinterSettings()
  await user.click(section.getByRole('button', { name: 'Pilih printer' }))
  expect(await section.findByText('Printer siap, dan diingat di alat ini.')).toBeVisible()
  await user.click(section.getByRole('button', { name: 'Cetak contoh struk' }))
  await waitFor(() => expect(printed()).toContain(`${'-'.repeat(48)}\n`))
})

it('prints after the app is opened again, without choosing', async () => {
  const { port, printed } = fakePort()
  localStorage.setItem('maryam-printer-way', 'paired')
  offerSerial([port], async () => port)
  const { user } = openSales('/sales/sale/return')
  await returnOne(user)
  await waitFor(() => expect(printed()).toContain('RT-2612-0001'))
})

it('looks nearby when the printer is not in the list', async () => {
  offerSerial([], async () => {
    throw new DOMException('Cancelled', 'NotFoundError')
  })
  const { device } = fakePrinter({ service: '000018f0' })
  offerBluetooth(async () => device)
  const { user, section } = await openPrinterSettings()
  await user.click(section.getByRole('button', { name: 'Pilih printer' }))
  await user.click(await section.findByRole('button', { name: 'Cari di sekitar' }))
  expect(await section.findByText(/harus dipilih lagi/)).toBeVisible()
  await user.click(section.getByRole('button', { name: 'Lepas printer' }))
  expect(await section.findByText('Belum ada printer.')).toBeVisible()
})

it('writes the other printer language when the cashier picks it', async () => {
  const { port, printed } = fakePort()
  localStorage.setItem('maryam-printer-way', 'paired')
  offerSerial([port], async () => port)
  const { user, section } = await openPrinterSettings()
  await user.click(await section.findByLabelText('Cara 2'))
  await user.click(section.getByRole('button', { name: 'Cetak contoh struk' }))
  await waitFor(() => expect(printed()).toMatch(/^SIZE 78 mm,\d+ mm\r\nGAP 0 mm/))
})

it('keeps a receipt off the label paper until the cashier says so', async () => {
  const { port, printed } = fakePort()
  localStorage.setItem('maryam-printer-way', 'paired')
  keepLoadedPaper('label')
  offerSerial([port], async () => port)
  const { user } = openSales('/sales/sale/return')
  await returnOne(user)
  expect(await screen.findByText('Struk RT-2612-0001 belum keluar')).toBeInTheDocument()
  expect(screen.getAllByText(/Pasang kertas struk dulu/)[0]).toBeInTheDocument()
  expect(printed()).toBe('')
  await user.click(screen.getByRole('button', { name: 'Cetak lagi' }))
  await waitFor(() => expect(printed()).toContain('RT-2612-0001'))
  expect(localStorage.getItem('maryam-loaded-paper')).toBe('receipt')
})
