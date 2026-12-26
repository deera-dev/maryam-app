import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'
import { readExport } from './read-export'

const names =
  'tailors cmt_vendors wage_rates payroll_periods payroll_lines payroll_additions cash_advance_entries deduction_proposals sewing_cards inspections work_orders work_order_items work_order_sizes patterns fabrics cutters sizes'.split(
    ' ',
  )
const tables = names.map((table_name) => ({
  table_name,
  row_count: table_name === 'tailors' ? 1 : 0,
  data: table_name === 'tailors' ? [{ code: '29', name: 'Dodi, "Contoh"\nBaris' }] : null,
}))
const asCsv = [
  'table_name,row_count,data',
  ...tables.map(
    ({ table_name, row_count, data }) =>
      `${table_name},${row_count},${data ? `"${JSON.stringify(data).replaceAll('"', '""')}"` : ''}`,
  ),
].join('\r\n')

function openPage(problems: { kind: string; name: string }[] = []) {
  const server = fakeSupabase({ brands: [sampleBrand({ is_owner: true })] })
  server.keepSignedIn()
  const state = { problems }
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/move_doubleco': () => [
      {
        problems: state.problems,
        moved: {
          workers: 1,
          models: 2,
          work_orders: 8,
          uncut_orders: 3,
          cards: 1087,
          cards_at_sewers: 4,
          slips: 5,
          adjustments: 6,
          cash_advances: 7,
        },
        left_behind: {
          cancelled_orders: 0,
          cancelled_cards: 0,
          inspections: 0,
          undecided_deductions: 0,
        },
      },
    ],
  })
  const lastMove = () => server.sent('/rest/v1/rpc/move_doubleco').at(-1)?.body
  return { lastMove, state, user: openApp('/settings/doubleco') }
}

const file = (content: string) => new File([content], 'contoh.csv', { type: 'text/csv' })

it('reads the same tables from CSV and JSON', () => {
  const data = readExport(asCsv)
  expect(data.tailors).toEqual([{ code: '29', name: 'Dodi, "Contoh"\nBaris' }])
  expect(data.sizes).toEqual([])
  expect(readExport(JSON.stringify(tables))).toEqual(data)
})

it('checks the file first, and keeps it on a second press', async () => {
  const { lastMove, user } = openPage()
  await user.upload(await screen.findByLabelText('File dari Doubleco'), file(asCsv))
  await user.click(await screen.findByRole('button', { name: 'Cek dulu' }))
  expect(await screen.findByText(/sama dengan di Doubleco/)).toBeVisible()
  expect(screen.getByText('1.087')).toBeVisible()
  expect(lastMove()).toMatchObject({
    keep: false,
    data: { tailors: [{ code: '29' }] },
  })
  await user.click(screen.getByRole('button', { name: 'Pindahkan sekarang' }))
  expect(await screen.findByText('Data Doubleco sudah masuk')).toBeVisible()
  expect(lastMove()).toMatchObject({ keep: true })
  expect(screen.queryByRole('button', { name: 'Pindahkan sekarang' })).toBeNull()
})

it('names what stands in the way', async () => {
  const taken = Array.from({ length: 14 }, (_, place) => ({
    kind: 'worker_code_taken',
    name: `K${place + 1}`,
  }))
  const { state, user } = openPage(taken)
  await user.upload(await screen.findByLabelText('File dari Doubleco'), file(asCsv))
  await user.click(await screen.findByRole('button', { name: 'Cek dulu' }))
  const found = within(
    await screen.findByRole('region', { name: 'Belum bisa dipindahkan' }),
  )
  expect(found.getByText('Kode ini sudah dipakai pekerja lain di Maryam.')).toBeVisible()
  expect(found.getByText(/K12 dan 2 lagi/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Pindahkan sekarang' })).toBeNull()

  state.problems = [...taken, { kind: 'moved_before', name: '29' }]
  await user.click(screen.getByRole('button', { name: 'Cek dulu' }))
  expect(await screen.findByText(/sudah pernah dipindahkan/)).toBeVisible()
  expect(screen.queryByText(/dipakai pekerja lain/)).toBeNull()
})

it('refuses a file that is something else, or was cut off', async () => {
  const { user } = openPage()
  const field = await screen.findByLabelText('File dari Doubleco')
  await user.upload(field, file('[{'))
  expect(await screen.findByText(/File ini tidak bisa dibaca/)).toBeVisible()
  await user.upload(field, file(asCsv.replace('\nsizes,0,', '\nother,0,')))
  expect(await screen.findByText(/tidak ikut terunduh: sizes/)).toBeVisible()
  await user.upload(field, file(asCsv.replace('tailors,1,', 'tailors,2,')))
  expect(await screen.findByText(/terpotong: tailors/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Cek dulu' })).toBeNull()
})

it('is for owners only', async () => {
  fakeSupabase({ brands: [sampleBrand({ roles: ['admin'] })] }).keepSignedIn()
  openApp('/settings/doubleco')
  expect(
    await screen.findByRole('heading', { name: 'Pindahkan data Doubleco' }),
  ).toBeVisible()
  expect(screen.queryByLabelText('File dari Doubleco')).toBeNull()
})
