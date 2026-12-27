import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it } from 'vitest'
import { MoneyField } from './money-field'

function Amount() {
  const [value, setValue] = useState('')
  return <MoneyField label="Jumlah" value={value} onChange={setValue} />
}

it.each([
  ['Rp 12.500,00', '12.500'],
  ['1.000.000,00', '1.000.000'],
  ['12500.00', '12.500'],
  ['Rp 12.500', '12.500'],
  ['1,250,000', '1.250.000'],
])('reads a pasted %s as %s', async (pasted, shown) => {
  const user = userEvent.setup()
  render(<Amount />)
  await user.click(screen.getByLabelText('Jumlah'))
  await user.paste(pasted)
  expect(screen.getByLabelText('Jumlah')).toHaveValue(`Rp ${shown}`)
})
