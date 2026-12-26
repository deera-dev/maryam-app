import { screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { openWorkOrders } from '../../../tests/fake-work-orders'

const shrunk = new Blob(['photo'], { type: 'image/jpeg' })

afterEach(() => vi.restoreAllMocks())

function answerPhotos() {
  const known = fetch
  const files: string[] = []
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: () => {},
    fillRect: () => {},
  } as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
    done(shrunk),
  )
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { pathname } = new URL(String(input))
    if (!pathname.startsWith('/storage/')) return known(input, init)
    if (init?.method !== 'POST') return { ok: true, blob: async () => shrunk } as Response
    files.push(pathname)
    return Response.json({ Id: 'file', Key: 'file' })
  })
  return files
}

it('prints what changes from the sample', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  const { user } = openWorkOrders('/print/work-orders/first')
  const sheet = await screen.findByRole('article', { name: 'W-004-WOL' })
  for (const text of [
    'ADA PERUBAHAN',
    'Lengan 2 cm lebih pendek',
    'Kancing dari gudang',
    'Belum ada foto sampel',
    'POLA-7',
    'Puring',
  ]) {
    expect(sheet).toHaveTextContent(text)
  }
  await user.click(screen.getByRole('button', { name: 'Cetak' }))
  expect(print).toHaveBeenCalledOnce()
})

it('prints the sample photo and says when nothing changes', async () => {
  const { user } = openWorkOrders('/', {
    order: {
      photo_path: 'sample/first/photo',
      change_note: null,
      note: null,
      pattern_code: null as never,
      combinations: [],
    },
  })
  answerPhotos()
  user.history.push('/print/work-orders/first')
  const sheet = await screen.findByRole('article', { name: 'W-004-WOL' })
  expect(sheet).toHaveTextContent('TIDAK ADA PERUBAHAN')
  expect(sheet).toHaveTextContent('Jahit persis seperti sampel.')
  expect(screen.getByRole('img', { name: 'Foto sampel' })).toBeVisible()
})

it('stores the sample photo while the order is being written', async () => {
  const { server, user } = openWorkOrders('/cutting/orders/first/edit')
  const files = answerPhotos()
  await user.upload(
    await screen.findByLabelText('Tambah foto sampel', { selector: 'input' }),
    new File(['photo'], 'sample.png', { type: 'image/png' }),
  )
  await user.click(await screen.findByRole('button', { name: 'Hapus foto' }))
  await user.upload(
    await screen.findByLabelText('Tambah foto sampel', { selector: 'input' }),
    new File(['photo'], 'sample.png', { type: 'image/png' }),
  )
  expect(await screen.findByRole('button', { name: 'Ganti foto' })).toBeVisible()
  expect(files).toHaveLength(4)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_work_order')).toMatchObject({
      photo_path: expect.stringMatching(/\/first\/[^/]+$/),
    }),
  )
})

it('goes to its own printer and offers a label', async () => {
  localStorage.setItem('maryam-printers', '{"work_order_card":"Printer WO"}')
  const { user } = openWorkOrders('/cutting/orders/first')
  expect(await screen.findByRole('button', { name: 'Cetak label' })).toBeVisible()
  user.history.push('/print/work-orders/first')
  expect(await screen.findByText('Langsung ke Printer WO, tanpa dialog.')).toBeVisible()
})
