import type { PayLine } from './payroll-requests'

type Amounts = Pick<
  PayLine,
  'balance_after' | 'repayment' | 'sewing_wage' | 'additions' | 'deductions'
>

export function repaymentLimits(line: Amounts) {
  const owed = line.balance_after + line.repayment
  const wage = line.sewing_wage + line.additions - line.deductions
  return { owed, wage, most: Math.max(Math.min(owed, wage), 0) }
}
