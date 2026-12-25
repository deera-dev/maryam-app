import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { StatusBadge } from './status-badge'

it('says the status in words, not only in color', () => {
  render(<StatusBadge status="inProgress" />)
  expect(screen.getByText('Diproses')).toBeVisible()
})
