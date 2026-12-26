import { expect, test } from 'vitest'
import { today } from '../src/server/days'
import { payOn, showPayroll } from './actions'
import { openBothDoors, pay } from './both-doors'
import { given } from './maryam-side'

test('the wage of a cutter is locked and paid from Doubleco too', async () => {
  const { ids, maryam, cutting, orderInMaryam, payLines } = await openBothDoors()
  await given(
    maryam.rpc('save_cutting_rates', {
      brand_id: ids.brand,
      effective_from: today(),
      rates: [{ spreads: 2, amount: 4000 }],
    }),
  )
  const order = await orderInMaryam('P-1')
  await given(maryam.rpc('record_cutting', { ...cutting(order, 20), spreads: 2 }))
  const wage = { transferAmount: 80_000, additionTotal: 80_000 }
  expect(await showPayroll()).toMatchObject({
    status: 'open',
    lines: [{ ...wage, additions: [{ notes: 'Upah potong 20 pcs', isFixed: true }] }],
  })

  await pay('lock', { payOn, confirmed: true })
  const [line] = (await showPayroll()).lines
  await pay('mark_paid', { lineId: line?.id, payOn })
  expect(await payLines()).toMatchObject([{ status: 'paid', transfer_amount: 80_000 }])
})
