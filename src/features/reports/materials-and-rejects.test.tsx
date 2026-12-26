import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { modelId, openReport, reportRow } from '../../../tests/fake-report'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const fabricId = '30000000-0000-4000-8000-000000000005'
const reasonId = '30000000-0000-4000-8000-000000000006'

it('goes from a fabric to the models that used it', async () => {
  const { user, asked } = openReport('/reports/materials', {
    fabric: [
      reportRow(
        fabricId,
        { quantity: 16.5, models: 2, cost: 320_000 },
        { name: 'Wolfis', tag: 'yard', record_id: fabricId },
      ),
    ],
    supply: [
      reportRow(
        fabricId,
        { cost: 1 },
        { name: 'Zip', tag: 'crate', record_id: fabricId },
      ),
    ],
    model: [
      reportRow(
        modelId,
        { fabric_cost: 240_000, supply_cost: 0, cost: 240_000 },
        { name: 'W-001-WLF', record_id: modelId },
      ),
    ],
  })
  const fabric = await screen.findByRole('link', { name: /^Wolfis/ })
  expect(fabric).toHaveTextContent('YardTerpakai 16,52 kode')
  await user.click(fabric)
  expect(await screen.findByRole('link', { name: /^W-001-WLF/ })).toHaveAttribute(
    'href',
    `/products/${modelId}?tab=cost`,
  )
  expect(asked()).toMatchObject({ counted_by: 'model', of_id: fabricId })
  await user.selectOptions(screen.getByLabelText('Dihitung per'), 'Alat')
  await waitFor(() => expect(asked()).toMatchObject({ counted_by: 'supply' }))
  expect(await screen.findByRole('link', { name: /^Zip/ })).toBeVisible()
})

it('keeps what materials cost from people without the permission', async () => {
  openReport('/reports/materials', {}, { roles: ['finance'] })
  expect(await screen.findByText(/^Belum ada izin untuk ini/)).toBeVisible()
})

it('opens a reason down to the card or the finishing work', async () => {
  const { user } = openReport('/reports/rejects', {
    worker: [reportRow('unknown', { quantity: 1, sewing_faults: 0, loss: null })],
    reason: [
      reportRow(
        reasonId,
        { quantity: 2, loss: 29_800 },
        { name: 'Jahitan miring', tag: 'sewing_fault', record_id: reasonId },
      ),
    ],
    document: [
      reportRow(
        'a',
        { quantity: 1 },
        { name: 'KJ-1', record_kind: 'sewing_card', record_id: 'a' },
      ),
      reportRow(
        'b',
        { quantity: 1 },
        { name: 'W-001-WLF', record_kind: 'finishing_defect', record_id: modelId },
      ),
      reportRow('c', { quantity: 1 }, { name: 'W-009' }),
    ],
  })
  expect(await screen.findByText('Penjahit tidak dicatat')).toBeVisible()
  expect(screen.queryByText(/^Kerugian dihitung/)).not.toBeInTheDocument()
  await user.selectOptions(screen.getByLabelText('Dihitung per'), 'Penyebab')
  const reason = await screen.findByRole('link', { name: /^Jahitan miring/ })
  expect(reason).toHaveTextContent('Salah jahit')
  expect(screen.getByText(/^Kerugian dihitung/)).toBeVisible()
  await user.click(reason)
  expect(await screen.findByRole('link', { name: /^KJ-1/ })).toHaveAttribute(
    'href',
    '/sewing-cards/a',
  )
  expect(screen.getByRole('link', { name: /^W-001-WLF/ })).toHaveAttribute(
    'href',
    `/finishing/${modelId}`,
  )
  expect(screen.queryByRole('link', { name: /^W-009/ })).not.toBeInTheDocument()
})
