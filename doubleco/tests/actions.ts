import { z } from 'zod'
import * as employees from '../src/features/employees/api/schema'
import * as payroll from '../src/features/payroll/api/schema'
import * as cards from '../src/features/sewing-cards/api/schema'
import * as orders from '../src/features/work-orders/api/schema'
import { saturdayOf, today } from '../src/server/days'
import { callAction } from '../src/shared/lib/bff-action'
import type { AppError } from '../src/shared/types/errors'

export const done = z.looseObject({})
export const payOn = saturdayOf(today())
export const order = {
  orderedOn: today(),
  category: 'M',
  fabric: 'BLACK SWAN',
  fabricCode: 'BLS',
  cutter: 'WAWAN CONTOH',
  pattern: 'P-133',
  combination: 'ORB',
  changeStatus: 'follow_sample',
  changeNotes: null,
  additionalInfo: 'Kancing besar',
  sizes: ['MIDI', 'JUMBO'],
}

export const codeOf = (action: Promise<unknown>) =>
  action.then(
    () => 'accepted',
    (error: AppError) => ('code' in error ? error.code : JSON.stringify(error)),
  )
export const getOrder = (id: string) =>
  callAction('work-orders', 'get', orders.workOrderSchema, { id })
export const scan = (number: string) =>
  callAction('sewing-cards', 'lookup', cards.scannedCardSchema, { number })
export const showPayroll = () =>
  callAction('payroll', 'overview', payroll.payrollOverviewSchema, { payOn })
export const addTailor = (input: object) =>
  callAction('employees', 'save_tailor', employees.savedIdSchema, {
    id: null,
    phone: null,
    notes: null,
    isSampleMaker: false,
    account: null,
    ...input,
  })
