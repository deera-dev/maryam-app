import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { PayLine } from './payroll-requests'

const texts = messages.payroll

type Amounts = Pick<
  PayLine,
  | 'balance_after'
  | 'repayment'
  | 'sewing_wage'
  | 'additions'
  | 'deductions'
  | 'new_advances'
>

export function repaymentLimits(line: Amounts) {
  const owed = line.balance_after + line.repayment
  const wage = line.sewing_wage + line.additions - line.deductions
  return { owed: Math.max(owed, 0), wage }
}

export function checkRepayment(line: Amounts, amount: number) {
  const { owed, wage } = repaymentLimits(line)
  const over = amount - wage
  const brought = over - line.new_advances
  if (amount > owed) {
    return {
      error: texts.checkRepayment.replace('{amount}', formatRupiah(owed)),
      isAbove: false,
    }
  }
  if (over <= 0) return { isAbove: false }
  const [text, rest] =
    brought > 0 ? [texts.aboveWage, brought] : [texts.aboveWageAdvanced, over]
  return { isAbove: true, warning: text.replace('{amount}', formatRupiah(rest)) }
}
