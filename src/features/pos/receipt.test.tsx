import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { thermalPrinter } from '@/shared/print/thermal-printer'
import {
  fakePrinter,
  offerBluetooth,
  removeBluetooth,
  turnOffPrinters,
} from '../../../tests/fake-bluetooth'
import { fakeCanvas } from '../../../tests/fake-canvas'
import { openSales } from '../../../tests/fake-sales'

const setUpPrinter = () => {
  const printer = fakePrinter({ service: '000018f0' })
  const request = vi.fn(async (): Promise<unknown> => printer.device)
  offerBluetooth(request)
  return { ...printer, request }
}

async function sellOne(user: UserEvent) {
  const goods = within(await screen.findByRole('list', { name: 'Pilih barang' }))
  await user.click(goods.getAllByRole('button', { name: /^Midi/ })[0] as HTMLElement)
  const sheet = within(await screen.findByRole('dialog'))
  await user.click(sheet.getByRole('button', { name: 'Masukkan' }))
  await user.click(screen.getByRole('button', { name: 'Keranjang' }))
  await user.click(screen.getByRole('button', { name: 'Bayar' }))
  await screen.findByRole('heading', { name: 'ST-2612-0001' })
}

beforeEach(() => {
  fakeCanvas()
  localStorage.setItem('maryam-receipt-printer', 'printer')
  localStorage.setItem('maryam-receipt-width', '58')
})
afterEach(async () => {
  removeBluetooth()
  await thermalPrinter.forget()
  vi.restoreAllMocks()
})

it('prints by itself after paying, once the printer is connected', async () => {
  const { printed, request } = setUpPrinter()
  const { user } = openSales('/sales/new')
  const name = 'Sambungkan printer struk'
  await user.click(await screen.findByRole('button', { name }))
  await waitFor(() => expect(screen.queryByRole('button', { name })).toBeNull())
  await sellOne(user)
  await waitFor(() => expect(screen.getByText('Struk dikirim ke printer')).toBeVisible())
  expect(printed()).toContain('ST-2612-0001')
  expect(printed()).toContain('Total                 Rp 700.000')
  const preview = screen.getByRole('article', { name: 'Struk ST-2612-0001' })
  expect(preview).toHaveTextContent('Total Rp 700.000')
  expect(request).toHaveBeenCalledTimes(1)
})

it('says that a receipt did not come out, and prints it again on one tap', async () => {
  const { gatt, printed } = setUpPrinter()
  await thermalPrinter.chooseNearby()
  const connect = gatt.connect
  turnOffPrinters()
  const { user } = openSales('/sales/new')
  await sellOne(user)
  expect(await screen.findByText('Struk ST-2612-0001 belum keluar')).toBeInTheDocument()
  expect(screen.getByText(/Printernya tidak menjawab/)).toBeInTheDocument()
  gatt.connect = connect
  await user.click(screen.getByRole('button', { name: 'Cetak lagi' }))
  expect(await screen.findByText('Struk dikirim ke printer')).toBeInTheDocument()
  expect(printed()).toContain('ST-2612-0001')
})

it('prints an earlier sale again, and explains a printer that is not one', async () => {
  const { printed, request } = setUpPrinter()
  const { user } = openSales('/sales/sale')
  request.mockResolvedValueOnce(fakePrinter({ service: 'none' }).device)
  await user.click(await screen.findByRole('button', { name: 'Cetak struk' }))
  expect(await screen.findByText(/bukan printer yang dikenal/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Cetak struk' }))
  expect(await screen.findByText('Struk dikirim ke printer')).toBeVisible()
  expect(printed()).toContain('Kembalian                100.000')
})

it('shows the receipt on both paper widths, and prints it without Bluetooth', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
  const { user } = openSales('/print/sales/sale')
  const receipt = await screen.findByRole('article', { name: 'Struk ST-2612-0001' })
  expect(receipt.style.width).toBe('58mm')
  await user.click(screen.getByLabelText('80 mm'))
  expect(screen.getByRole('article').style.width).toBe('80mm')
  expect(localStorage.getItem('maryam-receipt-width')).toBe('80')
  expect(screen.queryByRole('button', { name: 'Cetak struk' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Cetak lewat dialog' }))
  expect(print).toHaveBeenCalled()
})

it('lets a cashier connect a printer, choose the paper and print a test', async () => {
  const { printed } = setUpPrinter()
  const { user } = openSales('/settings/printing')
  const section = within(await screen.findByRole('region', { name: 'Printer struk' }))
  expect(screen.queryByRole('region', { name: 'Cetak langsung' })).toBeNull()
  const sample = () => section.getByRole('article', { name: 'Contoh struk' })
  await waitFor(() => expect(sample().style.width).toBe('58mm'))
  await user.click(section.getByLabelText('80 mm'))
  expect(sample().style.width).toBe('80mm')
  await user.click(section.getByRole('button', { name: 'Pilih printer' }))
  await user.click(await section.findByRole('button', { name: 'Cetak contoh struk' }))
  await waitFor(() => expect(printed()).toContain(`${'-'.repeat(48)}\n`))
  expect(printed()).toContain('CONTOH')
  expect(section.getByRole('status')).toHaveTextContent(/harus dipilih lagi/)
})

it('says when this browser has no Bluetooth', async () => {
  openSales('/settings/printing')
  const section = within(await screen.findByRole('region', { name: 'Printer struk' }))
  expect(section.getByText(/Browser ini tidak bisa Bluetooth/)).toBeVisible()
  expect(await section.findByRole('article', { name: 'Contoh struk' })).toBeVisible()
})

it('prints the receipt of a return by itself, and again from its page', async () => {
  const { printed, received } = setUpPrinter()
  await thermalPrinter.chooseNearby()
  const { user } = openSales('/sales/sale/return')
  await user.click(await screen.findByRole('button', { name: 'Tambah 4 · Merah' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await screen.findByRole('heading', { name: 'RT-2612-0001' })
  await waitFor(() => expect(printed()).toContain('Uang kembali          Rp 233.333'))
  expect(printed()).toContain('Dari struk: ST-2612-0001')
  expect(screen.getByRole('article', { name: 'Struk RT-2612-0001' })).toBeVisible()
  received.length = 0
  await user.click(screen.getByRole('button', { name: 'Cetak struk' }))
  await waitFor(() => expect(printed()).toContain('RT-2612-0001'), { timeout: 3_000 })
  await user.click(screen.getByRole('link', { name: 'Cara cetak lain' }))
  expect(await screen.findByRole('article', { name: 'Struk RT-2612-0001' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'RT-2612-0001' })).toHaveAttribute(
    'href',
    '/sales/returns/return',
  )
})

it('says when the return of a receipt does not exist', async () => {
  const { server } = openSales('/print/returns/gone')
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/get_sales_return': () => [[]],
  })
  expect(await screen.findByText('Data ini tidak ada')).toBeVisible()
})
