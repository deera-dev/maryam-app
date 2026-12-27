import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openCosts } from '../../../../tests/fake-costs'

const costed = {
  id: 'first',
  code: 'W-001-WLF',
  period_label: null,
  fabric_name: 'Wolfis',
  is_total: false,
  known_cost: 60_000,
  lining_cost: 0,
  embroidery_cost: 0,
  without_supplies: false,
  without_finishing: false,
  is_missing: true,
}

it('fills the costs of many codes at once', async () => {
  const { server, user } = openCosts('/products/costs')
  server.state.answers['POST /rest/v1/rpc/get_cost_sheet'] = () => [
    [
      costed,
      { ...costed, id: 'second', code: 'W-002-WLF', known_cost: null },
      { ...costed, id: 'third', code: 'W-003-WLF', is_total: true, is_missing: false },
    ],
  ]
  server.state.answers['POST /rest/v1/rpc/save_cost_sheet'] = () => [null, 204]
  await user.click(await screen.findByRole('link', { name: 'Isi HPP banyak kode' }))
  await user.click(await screen.findByLabelText('Kode model, baris 1'))
  await user.paste(
    [
      'Kode\tHPP\tPuring\tBordir\tAlat\tFinishing',
      'W-001-WLF\t65.000\t\t\t\t',
      'W-003-WLF\t\t2.000\t\t\t',
      'W-002-WLF\t\t1.500\t0\ttidak\tTidak pakai',
      'W-001-WLF\t\t\t\t\ttidak',
    ].join('\n'),
  )
  expect(screen.getByText(/diisi total sekali potong/)).toBeVisible()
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
          lining_cost: 1_500,
          embroidery_cost: 0,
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
  expect(screen.getByLabelText('Kode model, baris 1')).toHaveValue('W-001-WLF')
  expect(screen.getByLabelText('HPP per pcs, baris 1')).toHaveAttribute(
    'placeholder',
    '60.000',
  )
})
