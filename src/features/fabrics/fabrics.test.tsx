import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { priced } from '../../../tests/fabric-price'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const wolfis = () => ({
  id: 'wolfis',
  name: 'Wolfis',
  vendor_code: 'MJF 256',
  short_code: 'WLF',
  unit: 'yard',
  supplier_id: 'cotton',
  fabric_type_id: 'plain',
  type_name: 'Polos',
  supplier_name: 'Toko Kain',
  colors: [
    { name: '1 Hitam', remaining: 15.5, ...priced(20_000, 21_500) },
    { name: '3 Navy', remaining: 0, ...priced(9_000) },
  ],
  remaining: 15.5,
  last_price: 20_000,
  unused_capital: null as number | null,
  last_purchased_on: '2026-12-20',
  archived_at: null as string | null,
  fabric_colorways: [
    { id: 'w1', code: '1', color_id: 'black', archived_at: null },
    { id: 'w2', code: '2', color_id: 'white', archived_at: 'x' },
  ],
})

function open(path: string, role: StaffRole = 'fabric_warehouse') {
  const server = fakeMasters('fabrics', [wolfis()], { roles: [role] })
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'POST /rest/v1/rpc/suggest_short_code': () => ['LNN'],
    'POST /rest/v1/rpc/get_fabric_stock': () => [
      [
        {
          colorway_id: 'w1',
          code: '1',
          color_name: 'Hitam',
          remaining: 15.5,
          ...priced(20_000, 21_500),
          is_unpriced: true,
        },
        {
          colorway_id: 'w2',
          code: '2',
          color_name: 'Putih',
          remaining: 0,
          ...priced(null),
          archived_at: 'x',
        },
        {
          colorway_id: 'w3',
          code: null,
          color_name: 'Belum dicatat',
          remaining: 0,
          ...priced(null),
        },
      ].map((row) => ({ archived_at: null, ...row })),
    ],
    'POST /rest/v1/rpc/get_fabric_capital': () => [[]],
  })
  return { server, user: openApp(path) }
}

it('lists fabrics with what is left, and narrows them', async () => {
  const { server, user } = open('/')
  const [link] = await screen.findAllByRole('link', { name: 'Bahan' })
  if (link) await user.click(link)
  expect(await namesShown('Bahan')).toEqual([
    'WLFMJF 256 WolfisRp 20.000 sampai Rp 21.500 per yard15,5yard',
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Hitam' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Habis' }))
  await waitFor(() =>
    expect(server.lastBody('list_fabrics')).toMatchObject({
      only_color_ids: ['black'],
      only_stock: ['used_up'],
      only_units: [],
    }),
  )
  expect(sheet.queryByText('Toko Lama')).not.toBeInTheDocument()
})

it('keeps what is left and what came in one tap apart', async () => {
  const { server, user } = open('/fabrics')
  server.state.answers['POST /rest/v1/rpc/list_fabric_lots'] = () => [[]]
  expect(await namesShown('Bahan')).toHaveLength(1)
  expect(screen.getAllByRole('link', { name: 'Terima bahan' })).toHaveLength(1)
  expect(screen.getByRole('link', { name: 'Tambah bahan' })).toBeVisible()
  const tabs = within(screen.getByRole('navigation', { name: 'Isi menu Bahan & alat' }))
  await user.click(tabs.getByRole('link', { name: 'Bahan masuk' }))
  expect(await screen.findByText('Belum ada bahan masuk.')).toBeVisible()
  expect(screen.getByRole('heading', { level: 1, name: 'Bahan masuk' })).toBeVisible()
  expect(user.history.location.pathname).toBe('/fabrics/lots')
})

it('adds a fabric with its colors and suggests a short code', async () => {
  const { server, user } = open('/fabrics/new')
  await user.type(await screen.findByLabelText('Nama bahan'), 'Linen')
  await user.tab()
  await waitFor(() => expect(screen.getByLabelText('Singkatan')).toHaveValue('LNN'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Pilih warnanya. Isi minimal satu.')).toBeVisible()
  expect(screen.getByLabelText('Supplier')).toHaveAccessibleDescription('Pilih dulu.')

  await user.selectOptions(screen.getByLabelText('Supplier'), 'Toko Kain')
  await user.selectOptions(screen.getByLabelText('Jenis bahan'), 'Polos')
  await user.clear(screen.getByLabelText('Singkatan'))
  await user.type(screen.getByLabelText('Singkatan'), 'lin')
  await user.selectOptions(screen.getByLabelText('Warna'), 'Hitam')
  await user.click(screen.getByRole('button', { name: 'Tambah warna' }))
  await user.type(screen.getAllByLabelText('Nomor')[1] as HTMLElement, '7')
  await user.click(screen.getByRole('button', { name: 'Hapus warna 2' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_fabric')).toMatchObject({
      name: 'Linen',
      short_code: 'LIN',
      supplier_id: 'cotton',
      unit: 'yard',
      colorways: [{ code: '', color_id: 'black', archived: false }],
    }),
  )
  expect(await namesShown('Bahan')).toHaveLength(1)
})

it.each([
  ['fabrics_short_code_key', 'Singkatan', /Singkatan ini sudah dipakai/],
  ['fabrics_vendor_code_key', 'Kode dari supplier (boleh kosong)', /Kode ini sudah ada/],
])('says which part is taken: %s', async (constraint, field, text) => {
  const { server, user } = open('/fabrics/wolfis')
  server.refuseWith([{ code: '23505', message: `violates "${constraint}"` }, 409])
  await user.click(await screen.findByRole('tab', { name: 'Isi' }))
  await user.type(await screen.findByLabelText('Nama bahan'), ' baru')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(screen.getByLabelText(field)).toHaveAccessibleDescription(text),
  )
})

it('shows what is left per color, and archives a saved color', async () => {
  const { server, user } = open('/fabrics/wolfis')
  expect(await namesShown('Sisa')).toEqual([
    '1 · HitamRp 20.000 sampai Rp 21.500 per yard · Harga belum diisi15,5 yard',
  ])
  expect(screen.queryByText('Modal bahan')).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: 'Isi' }))
  await user.click(await screen.findByRole('button', { name: 'Pulihkan' }))
  await user.click(screen.getByRole('button', { name: 'Arsipkan warna 1' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_fabric')).toMatchObject({
      fabric_id: 'wolfis',
      colorways: [
        { id: 'w1', archived: true },
        { id: 'w2', archived: false },
      ],
    }),
  )
})

it('shows the capital to who may see it, and no form to finance', async () => {
  const { server } = open('/fabrics/wolfis', 'finance')
  server.state.answers['POST /rest/v1/rpc/get_fabric_capital'] = () => [
    [{ total: 310_000, used: 0, unused: 310_000 }],
  ]
  const capital = within(await screen.findByRole('region', { name: 'Modal bahan' }))
  expect(capital.getAllByText('Rp 310.000')).toHaveLength(2)
  expect(screen.queryByRole('tab', { name: 'Isi' })).not.toBeInTheDocument()
})
