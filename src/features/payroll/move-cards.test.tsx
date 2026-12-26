import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { formatDay } from '@/shared/format'
import { openPayroll } from '../../../tests/fake-payroll'
import { moveWeek, thisPayday } from './payday'

const payday = thisPayday()
const before = moveWeek(payday, -1)

it('moves a card to the week before and points to it until it is locked', async () => {
  const { server, user } = openPayroll(`/payroll/${payday}/sari`)
  await user.click(await screen.findByRole('button', { name: 'Pindah minggu upah' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pindah minggu upah' }))
  const move = sheet.getByRole('button', { name: `Pindah ke Sabtu ${formatDay(before)}` })
  expect(move).toBeDisabled()
  expect(sheet.getAllByRole('button', { name: /^Pindah ke Sabtu/ })).toHaveLength(1)
  expect(sheet.getAllByRole('checkbox')).toHaveLength(1)

  await user.click(sheet.getByLabelText('KJ-2612-0001 · W-001-WLF Midi'))
  await user.click(move)
  expect(
    await screen.findByText(`1 kartu pindah ke Sabtu ${formatDay(before)}`),
  ).toBeVisible()
  expect(server.lastBody('move_cards_to_payday')).toEqual({
    brand_id: expect.any(String),
    sewing_card_ids: ['first'],
    pays_on: before,
  })

  user.history.push(`/payroll/${payday}`)
  await user.click(
    await screen.findByRole('link', { name: `Buka Sabtu ${formatDay(before)}` }),
  )
  expect(
    await screen.findByText(`Sabtu ${formatDay(before)}`, { exact: true }),
  ).toBeVisible()
  expect(screen.queryByText(/upahnya belum dikunci di sana/)).not.toBeInTheDocument()
})

it('offers both weeks around an older one, and all cards at once', async () => {
  const { user } = openPayroll(`/payroll/${before}/sari`)
  await user.click(await screen.findByRole('button', { name: 'Pindah minggu upah' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.click(sheet.getByRole('button', { name: 'Centang semua' }))
  expect(sheet.getByRole('checkbox')).toBeChecked()
  expect(
    sheet.getByRole('button', { name: `Pindah ke Sabtu ${formatDay(payday)}` }),
  ).toBeEnabled()
  expect(sheet.getAllByRole('button', { name: /^Pindah ke Sabtu/ })).toHaveLength(2)
})

it('leaves finance staff without the move', async () => {
  openPayroll(`/payroll/${payday}/sari`, 'finance')
  expect(await screen.findByRole('table', { name: 'Rincian' })).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Pindah minggu upah' }),
  ).not.toBeInTheDocument()
})
