import { randomUUID } from 'node:crypto'
import { beforeAll, expect, test } from 'vitest'
import * as advances from '../src/features/cash-advances/api/schema'
import * as employees from '../src/features/employees/api/schema'
import { masterDataSchema } from '../src/features/master-data/api/schema'
import * as payroll from '../src/features/payroll/api/schema'
import * as cards from '../src/features/sewing-cards/api/schema'
import * as orders from '../src/features/work-orders/api/schema'
import { today } from '../src/server/days'
import { callAction } from '../src/shared/lib/bff-action'
import { addTailor, codeOf, done, getOrder, order, scan } from './actions'
import { addSewingBrand, signInWith } from './sample-user'

const subdomain = addSewingBrand()

beforeAll(async () => {
  await signInWith(subdomain, ['admin'])
  const { id } = await callAction('work-orders', 'create', orders.savedIdSchema, order)
  const bundles = [{ size: 'MIDI', quantity: 12 }]
  const input = { workOrderId: id, takenOn: today(), bundles }
  await callAction('sewing-cards', 'record_bundles', cards.issuedSchema, input)
  await addTailor({ code: '29', name: 'DODI CONTOH' })
})

test('every list answers in the shape its screen reads', async () => {
  await callAction('master-data', 'overview', masterDataSchema)
  await callAction('sewing-cards', 'board', cards.boardSchema)
  await callAction('sewing-cards', 'scan_options', cards.scanOptionsSchema)
  await callAction('work-orders', 'form_options', orders.formOptionsSchema)
  await callAction('payroll', 'tailor_options', payroll.payrollTailorsSchema)
  await callAction('cash-advances', 'overview', advances.overviewSchema)
  const wos = await callAction('work-orders', 'list', orders.workOrderListSchema, {
    status: 'all',
  })
  expect(wos.total).toBe(1)
  const kj = await callAction('sewing-cards', 'list', cards.cardListSchema, {
    status: 'all',
    search: 'w-001',
  })
  expect(kj.total).toBe(1)
  const people = await callAction('employees', 'list', employees.employeeListSchema)
  expect(people.employees.map(({ type }) => type)).toEqual(['tailor', 'cutter'])
})

test('what is missing or not allowed is explained', async () => {
  expect(await codeOf(addTailor({ code: '30', name: 'DODI CONTOH' }))).toBe(
    'CONFIRMATION_REQUIRED',
  )
  expect(await codeOf(addTailor({ code: '29', name: 'RINA LAIN' }))).toBe(
    'TAILOR_CODE_TAKEN',
  )
  const board = await callAction('work-orders', 'list', orders.workOrderListSchema)
  const id = board.workOrders[0]?.id
  expect(await codeOf(callAction('work-orders', 'update', done, { ...order, id }))).toBe(
    'WORK_ORDER_ALREADY_CUT',
  )
  expect(await codeOf(getOrder(randomUUID()))).toBe('WORK_ORDER_NOT_FOUND')
  expect(await codeOf(scan('KJ-0000-9999'))).toBe('CARD_NOT_FOUND')
  await signInWith(subdomain, ['sewing'])
  expect(
    await codeOf(callAction('work-orders', 'create', done, { ...order, cutter: 'BARU' })),
  ).toBe('FORBIDDEN')
  await signInWith(subdomain, ['cutting'])
  expect(
    await codeOf(callAction('work-orders', 'create', done, { ...order, cutter: 'BARU' })),
  ).toBe('NEW_NAME_NEEDS_ADMIN')
})
