import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { watchDownloads } from '../../../tests/downloaded-file'
import { openCosts } from '../../../tests/fake-costs'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('lists the cost of every model', async () => {
  const { server, user } = openCosts('/products/costs')
  expect(await namesShown('HPP')).toEqual([
    expect.stringMatching(
      /^W-002-WLF10 pcs · 2 pcs rusak permanen · Rugi reject Rp\s23.750FinalRp\s123.450per pcs$/,
    ),
  ])
  expect(screen.getByRole('link', { name: /W-002-WLF/ })).toHaveAttribute(
    'href',
    '/products/first?tab=cost',
  )
  await user.click(screen.getByRole('button', { name: /^Filter/ }))
  await user.click(await screen.findByLabelText('Ada yang rusak'))
  await user.click(screen.getByLabelText('Final'))
  await user.click(screen.getByLabelText('Ada yang belum dicatat'))
  await waitFor(() =>
    expect(server.lastBody('list_product_costs')).toMatchObject({
      only_with_loss: true,
      only_statuses: ['final'],
      only_complete: false,
    }),
  )
})

it('compares every part of the cost in a table', async () => {
  localStorage.clear()
  openCosts('/products/costs')
  const { headings, rows } = await tableShown('HPP')
  expect(headings).toEqual([
    'Kode model',
    'Tanggal potong',
    'Kain',
    'Alat',
    'Upah potong',
    'Upah jahit',
    'Puring dan bordir',
    'Finishing',
    'Biaya tetap',
    'Rugi reject (Rp)',
    'HPP produksi (Rp)',
    'Masuk toko (Rp)',
  ])
  expect(rows[0]?.cells).toEqual([
    '1 Des 2026',
    '36.250',
    '60.000',
    '5.000',
    '7.500',
    '6.250',
    '3.750',
    '4.700',
    '23.750',
    '123.450',
    '124.450 sampai 125.750',
  ])
})

it('says which models are incomplete, and what is missing', async () => {
  openCosts('/products/costs', {
    row: {
      supply_cost: 0,
      production_cost: null,
      gaps: ['fabric', 'supply'],
      store_costs: [{ id: 'shop', name: 'Toko Satu', added: 2_300, unit_cost: null }],
    },
  })
  expect(await namesShown('HPP')).toEqual([
    expect.stringMatching(/Belum dicatat: Kain, AlatFinalRp\s123.450Belum lengkap$/),
  ])
})

it('downloads the costs', async () => {
  const downloads = watchDownloads()
  const { user } = openCosts('/products/costs')
  await user.click(await screen.findByRole('button', { name: 'Unduh' }))
  await expect.poll(() => downloads.files.length).toBe(1)
  expect(await downloads.lines()).toEqual([
    'Kode model;Periode;Tanggal potong;Status;Hasil potong;Masuk gudang;Barang rusak;Kain;Alat;Upah potong;Upah jahit;Puring dan bordir;Finishing;Total;Biaya tetap;HPP sejauh ini;HPP produksi;HPP masuk toko;Belum dicatat;Rugi reject',
    'W-002-WLF;;2026-12-01;Final;10;8;2;290000;480000;40000;60000;50000;30000;950000;4700;123450;123450;Toko Satu 125750, Toko Dua 124450;;23750',
  ])
})

it('keeps the costs closed without the permission', async () => {
  openCosts('/products/costs', { sees: false })
  expect(await screen.findByRole('heading', { name: 'HPP' })).toBeVisible()
  expect(screen.queryByRole('list', { name: 'HPP' })).not.toBeInTheDocument()
})

it('does not take costs from who may not see them', async () => {
  openCosts('/products/first/costs', { sees: false })
  expect(await screen.findByRole('heading', { name: 'Atur biaya model' })).toBeVisible()
  expect(screen.queryByLabelText('Puring')).not.toBeInTheDocument()
})

it('takes the lining and the embroidery of one model', async () => {
  const { server, user } = openCosts('/products/first/costs')
  await user.type(await screen.findByLabelText('Puring'), '5000')
  await user.click(screen.getByLabelText('Total sekali potong'))
  await user.click(screen.getByLabelText('Tidak pakai finishing'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_product_costs')).toMatchObject({
      product_model_id: 'first',
      basis: 'total',
      lining_cost: 5000,
      embroidery_cost: 0,
      without_supplies: false,
      without_finishing: true,
    }),
  )
  await waitFor(() => expect(user.history.location.href).toBe('/products/first?tab=cost'))
})

it('opens what was typed before', async () => {
  openCosts('/products/first/costs', {
    costs: {
      typed: {
        basis: 'total',
        lining_cost: 0,
        embroidery_cost: 7000,
        note: 'Dada',
        known_cost: 65_000,
        without_supplies: true,
        without_finishing: false,
      },
    },
  })
  expect(await screen.findByLabelText('Bordir')).toHaveValue('Rp 7.000')
  expect(screen.getByLabelText('Total sekali potong')).toBeChecked()
  expect(screen.getByLabelText(/^Catatan/)).toHaveValue('Dada')
  expect(screen.getByLabelText(/^HPP per pcs/)).toHaveValue('Rp 65.000')
  expect(screen.getByLabelText('Tidak pakai alat atau aksesoris')).toBeChecked()
  expect(screen.getByLabelText('Tidak pakai finishing')).not.toBeChecked()
})
