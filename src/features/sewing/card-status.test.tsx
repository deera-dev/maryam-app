import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CardStatusBadge } from './card-status'

it.each([
  ['handed_in', false, 'Sudah setor'],
  ['handed_in', true, 'Sudah diperiksa'],
  ['incomplete', true, 'Belum tuntas'],
] as const)('shows a card that is %s, inspected %s', (status, isInspected, label) => {
  render(<CardStatusBadge status={status} isInspected={isInspected} />)
  expect(screen.getByText(label)).toBeVisible()
})
