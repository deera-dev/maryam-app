import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { fakeQz } from '../../../tests/fake-qz'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'

const qz = vi.hoisted(() => ({ current: undefined as unknown }))
vi.mock('qz-tray', () => qz.current as object)
vi.mock('@/shared/print/sheet-pdf', () => ({
  sheetsToPdf: async (sheets: HTMLElement[], _: unknown, shift: object) =>
    `${sheets.length} ${JSON.stringify(shift)}`,
}))

const { state, print, module } = fakeQz(['Printer kartu', 'Printer A4'])
qz.current = module

beforeEach(() => {
  Object.assign(state, { isRunning: true, isConnected: false })
  print.mockClear()
})

function open(path: string, role: StaffRole = 'sewing') {
  const saved = [{ paper: 'sewing_card', top_mm: -1, left_mm: 0 }]
  const server = fakeSupabase({
    brands: [sampleBrand({ roles: [role] })],
    answers: {
      'GET /rest/v1/print_offsets': () => [saved],
      'POST /rest/v1/rpc/save_print_offset': ({
        top_mm,
        left_mm,
      }: {
        top_mm: number
        left_mm: number
      }) => {
        Object.assign(saved[0] ?? {}, { top_mm, left_mm })
        return [null, 204]
      },
      'POST /functions/v1/sign-print': ({ step }: { step: string }) => [
        step === 'sign' ? { signature: 'signed' } : { certificate: 'known' },
      ],
    } as never,
  })
  server.keepSignedIn()
  return { server, user: openApp(path) }
}

it('sends the test page to the chosen printer, shifted as on the screen', async () => {
  const { user } = open('/settings/printing')
  await user.click(await screen.findByRole('button', { name: 'Cari printer' }))
  expect(await screen.findByText('Ketemu 2 printer.')).toBeVisible()
  await user.selectOptions(
    screen.getByLabelText('Kartu jahit, 6 × 10 cm'),
    'Printer kartu',
  )
  await user.click(screen.getByRole('link', { name: 'Atur geseran' }))
  await user.click(await screen.findByRole('button', { name: 'Naik' }))
  await user.click(screen.getByRole('button', { name: 'Kanan' }))
  expect(screen.getByText('Digeser 1,5 mm ke atas, 0,5 mm ke kanan')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Cetak halaman uji' }))

  expect(await screen.findByText('Dikirim ke Printer kartu')).toBeVisible()
  expect(print).toHaveBeenCalledWith(
    expect.objectContaining({
      printer: 'Printer kartu',
      size: { width: 60, height: 100, custom: true },
      margins: 0,
    }),
    [expect.objectContaining({ data: '1 {"top":-1.5,"left":0.5}', format: 'pdf' })],
  )
})

it('keeps the shift for everyone', async () => {
  const { server, user } = open('/print/shift')
  expect(await screen.findByText('Digeser 1 mm ke atas')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Simpan geseran' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Turun' }))
  await user.click(screen.getByRole('button', { name: 'Turun' }))
  await user.click(screen.getByRole('button', { name: 'Kiri' }))
  await user.click(screen.getByRole('button', { name: 'Simpan geseran' }))
  expect(await screen.findByText('Geseran disimpan')).toBeVisible()
  expect(server.sent('/rest/v1/rpc/save_print_offset').at(-1)?.body).toMatchObject({
    paper: 'sewing_card',
    top_mm: 0,
    left_mm: -0.5,
  })
  await user.click(screen.getByRole('radio', { name: 'THP' }))
  expect(screen.getByText('Belum digeser')).toBeVisible()
  expect(screen.getByText('240 × 277 mm')).toBeInTheDocument()
})

it('has the requests signed by the server', async () => {
  const { server, user } = open('/settings/printing', 'finance')
  await user.click(await screen.findByRole('button', { name: 'Cari printer' }))
  expect(await screen.findByText('Ketemu 2 printer.')).toBeVisible()
  expect(await new Promise((resolve) => state.readCertificate?.(resolve))).toBe('known')
  expect(await new Promise((resolve) => state.signRequest?.('job')(resolve))).toBe(
    'signed',
  )
  expect(server.sent('/functions/v1/sign-print').at(-1)?.body).toEqual({
    step: 'sign',
    data: 'job',
  })
  expect(screen.queryByRole('link', { name: 'Atur geseran' })).not.toBeInTheDocument()
})

it('says so when QZ Tray is not running', async () => {
  state.isRunning = false
  const { user } = open('/settings/printing')
  await user.click(await screen.findByRole('button', { name: 'Cari printer' }))
  expect(await screen.findByText(/QZ Tray tidak menjawab/)).toBeVisible()
  expect(screen.queryByLabelText('Kartu jahit, 6 × 10 cm')).not.toBeInTheDocument()
})

it('falls back to the print dialog when the printer cannot be reached', async () => {
  localStorage.setItem('maryam-printers', '{"sewing_card":"Printer kartu"}')
  state.isRunning = false
  const dialog = vi.spyOn(window, 'print').mockImplementation(() => {})
  const { user } = open('/print/shift')
  await user.click(await screen.findByRole('button', { name: 'Cetak halaman uji' }))
  await waitFor(() => expect(dialog).toHaveBeenCalledOnce())
  expect(await screen.findByText(/Cetak langsungnya gagal/)).toBeVisible()
  dialog.mockRestore()
})
