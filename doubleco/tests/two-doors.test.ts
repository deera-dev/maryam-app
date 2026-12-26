import { beforeEach, expect, test } from 'vitest'
import { ledgerSchema } from '../src/features/cash-advances/api/schema'
import { today } from '../src/server/days'
import { callAction } from '../src/shared/lib/bff-action'
import { addTailor, codeOf, done, getOrder, payOn, scan, showPayroll } from './actions'
import {
  cutInDoubleco,
  openBothDoors,
  pay,
  reason,
  saveInDoubleco,
  sew,
} from './both-doors'
import { given, refusedBy } from './maryam-side'

let doors: Awaited<ReturnType<typeof openBothDoors>>
beforeEach(async () => {
  doors = await openBothDoors()
})

test('orders and cuts go on in the other app', async () => {
  const { maryam, cutting, orderInMaryam, modelOf, cardId } = doors
  const first = await saveInDoubleco()
  await given(maryam.rpc('void_work_order', { work_order_id: first, reason }))
  expect((await getOrder(first)).status).toBe('cancelled')

  const second = await orderInMaryam('P-9')
  expect(await getOrder(second)).toMatchObject({ status: 'draft', patternCode: 'P-9' })
  await saveInDoubleco({ id: second, pattern: 'P-10' })
  const [one = '', two = ''] = await cutInDoubleco(second, 12, 8)
  expect(await getOrder(second)).toMatchObject({ patternCode: 'P-10', isCut: true })
  expect(await refusedBy(maryam.rpc('record_cutting', cutting(second, 20)))).toBe('WO002')

  const product_model_id = await modelOf(second)
  const voidCut = () => maryam.rpc('void_cutting', { product_model_id, reason })
  expect(await refusedBy(voidCut())).not.toBe('accepted')
  await sew('cancel', { number: one, reason })
  const sewing_card_id = await cardId(two)
  await given(maryam.rpc('void_sewing_card', { sewing_card_id, reason }))
  await given(voidCut())
  expect((await getOrder(second)).isCut).toBe(false)
})

test('a cut counted in Maryam gets its cards in Doubleco, never more pieces', async () => {
  const { maryam, ids, orderInMaryam, cutInMaryam } = doors
  const id = await orderInMaryam('P-11')
  const product_model_id = await cutInMaryam(id, 20)
  expect(await codeOf(cutInDoubleco(id, 12, 8))).toBe('PRODUCT_CATEGORY_MISSING')
  const { productId } = await getOrder(id)
  await callAction('master-data', 'save_product', done, { id: productId, category: 'M' })
  await cutInDoubleco(id, 12, 8)
  expect(await getOrder(id)).toMatchObject({ totals: { cut: 20, assigned: 20 } })
  expect(await codeOf(cutInDoubleco(id, 5))).toBe('QUANTITY_EXCEEDS_CUT')

  await given(
    maryam.rpc('correct_cutting', {
      product_model_id,
      cut_on: today(),
      usages: [{ colorway_id: ids.black, quantity: 6 }],
      results: [{ colorway_id: ids.black, size_id: ids.midi, quantity: 25 }],
      reason,
    }),
  )
  await cutInDoubleco(id, 5)
  expect(await getOrder(id)).toMatchObject({ totals: { cut: 25, assigned: 25 } })
})

test('cards go on in the other app', async () => {
  const { maryam, ids, cardId, handInFromDoubleco, handInFromMaryam } = doors
  const order = await saveInDoubleco()
  const numbers = await cutInDoubleco(order, 12, 8, 6, 5)
  const [a = '', b = '', c = '', d = ''] = numbers
  await handInFromMaryam(await cardId(a))
  expect(await scan(a)).toMatchObject({ status: 'submitted', tailorCode: '29' })
  const checked = { rejectReasonId: ids.fault, notes: null, inspectedOn: today() }
  await sew('inspect', { ...checked, number: a, ok: 11, repairable: 1, defective: 0 })
  expect(
    await given(maryam.rpc('get_card_inspection', { sewing_card_id: await cardId(a) })),
  ).toMatchObject([{ rounds: [{ lines: [{ quantity: 11 }, { outcome: 'repair' }] }] }])

  await given(
    maryam.rpc('record_hand_ins', {
      brand_id: ids.brand,
      handed_in_on: today(),
      worker_id: ids.sewer,
      cards: [
        { sewing_card_id: await cardId(b), is_incomplete: false, faults: [] },
        {
          sewing_card_id: await cardId(c),
          is_incomplete: true,
          incomplete_note: 'Kurang',
        },
      ],
    }),
  )
  expect((await scan(b)).inspections).toMatchObject([{ ok: 8 }])
  expect(await scan(c)).toMatchObject({
    remainingPending: true,
    remainingNotes: 'Kurang',
  })
  await sew('deliver_remaining', { number: c })
  await sew('delete_inspection', { number: b, reason })
  await sew('unsubmit', { number: b, reason })
  expect((await scan(b)).status).toBe('taken')

  await handInFromDoubleco(d)
  const sewing_card_id = await cardId(d)
  await given(maryam.rpc('undo_sewing_card_hand_in', { sewing_card_id, reason }))
  await sew('update', { number: d, quantity: 7, reason })
  const [item] = await given(
    maryam
      .from('sewing_card_items')
      .select('cutting_results(fabric_colorway_id)')
      .eq('sewing_card_id', sewing_card_id),
  )
  const colors = [{ id: item?.cutting_results?.fabric_colorway_id, quantity: 4 }]
  await given(maryam.rpc('correct_sewing_card', { sewing_card_id, colors, reason }))
  expect((await getOrder(order)).totals.cut).toBe(30)
})

test('advances go on in the other app', async () => {
  const { maryam, ids } = doors
  const advance = { tailorId: ids.sewer, amount: 10_000, entryOn: today(), notes: null }
  await callAction('cash-advances', 'record_advance', done, advance)
  await given(
    maryam.rpc('record_cash_advance', {
      brand_id: ids.brand,
      worker_id: ids.sewer,
      kind: 'advance',
      amount: 7000,
      occurred_on: today(),
    }),
  )
  const read = () =>
    callAction('cash-advances', 'ledger', ledgerSchema, { tailorId: ids.sewer })
  const find = async (amount: number) =>
    (await read()).entries.find((entry) => entry.amount === amount)?.id ?? ''
  const corrected = { ...advance, id: await find(7000), amount: 5000, reason }
  await callAction('cash-advances', 'update_entry', done, corrected)
  const cash_advance_movement_id = await find(10_000)
  await given(maryam.rpc('void_cash_advance', { cash_advance_movement_id, reason }))
  expect((await read()).tailor.balance).toBe(5000)
})

test('a payroll closed for one person in Maryam goes on in Doubleco', async () => {
  const { maryam, ids, payLines, handInFromDoubleco } = doors
  const other = await addTailor({ code: '30', name: 'RINA' })
  const [a = '', b = ''] = await cutInDoubleco(await saveInDoubleco(), 12, 8)
  await handInFromDoubleco(a)
  await handInFromDoubleco(b, other.id)
  const week = { brand_id: ids.brand, pays_on: payOn }
  await given(maryam.rpc('close_payroll', { ...week, worker_ids: [ids.sewer] }))

  const partly = await showPayroll()
  expect(partly.status).toBe('open')
  expect(partly.lines).toMatchObject([
    { code: '29', isLocked: true, grossWage: 24_000 },
    { code: '30', isLocked: false, grossWage: 16_000 },
  ])
  const lineId = partly.lines[0]?.id ?? ''
  expect(await codeOf(pay('set_repayment', { lineId, payOn, amount: 1 }))).toBe(
    'PAYROLL_LOCKED',
  )
  await pay('mark_paid', { lineId, payOn })
  await pay('lock', { payOn, confirmed: true })
  expect(await showPayroll()).toMatchObject({ status: 'locked', totals: { paid: 1 } })
  expect(await payLines()).toMatchObject([{ status: 'paid' }, { status: 'unpaid' }])

  await given(maryam.rpc('undo_wage_paid', { wage_payment_id: lineId, reason }))
  await given(maryam.rpc('void_wage_payment', { wage_payment_id: lineId, reason }))
  expect((await showPayroll()).lines.map(({ isLocked }) => isLocked)).toEqual([
    false,
    true,
  ])
})
