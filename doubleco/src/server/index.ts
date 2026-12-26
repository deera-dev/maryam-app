import type { Actions } from './action'
import { cashAdvanceActions } from './cash-advances'
import { employeeActions } from './employees'
import { masterDataActions } from './master-data'
import { payrollActions } from './payroll'
import { Rejection } from './rejection'
import { sewingCardActions } from './sewing-cards'
import { workOrderActions } from './work-orders'

const functions: Record<string, Actions> = {
  'cash-advances': cashAdvanceActions,
  employees: employeeActions,
  'master-data': masterDataActions,
  payroll: payrollActions,
  'sewing-cards': sewingCardActions,
  'work-orders': workOrderActions,
}

export async function runAction(functionName: string, action: string, input: unknown) {
  const handle = functions[functionName]?.[action]
  if (!handle) throw new Rejection('UNKNOWN_ACTION')
  return handle(input)
}
