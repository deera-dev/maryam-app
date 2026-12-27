import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { modelId, openReport, reportRow } from '../../../tests/fake-report'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const workerId = '30000000-0000-4000-8000-000000000003'
const categoryId = '30000000-0000-4000-8000-000000000004'

const rowsOf = async (title: string) =>
  within((await screen.findAllByRole('list', { name: title })).at(-1) as HTMLElement)

it('shows where the pieces are now, without asking for a period', async () => {
  const { user, asked } = openReport('/reports/production', {
    stage: [
      reportRow('uncarded', { step: -1, pieces: 12, models: 2 }),
      reportRow('in_repair', { step: -4, pieces: 3, models: 1 }),
    ],
    position: [
      reportRow(
        modelId,
        { pieces: 3, in_repair: 3 },
        { name: 'W-001-WLF', record_id: modelId },
      ),
    ],
    day: [
      reportRow(
        '2026-12-24',
        { cut: 0, finished: 9, rejected: 1 },
        { day: '2026-12-24' },
      ),
    ],
  })
  const rows = await rowsOf('Laporan produksi')
  expect(await rows.findByRole('link', { name: /^Belum ada kartu/ })).toHaveTextContent(
    '2 kode',
  )
  expect(asked()).toMatchObject({ counted_by: 'stage', sort: 'step' })
  expect(asked()).not.toHaveProperty('from_day')
  expect(screen.queryByLabelText('Waktu')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Filter/ })).not.toBeInTheDocument()
  await user.click(rows.getByRole('link', { name: /^Diperbaiki/ }))
  expect(await screen.findByRole('link', { name: /W-001-WLF/ })).toHaveAttribute(
    'href',
    `/products/${modelId}`,
  )
  expect(asked()).toMatchObject({ counted_by: 'position', sort: 'in_repair' })
  await user.selectOptions(screen.getByLabelText('Dihitung per'), 'Hari')
  expect(await screen.findByRole('link', { name: /^24 Des 2026/ })).toBeVisible()
  expect(asked()).toMatchObject({ counted_by: 'day', from_day: '2026-12-01' })
})

it('goes from a payday to its slips, and from an advance to its book', async () => {
  const slip = { wage: 46_000, transferred: 42_000, unpaid: 42_000 }
  const { user, asked } = openReport('/reports/wages', {
    payday: [reportRow('2026-12-26', slip, { day: '2026-12-26', tag: 'unpaid' })],
    document: [
      reportRow(modelId, slip, { name: 'NT-1', day: '2026-12-26', record_id: modelId }),
    ],
    worker: [reportRow(workerId, slip, { name: '29 · Sari', record_id: workerId })],
    advance: [
      reportRow(workerId, { closing: 5_000 }, { name: '29 · Sari', record_id: workerId }),
    ],
  })
  expect(await screen.findByText(/^Yang dihitung nota upah/)).toBeVisible()
  await user.click(
    await (await rowsOf('Laporan upah')).findByRole('link', { name: /^26 Des 2026/ }),
  )
  expect(await screen.findByRole('link', { name: /^NT-1/ })).toHaveAttribute(
    'href',
    `/payroll/slips/${modelId}`,
  )
  expect(asked()).toMatchObject({ from_day: '2026-12-26', until_day: '2026-12-26' })
  await user.selectOptions(screen.getByLabelText('Dihitung per'), 'Kasbon')
  expect(await screen.findByRole('link', { name: /^29 · Sari/ })).toHaveAttribute(
    'href',
    `/cash-advances/${workerId}`,
  )
  await user.selectOptions(screen.getByLabelText('Dihitung per'), 'Pekerja')
  await waitFor(() => expect(asked()).toMatchObject({ counted_by: 'worker' }))
  await user.click(await screen.findByRole('link', { name: /^29 · Sari/ }))
  await waitFor(() => expect(asked()).toMatchObject({ of_id: workerId }))
})

it('counts bonuses and fines by their kind', async () => {
  const extras = {
    times: 2,
    wage_extras: 30_000,
    salary_extras: 100_000,
    extras: 130_000,
  }
  const { user, asked } = openReport('/reports/wages', {
    kind: [
      reportRow('overtime', extras, { name: 'Lembur', tag: 'addition' }),
      reportRow('none', { ...extras, extras: -5_000 }, { name: null, tag: 'deduction' }),
    ],
  })
  await user.selectOptions(
    await screen.findByLabelText('Dihitung per'),
    'Bonus dan denda',
  )
  const rows = await rowsOf('Laporan upah')
  expect(await rows.findByText('Lembur')).toBeVisible()
  expect(rows.getByText('Tambahan')).toBeVisible()
  expect(rows.getByText('Tanpa jenis')).toBeVisible()
  expect(asked()).toMatchObject({ counted_by: 'kind', sort: 'extras' })
})

const cash = {
  category: [
    reportRow(
      categoryId,
      { money_in: 0, money_out: 50_000, net: -50_000, expenses: 50_000 },
      { name: 'Listrik', tag: 'expense', record_id: categoryId },
    ),
  ],
  document: [
    reportRow(
      'a',
      { net: -50_000 },
      { name: 'KU-1', record_kind: 'cash_entry', record_id: 'a' },
    ),
    reportRow('b', { net: 1 }, { name: 'ST-1', record_kind: 'sale', record_id: 'b' }),
    reportRow(
      'c',
      { net: 2 },
      { name: 'New', record_kind: 'unheard_of', record_id: 'c' },
    ),
  ],
}

it('opens a money category down to where each amount came from', async () => {
  const { user, asked } = openReport('/reports/cash', cash)
  const category = await screen.findByRole('link', { name: /^Listrik/ })
  expect(category).toHaveTextContent('Biaya usaha')
  await user.click(category)
  expect(await screen.findByRole('link', { name: /^KU-1/ })).toHaveAttribute(
    'href',
    '/finance/entries/a',
  )
  expect(screen.getByRole('link', { name: /^ST-1/ })).toHaveAttribute('href', '/sales/b')
  expect(screen.queryByRole('link', { name: /^New/ })).not.toBeInTheDocument()
  expect(asked()).toMatchObject({ counted_by: 'document', of_id: categoryId })
})

it('puts the running costs first when the profit report asks for them', async () => {
  const { asked } = openReport('/reports/cash?by=category&sort=expenses', cash)
  expect(
    await screen.findByRole('button', { name: 'Urutkan: Biaya usaha terbesar' }),
  ).toBeVisible()
  expect(asked()).toMatchObject({ counted_by: 'category', sort: 'expenses' })
})

it('is closed to an admin', async () => {
  openReport('/reports/cash', cash, { roles: ['admin'] })
  expect(await screen.findByText(/^Belum ada izin untuk ini/)).toBeVisible()
})

it('says that salaries are left out', async () => {
  const [row] = cash.category
  if (!row) throw new Error('no row')
  openReport(
    '/reports/cash',
    { category: [{ ...row, amounts: { ...row.amounts, without_salaries: 1 } }] },
    { roles: ['finance'] },
  )
  expect(await screen.findByText(/^Gaji karyawan dan kasbon staf/)).toBeVisible()
})
