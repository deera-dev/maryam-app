import { screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'
import { matchPhotos } from './match-photos'

const names = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
]
const orders = names.map((name, place) => ({
  work_order_id: `order-${place + 1}`,
  code: `W-00${place + 1}-WOL`,
  file_name: `${name}.jpg`,
}))
const photo = (name: string) => new File(['photo'], name, { type: 'image/jpeg' })

afterEach(() => vi.restoreAllMocks())

function openPage() {
  const server = fakeSupabase({ brands: [sampleBrand({ is_owner: true })] })
  server.keepSignedIn()
  const state = { missing: orders, refused: ['order-2'] }
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/list_missing_sample_photos': () => [state.missing],
    'POST /rest/v1/rpc/add_old_sample_photo': ({
      work_order_id,
    }: {
      work_order_id: string
    }) => {
      if (state.refused.includes(work_order_id)) {
        return [{ code: 'PD001', message: 'The photo was not stored completely' }, 400]
      }
      state.missing = state.missing.filter(
        (order) => order.work_order_id !== work_order_id,
      )
      return [null, 204]
    },
  })
  const known = fetch
  const stored: string[] = []
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: () => {},
    fillRect: () => {},
  } as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
    done(new Blob(['photo'], { type: 'image/jpeg' })),
  )
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { pathname } = new URL(String(input))
    if (!pathname.startsWith('/storage/')) return known(input, init)
    stored.push(pathname)
    return Response.json({ Id: 'file', Key: 'file' })
  })
  return { state, stored, user: openApp('/settings/doubleco') }
}

it('finds the photo of a work order by its name, also in a copy', () => {
  const files = [
    photo('.DS_Store'),
    photo(`${names[0]} (1).JPG`),
    photo(`${names[1]?.toUpperCase()}.jpeg`),
    photo('Other.png'),
  ]
  const { matched, unmatched } = matchPhotos(
    [...orders, { work_order_id: 'order-4', code: 'W-004-WOL', file_name: 'other.png' }],
    files,
  )
  expect(matched.map(({ order, file }) => [order.code, file.name])).toEqual([
    ['W-001-WOL', files[1]?.name],
    ['W-002-WOL', files[2]?.name],
    ['W-004-WOL', 'Other.png'],
  ])
  expect(unmatched).toEqual([orders[2]])
})

it('adds every photo of a folder, and only repeats what failed', async () => {
  const { state, stored, user } = openPage()
  const folder = await screen.findByLabelText('Pilih folder foto', { selector: 'input' })
  expect(screen.getByText(/3 WO lama belum ada fotonya/)).toBeVisible()

  await user.upload(folder, [photo('holiday.jpg')])
  expect(await screen.findByText(/Tidak ada foto yang cocok/)).toBeVisible()

  await user.upload(folder, [photo(`${names[0]}.jpg`), photo(`${names[1]}.jpg`)])
  expect(
    await screen.findByText(
      '2 foto cocok dengan WO-nya. 1 WO belum ketemu fotonya: W-003-WOL',
    ),
  ).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Masukkan 2 foto' }))
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(stored).toHaveLength(4)
  expect(stored[0]).toMatch(/\/product-photos\/[^/]+\/order-\d\/[^/]+\/large.jpg$/)

  state.refused = []
  await user.click(await screen.findByRole('button', { name: 'Coba lagi 1 foto' }))
  expect(await screen.findByText('1 foto sudah masuk ke WO dan produknya.')).toBeVisible()
  expect(screen.getByText(/1 WO lama belum ada fotonya/)).toBeVisible()

  await user.upload(folder, [photo(`${names[2]}.jpg`)])
  await user.click(await screen.findByRole('button', { name: 'Masukkan 1 foto' }))
  await waitFor(() => expect(screen.queryByText(/belum ada fotonya/)).toBeNull())
  expect(screen.getByText('1 foto sudah masuk ke WO dan produknya.')).toBeVisible()
})
