import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openProducts } from '../../../tests/fake-products'

const shrunk = new Blob(['smaller'], { type: 'image/jpeg' })
const close = vi.fn()

beforeEach(() => {
  vi.stubGlobal('createImageBitmap', async (file: File) => {
    if (file.type === 'image/heic') throw new Error('The source image cannot be decoded')
    return { width: 3000, height: 4000, close }
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: vi.fn(),
    drawImage: vi.fn(),
  } as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
    done(shrunk),
  )
})
afterEach(() => vi.restoreAllMocks())

function acceptFiles(server: ReturnType<typeof openProducts>['server']) {
  const bucket = '/storage/v1/object/product-photos/'
  const known = fetch
  const files: string[] = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { pathname } = new URL(String(input))
    if (!pathname.startsWith('/storage/')) return known(input, init)
    if (init?.method !== 'POST') return { ok: true, blob: async () => shrunk } as Response
    files.push(pathname.slice(bucket.length))
    return Response.json({ Id: 'file', Key: 'file' })
  })
  return { files, server }
}

it('shows every product as a tile with its sizes, price and stock per place', async () => {
  const { server, user } = openProducts('/')
  acceptFiles(server)
  const [link] = await screen.findAllByRole('link', { name: 'Produk' })
  if (link) await user.click(link)
  expect(await namesShown('Produk')).toEqual([
    'W-002-WLF9 pcsMidi · Jumbomulai Rp 250.000Gudang barang jadi 7Toko 1 2',
    'W-002-WLF · 25Belum masuk stokMidi',
    expect.stringMatching(/^W-001-WLF/),
  ])
  expect(await screen.findByRole('img', { name: 'W-002-WLF' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  for (const name of ['Belum masuk stok', 'Toko 1', 'Midi', 'Hitam', 'Foto', 'Wawan']) {
    await user.click(await sheet.findByRole('checkbox', { name }))
  }
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await waitFor(() =>
    expect(server.lastBody('list_products')).toMatchObject({
      only_levels: ['not_stocked'],
      only_location_ids: ['store'],
      only_size_ids: ['midi'],
      only_color_ids: ['black'],
      only_gaps: ['photo'],
      only_cutter_ids: ['wawan'],
      cut_from: '2026-12-01',
    }),
  )
})

it('shows the cutter products without their stock', async () => {
  const { user } = openProducts('/products', 'cutting')
  const [tile] = await namesShown('Produk')
  expect(tile).toContain('1.200 pcs dipotong')
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  expect(sheet.getByRole('checkbox', { name: 'Midi' })).toBeInTheDocument()
  expect(sheet.queryByRole('checkbox', { name: 'Habis' })).not.toBeInTheDocument()
  expect(sheet.queryByRole('checkbox', { name: 'Toko 1' })).not.toBeInTheDocument()
})

it('opens a product with its stock per color and where it went', async () => {
  const { server, user } = openProducts('/products/first', 'distribution')
  expect(await screen.findByRole('heading', { name: 'W-002-WLF' })).toBeVisible()
  expect(screen.getByText('Rp 250.000')).toBeVisible()
  expect(screen.getByText('Belum diisi')).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Ubah harga' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: 'Stok' }))
  const place = within(await screen.findByRole('region', { name: 'Gudang barang jadi' }))
  expect(place.getByText('9 pcs · 3 seri lengkap')).toBeVisible()
  expect(await namesShown('Midi')).toEqual(['1 · Hitam5', '2 · PutihKurang3'])
  expect(screen.getByText('4 pcs sedang dikirim')).toBeVisible()
  expect((await namesShown('Keluar masuk stok'))[0]).toContain(
    'Stok awal, Gudang barang jadi',
  )
  expect(server.lastBody('list_stock_movements')).toMatchObject({
    only_product_model_id: 'first',
  })
  expect(screen.queryByRole('tab', { name: 'Potongan' })).not.toBeInTheDocument()
})

it.each(['/stock', '/models'])(
  'leads the old address %s to the products',
  async (path) => {
    const { user } = openProducts(path)
    expect(await screen.findByRole('heading', { name: 'Produk' })).toBeVisible()
    expect(user.history.location.pathname).toBe('/products')
  },
)

it.each(['/stock/models/first', '/models/first'])(
  'and %s to the product',
  async (path) => {
    const { user } = openProducts(path)
    expect(await screen.findByRole('heading', { name: 'W-002-WLF' })).toBeVisible()
    expect(user.history.location.pathname).toBe('/products/first')
  },
)

it('says when a product does not exist', async () => {
  const { server } = openProducts('/products/first')
  server.state.answers['POST /rest/v1/rpc/get_product'] = () => [[]]
  expect(await screen.findByText('Data ini tidak ada')).toBeVisible()
})

it('keeps the products away from who does not work with them', async () => {
  openProducts('/products', 'sewing')
  expect(await screen.findByText(/Belum ada izin/)).toBeVisible()
})

it('replaces a photo with two smaller ones, or takes it away', async () => {
  const { server, user } = openProducts('/products/first')
  const { files } = acceptFiles(server)
  await user.click(await screen.findByRole('button', { name: 'Lihat foto W-002-WLF' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'W-002-WLF' }))
  await user.upload(
    sheet.getByLabelText('Ganti foto', { selector: 'input' }),
    new File(['photo'], 'gown.png', { type: 'image/png' }),
  )
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  const { photo_id } = server.lastBody('set_product_photo') as { photo_id: string }
  expect(files.map((file) => file.split('/').slice(1).join('/'))).toEqual([
    `first/${photo_id}/large.jpg`,
    `first/${photo_id}/small.jpg`,
  ])
  expect(close).toHaveBeenCalled()

  await user.click(await screen.findByRole('button', { name: 'Lihat foto W-002-WLF' }))
  await user.click(await screen.findByRole('button', { name: 'Lepas foto' }))
  expect(await screen.findByRole('button', { name: 'Tambah foto' })).toBeVisible()
  await user.upload(
    screen.getByLabelText('Tambah foto', { selector: 'input' }),
    new File(['photo'], 'gown.heic', { type: 'image/heic' }),
  )
  expect(await screen.findByText(/Foto ini tidak bisa dibuka/)).toBeVisible()
})

it('sets a price per size, and may leave one empty', async () => {
  const { server, user } = openProducts('/products/first')
  await user.click(await screen.findByRole('link', { name: 'Ubah harga' }))
  const jumbo = await screen.findByLabelText('Jumbo')
  expect(screen.getByLabelText('Midi')).toHaveValue('Rp 250.000')
  await user.clear(screen.getByLabelText('Midi'))
  await user.type(jumbo, '275000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Rp 275.000')).toBeVisible()
  expect(user.history.location.pathname).toBe('/products/first')
  expect(server.lastBody('save_product_prices')).toMatchObject({
    product_model_id: 'first',
    prices: [
      { size_id: 'midi', price: null },
      { size_id: 'jumbo', price: 275_000 },
    ],
  })
})

it('asks for the permission before a price can change', async () => {
  openProducts('/products/first/prices', 'cashier')
  expect(await screen.findByText(/Belum ada izin/)).toBeVisible()
  expect(screen.queryByLabelText('Midi')).not.toBeInTheDocument()
})
