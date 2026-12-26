import { beforeAll, expect, test } from 'vitest'
import * as advances from '../src/features/cash-advances/api/schema'
import { tailorHistorySchema, thpSchema } from '../src/features/reports/api'
import * as cards from '../src/features/sewing-cards/api/schema'
import * as orders from '../src/features/work-orders/api/schema'
import { today } from '../src/server/days'
import { callAction } from '../src/shared/lib/bff-action'
import {
  addTailor,
  codeOf,
  done,
  getOrder,
  order,
  payOn,
  scan,
  showPayroll,
} from './actions'
import { addSewingBrand, signInWith } from './sample-user'

const pay = (action: string, input: object) => callAction('payroll', action, done, input)
const sew = (action: string, input: object) =>
  callAction('sewing-cards', action, done, input)

const account = { type: 'bank', provider: 'BCA', number: '0001112223', holder: 'DODI' }
let orderId = ''
let numbers: string[] = []
let tailorId = ''

beforeAll(() => signInWith(addSewingBrand(), ['admin']))

test('a work order becomes cards that are handed in and inspected', async () => {
  const { id } = await callAction('work-orders', 'create', orders.savedIdSchema, order)
  orderId = id
  await callAction('work-orders', 'update', orders.savedIdSchema, {
    ...order,
    id,
    combination: 'ORB, TILE BLUE',
    changeStatus: 'changed',
    changeNotes: 'Lengan lebih panjang',
  })
  const planned = await getOrder(id)
  expect(planned).toMatchObject({
    number: 'W-001-BLS',
    status: 'draft',
    category: 'M',
    fabricCombination: 'ORB, TILE BLUE',
    changeNotes: 'Lengan lebih panjang',
    sizes: ['MIDI', 'JUMBO'],
    isCut: false,
  })

  const issued = await callAction('sewing-cards', 'record_bundles', cards.issuedSchema, {
    workOrderId: id,
    takenOn: today(),
    bundles: [
      { size: 'MIDI', quantity: 12 },
      { size: 'JUMBO', quantity: 9 },
    ],
  })
  numbers = issued.numbers
  expect(numbers).toHaveLength(2)
  const [first = '', second = ''] = numbers
  expect(await getOrder(id)).toMatchObject({
    status: 'sewing',
    isCut: true,
    totals: { cut: 21, assigned: 21, submitted: 0 },
  })

  const tailor = await addTailor({
    code: '29',
    name: 'DODI CONTOH',
    account,
  })
  tailorId = tailor.id
  for (const number of numbers) {
    await sew('submit', {
      number,
      tailorId: tailor.id,
      submittedOn: today(),
      incomplete: false,
      remainingNotes: null,
      confirmed: true,
    })
  }
  expect(await scan(first)).toMatchObject({
    status: 'submitted',
    tailorCode: '29',
    wageAmount: 240_000,
    submittedByName: expect.any(String),
  })
  await sew('update', { number: second, quantity: 10, reason: '' })
  expect((await getOrder(id)).totals.cut).toBe(22)

  const schema = cards.rejectReasonsSchema
  const { reasons } = await callAction('master-data', 'reject_reasons', schema)
  const inspected = { number: first, ok: 11, repairable: 0, defective: 1, notes: null }
  expect(await codeOf(sew('inspect', { ...inspected, inspectedOn: today() }))).toBe(
    'REJECT_REASON_REQUIRED',
  )
  await sew('inspect', {
    ...inspected,
    inspectedOn: today(),
    rejectReasonId: reasons[0]?.id,
  })
  expect((await scan(first)).inspections).toMatchObject([
    { ok: 11, defective: 1, deductionAmount: 20_000, deductionDecision: 'pending' },
  ])
})

test('the week is paid by the numbers of Maryam', async () => {
  const [first = ''] = numbers
  const advance = { tailorId, amount: 100_000, entryOn: today(), notes: null }
  await callAction('cash-advances', 'record_advance', advances.savedIdSchema, {
    ...advance,
    given: true,
  })

  await pay('add_addition', {
    payOn,
    tailorId,
    kind: 'thr',
    amount: 50_000,
    notes: 'Lebaran',
  })
  await pay('set_samples', {
    payOn,
    tailorId,
    high: 2,
    low: 1,
  })
  const [open] = (await showPayroll()).lines
  await pay('set_repayment', {
    lineId: open?.id,
    payOn,
    amount: 40_000,
  })
  expect((await showPayroll()).lines).toMatchObject([
    {
      code: '29',
      grossWage: 440_000,
      additionTotal: 300_000,
      advanceRepayment: 40_000,
      advanceBalance: 100_000,
      transferAmount: 700_000,
      samples: { high: 2, low: 1, amount: 250_000 },
      additions: [{ kind: 'thr', amount: 50_000, notes: 'Lebaran' }],
      account: { provider: 'BCA' },
    },
  ])

  await pay('lock', {
    payOn,
    confirmed: true,
  })
  const locked = await showPayroll()
  expect(locked).toMatchObject({
    status: 'locked',
    totals: { transfer: 700_000, paid: 0 },
  })
  const slip = { lineId: locked.lines[0]?.id, payOn }
  await pay('mark_paid', slip)
  expect((await showPayroll()).lines).toMatchObject([
    { status: 'paid', transferAmount: 700_000, cards: [{}, {}] },
  ])
  expect(await scan(first)).toMatchObject({ status: 'paid' })
  const ledger = await callAction('cash-advances', 'ledger', advances.ledgerSchema, {
    tailorId,
  })
  expect(ledger.tailor.balance).toBe(60_000)

  const book = await callAction('payroll', 'tailor_history', tailorHistorySchema, {
    tailorId: null,
    from: '2026-01-01',
    to: payOn,
  })
  expect(book.tailors).toMatchObject([
    { code: '29', weeks: [{ payOn, wage: 740_000, repayment: 40_000, balance: 60_000 }] },
  ])
  const thp = await callAction('work-orders', 'thp', thpSchema, { id: orderId })
  expect(thp.sizes.map(({ name, rows }) => [name, rows[0]?.okQuantity])).toEqual([
    ['MIDI', 11],
    ['JUMBO', null],
  ])

  expect(
    await codeOf(
      callAction('work-orders', 'force_delete', done, {
        id: orderId,
        reason: 'Salah input',
      }),
    ),
  ).toBe('WORK_ORDER_HAS_PAID_CARDS')
  await pay('unlock', {
    payOn,
    reason: 'Salah',
  })
  expect((await showPayroll()).status).toBe('open')
  expect(await scan(first)).toMatchObject({ status: 'submitted' })
})
