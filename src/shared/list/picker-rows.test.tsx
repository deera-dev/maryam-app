import { screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { fakeMasters } from '../../../tests/fake-masters'
import { openPayroll } from '../../../tests/fake-payroll'
import { openApp } from '../../../tests/fake-supabase'

const onLaptop = () =>
  vi
    .spyOn(window, 'matchMedia')
    .mockImplementation((media) => ({ matches: true, media }) as MediaQueryList)

it('picks the only match with Enter', async () => {
  const laptop = onLaptop()
  const { user } = openPayroll('/pay-adjustments/new')
  await user.click(await screen.findByLabelText('Pekerja'))
  expect(await screen.findByRole('searchbox')).toHaveFocus()
  await user.keyboard('sar{Enter}')
  expect(await screen.findByText('29 · Sari')).toBeVisible()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  laptop.mockRestore()
})

it('moves to the first of several matches, and on with the arrows', async () => {
  const server = fakeMasters(
    'workers',
    ['Sari', 'Sardi'].map((name, index) => ({
      id: name,
      code: String(index + 1),
      name,
      archived_at: null,
    })),
  )
  server.state.answers['GET /rest/v1/workers'] = () => [{ code: '2', name: 'Sardi' }]
  const user = openApp('/pay-adjustments/new')
  await user.click(await screen.findByLabelText('Pekerja'))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByRole('searchbox'), 'sar{Enter}')
  const first = await sheet.findByRole('button', { name: '1 · Sari' })
  await vi.waitFor(() => expect(first).toHaveFocus())
  await user.keyboard('{ArrowUp}')
  expect(sheet.getByRole('searchbox')).toHaveFocus()
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
  expect(await screen.findByText('2 · Sardi')).toBeVisible()
})
