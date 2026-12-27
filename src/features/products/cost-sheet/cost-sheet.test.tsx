import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCosts } from '../../../../tests/fake-costs'

const amounts = async () =>
  within(await screen.findByRole('table', { name: 'HPP per kode' }))

const costed = {
  id: 'first',
  code: 'W-001-WLF',
  period_label: null,
  fabric_name: 'Wolfis',
  known_cost: 60_000,
  typed: {},
  detailed: [],
  recorded: ['sewing'],
  without_supplies: false,
  without_finishing: false,
  is_missing: true,
}

it('fills the costs of many codes at once', async () => {
  const { server, user } = openCosts('/products/costs')
  server.state.answers['POST /rest/v1/rpc/get_cost_sheet'] = () => [
    [
      costed,
      { ...costed, id: 'second', code: 'W-002-WLF', known_cost: null, recorded: [] },
      {
        ...costed,
        id: 'third',
        code: 'W-003-WLF',
        detailed: ['lining'],
        is_missing: false,
      },
    ],
  ]
  server.state.answers['POST /rest/v1/rpc/save_cost_sheet'] = () => [null, 204]
  await user.click(await screen.findByRole('link', { name: 'Isi HPP banyak kode' }))
  await user.click((await amounts()).getByLabelText('Kode model, baris 1'))
  await user.paste(
    [
      'Kode\tHPP\tKain\tUpah jahit\tFinishing\tPuring\tAlat',
      'W-001-WLF\t65.000\t\t\t\t\t',
      'W-003-WLF\t\t\t9.000\t\t2.000\t',
      'W-002-WLF\t\t30.000\t9.000\t0\t1.500\ttidak',
      'W-001-WLF\t\t\t\t\t\ttidak',
    ].join('\n'),
  )
  expect(screen.getByText(/^Bagian ini diisi rinci/)).toBeVisible()
  expect(screen.getByText(/^Sudah ada catatannya/)).toBeVisible()
  expect(screen.getByText('Kode ini sudah ada di atas.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus baris 4' }))
  await user.click(screen.getByRole('button', { name: 'Hapus baris 2' }))
  expect(screen.getByText('2 kode diisi')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_cost_sheet')).toMatchObject({
      costs: [
        { product_model_id: 'first', known_cost: 65_000 },
        {
          product_model_id: 'second',
          typed: { fabric: 30_000, sewing: 9_000, finishing: 0, lining: 1_500 },
          without_supplies: true,
          without_finishing: true,
        },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/products/costs'))
})

it('lists the codes that are not complete yet', async () => {
  const { server, user } = openCosts('/products/costs')
  server.state.answers['POST /rest/v1/rpc/get_cost_sheet'] = () => [
    [costed, { ...costed, id: 'second', code: 'W-002-WLF', is_missing: false }],
  ]
  await user.click(await screen.findByRole('link', { name: 'Isi HPP banyak kode' }))
  await user.click(
    await screen.findByRole('button', { name: 'Tambah 1 kode yang belum lengkap' }),
  )
  expect((await amounts()).getByLabelText('Kode model, baris 1')).toHaveValue('W-001-WLF')
  expect(screen.getByLabelText('HPP per pcs, baris 1')).toHaveAttribute(
    'placeholder',
    '60.000',
  )
})

it('takes fabric and lining of many codes from the cutting book', async () => {
  const { server, user } = openCosts('/products/costs', {
    names: [{ part: 'lining', name: 'Asahi', price: 15_000, unit: 'yard' }],
  })
  server.state.answers['POST /rest/v1/rpc/get_cost_sheet'] = () => [
    [
      { ...costed, recorded: ['fabric'] },
      { ...costed, id: 'second', code: 'W-002-WLF', recorded: [] },
    ],
  ]
  server.state.answers['POST /rest/v1/rpc/save_cost_sheet'] = () => [null, 204]
  await user.click(await screen.findByRole('link', { name: 'Isi HPP banyak kode' }))
  const table = await screen.findByRole('table', { name: 'Kain dan puring' })
  const cloth = within(table)
  await user.click(cloth.getByLabelText('Kode model, baris 1'))
  await user.paste(
    [
      'Kode\tJenis\tNama kain\tTerpakai\tSatuan\tUntuk berapa baju\tHarga',
      'W-001-WLF\tFuring\tAsahi\t350\tcm\t4\t',
      'W-002-WLF\tKain\t\t14,5\t\t10\t20.000',
      'W-001-WLF\tKain\t\t1\t\t\t20.000',
    ].join('\n'),
  )
  expect(cloth.getByLabelText('Satuan, baris 1')).toHaveAccessibleDescription(
    /^Rp\s14.354 per baju$/,
  )
  expect(cloth.getByText(/^Sudah ada catatannya. Hapus baris ini/)).toBeVisible()
  await user.click(cloth.getByRole('button', { name: 'Hapus baris 3' }))
  await user.type((await amounts()).getByLabelText('Kode model, baris 1'), 'W-001-WLF')
  await user.type(screen.getByLabelText('Upah potong, baris 1'), '3000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_cost_sheet')).toMatchObject({
      costs: [
        {
          product_model_id: 'first',
          typed: { cutting: 3_000 },
          lines: [
            {
              part: 'lining',
              name: 'Asahi',
              quantity: 350,
              unit: 'centimeter',
              for_pieces: 4,
              unit_price: 15_000,
            },
          ],
        },
        {
          product_model_id: 'second',
          lines: [
            {
              part: 'fabric',
              name: 'Wolfis',
              quantity: 14.5,
              unit: 'yard',
              for_pieces: 10,
            },
          ],
        },
      ],
    }),
  )
})
