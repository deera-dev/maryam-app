import { expect, it } from 'vitest'
import { enteredPieces, filledPieces } from './typed-pieces'

const typed = JSON.stringify({
  black: { midi: '5', jumbo: '0' },
  white: { midi: '', jumbo: 'x' },
})

it('leaves out sizes typed as 0, but keeps what is not a number', () => {
  expect(enteredPieces(typed)).toEqual([
    { group: 'black', size: 'midi', quantity: 5 },
    { group: 'white', size: 'jumbo', quantity: Number.NaN },
  ])
  expect(filledPieces(typed)).toHaveLength(3)
})
