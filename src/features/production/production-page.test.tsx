import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openProduction } from '../../../tests/fake-production'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

const chip = (name: RegExp) => screen.findByRole('button', { name })

it('shows where every code is and what comes next', async () => {
  openProduction('/production', 'sewing')
  expect(await namesShown('Semua kode')).toEqual([
    'W-001-WLF100 pcs belum ada kartuBerikutnya: Bikin kartu jahit',
    'W-002-WLF20 pcs belum ada kartu · 40 pcs di finishingBerikutnya: Bikin kartu jahit',
    'W-003-WLF60 pcs di finishingBerikutnya: Serahkan ke gudang',
    'W-004-WLF1.200 pcs di tokoSiap dijual',
  ])
  expect(screen.getByRole('link', { name: /^W-001-WLF/ })).toHaveAttribute(
    'href',
    '/products/cut',
  )
  const stages = within(screen.getByRole('group', { name: 'Tahap' }))
  expect(stages.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
    'Semua',
    'Belum ada kartu2',
    'Di finishing2',
    'Di toko1',
  ])
})

it('makes the cards of several codes in one go', async () => {
  const { server, user } = openProduction('/production', 'sewing')
  await screen.findByText('W-001-WLF')
  expect(screen.queryByRole('checkbox', { name: /W-003/ })).not.toBeInTheDocument()
  await user.click(await chip(/^Belum ada kartu/))
  await waitFor(() =>
    expect(server.lastBody('list_production_models')).toMatchObject({
      only_stages: ['uncarded'],
    }),
  )
  await user.click(await screen.findByRole('button', { name: 'Pilih semua, 2 kode' }))
  expect(screen.getByText('120 pcs belum ada kartu')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Bikin kartu jahit' })).toHaveAttribute(
    'href',
    '/sewing/cards/new?models=cut%2Csplit',
  )
  await user.click(screen.getByRole('button', { name: 'Batal pilih semua' }))
  expect(
    screen.queryByRole('link', { name: 'Bikin kartu jahit' }),
  ).not.toBeInTheDocument()
})

it('offers a step only to who does that work', async () => {
  const { user } = openProduction('/production', 'finishing')
  await user.click(await screen.findByRole('checkbox', { name: 'Pilih W-002-WLF' }))
  await user.click(screen.getByRole('checkbox', { name: 'Pilih W-003-WLF' }))
  expect(screen.queryByRole('checkbox', { name: /W-001/ })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Serahkan ke gudang' })).toHaveAttribute(
    'href',
    '/finishing/batches/new?models=split%2Cdone',
  )
  await user.click(screen.getByRole('checkbox', { name: 'Pilih W-002-WLF' }))
  expect(
    screen.getByText('60 pcs di finishing', { selector: '[role=status] *' }),
  ).toBeVisible()
})

it('does not mix codes that share no stage', async () => {
  const { user } = openProduction('/production', 'admin')
  await user.click(await screen.findByRole('checkbox', { name: 'Pilih W-001-WLF' }))
  await user.click(screen.getByRole('checkbox', { name: 'Pilih W-003-WLF' }))
  expect(screen.getByText('Tahapnya beda-beda')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batal pilih' }))
  expect(screen.queryByText('Tahapnya beda-beda')).not.toBeInTheDocument()
})

it('only reads for who has no step to do', async () => {
  openProduction('/production?status=at_finishing', 'cutting')
  await screen.findByText('W-003-WLF')
  expect(screen.queryByText('W-001-WLF')).not.toBeInTheDocument()
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  expect(await chip(/^Di finishing/)).toHaveAttribute('aria-pressed', 'true')
})

it('compares the stages in a table, where codes can be picked too', async () => {
  const { user } = openProduction('/production', 'finishing')
  await screen.findByText('W-001-WLF')
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const { headings, rows } = await tableShown('Semua kode')
  expect(headings).toEqual([
    'Kode model',
    'Tanggal potong',
    'Belum ada kartu',
    'Di finishing',
    'Di toko',
    'Berikutnya',
  ])
  expect(rows[1]?.cells).toEqual(['20 Des 2026', '20', '40', '-', 'Serahkan ke gudang'])
  await user.click(screen.getByRole('checkbox', { name: 'Pilih W-003-WLF' }))
  expect(screen.getByRole('link', { name: 'Serahkan ke gudang' })).toBeVisible()
})

it('stays closed for the cashier', async () => {
  openProduction('/production', 'cashier')
  expect(await screen.findByText(/^Belum ada izin/)).toBeVisible()
})
