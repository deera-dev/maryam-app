import { beforeEach, expect, test } from 'vitest'
import { today } from '../src/server/days'
import { callAction } from '../src/shared/lib/bff-action'
import { codeOf, done, getOrder, payOn } from './actions'
import { cutInDoubleco, openBothDoors, pay, saveInDoubleco, sew } from './both-doors'
import { given } from './maryam-side'

const refusedTwin = ['JUST_RECORDED_BY_SOMEONE_ELSE', 'TW001']

async function expectOne(
  doubleco: Promise<unknown>,
  maryam: Promise<unknown>,
  codes: string[],
) {
  const answers = await Promise.all([codeOf(doubleco), codeOf(maryam)])
  const refused = answers.filter((answer) => answer !== 'accepted')
  expect(refused).toHaveLength(1)
  expect(codes).toContain(refused[0])
}

let doors: Awaited<ReturnType<typeof openBothDoors>>
beforeEach(async () => {
  doors = await openBothDoors()
})

test('an order, a cut and a bundle entered twice stay one', async () => {
  const { orderInMaryam, cutInMaryam } = doors
  const pattern = 'P-88'
  await expectOne(saveInDoubleco({ pattern }), orderInMaryam(pattern), refusedTwin)

  const id = await saveInDoubleco()
  await Promise.allSettled([cutInMaryam(id, 20), cutInDoubleco(id, 12, 8)])
  expect((await getOrder(id)).totals.cut).toBe(20)
})

test('a card is handed in and inspected once', async () => {
  const { maryam, cardId, handInFromDoubleco, handInFromMaryam } = doors
  const [number = ''] = await cutInDoubleco(await saveInDoubleco(), 12)
  const sewing_card_id = await cardId(number)
  await expectOne(handInFromDoubleco(number), handInFromMaryam(sewing_card_id), [
    'CARD_ALREADY_SUBMITTED',
    'KJ009',
  ])

  const found = maryam.from('sewing_card_items').select('id')
  const [item] = await given(found.eq('sewing_card_id', sewing_card_id))
  const items = [{ sewing_card_item_id: item?.id, outcome: 'passed', quantity: 12 }]
  const checked = { ok: 12, repairable: 0, defective: 0, notes: null }
  await expectOne(
    sew('inspect', { ...checked, number, inspectedOn: today() }),
    given(
      maryam.rpc('record_inspection', { sewing_card_id, inspected_on: today(), items }),
    ),
    ['INSPECTION_EXCEEDS_QUANTITY', 'IN003'],
  )
})

test('an advance, a bonus and the wages leave once', async () => {
  const { maryam, ids, handInFromDoubleco, payLines } = doors
  const worker = { brand_id: ids.brand, worker_id: ids.sewer, occurred_on: today() }
  const [number = ''] = await cutInDoubleco(await saveInDoubleco(), 12)
  await handInFromDoubleco(number)
  const advance = { tailorId: ids.sewer, amount: 10_000, entryOn: today(), notes: null }
  await expectOne(
    callAction('cash-advances', 'record_advance', done, { ...advance, given: true }),
    given(
      maryam.rpc('record_cash_advance', {
        ...worker,
        kind: 'advance',
        amount: 10_000,
        cash_account_id: ids.cash,
      }),
    ),
    refusedTwin,
  )
  const bonus = { payOn, tailorId: ids.sewer, kind: 'bonus', amount: 5000, notes: null }
  await expectOne(
    pay('add_addition', bonus),
    given(
      maryam.rpc('record_pay_adjustment', {
        ...worker,
        direction: 'addition',
        amount: 5000,
        reason: 'Bonus Sabtu',
      }),
    ),
    refusedTwin,
  )

  await expectOne(
    pay('lock', { payOn, confirmed: true }),
    given(maryam.rpc('close_payroll', { brand_id: ids.brand, pays_on: payOn })),
    ['NOTHING_TO_PAY', 'PAYROLL_LOCKED', 'WP010'],
  )
  const slips = await payLines()
  expect(slips).toMatchObject([{ transfer_amount: 29_000 }])
  const id = slips[0]?.line_id ?? ''
  await expectOne(
    pay('mark_paid', { lineId: id, payOn }),
    given(
      maryam.rpc('pay_wages', {
        wage_payment_ids: [id],
        cash_account_id: ids.cash,
        paid_on: today(),
      }),
    ),
    ['PAYROLL_LINE_ALREADY_PAID', 'WP011'],
  )
  const moved = await given(maryam.from('cash_movements').select('amount'))
  expect(moved.map(({ amount }) => amount).toSorted()).toEqual([-10_000, -29_000])
})
