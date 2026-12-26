import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { SalaryLine } from './salary-requests'

const texts = messages.salary

export type Typed = Record<string, string>

export function netSalary({ amount, repayment }: SalaryLine) {
  return amount + repayment
}

export function readPayment(line: SalaryLine, typed: Typed) {
  const text = typed[line.staff_id] ?? (line.repayment ? String(line.repayment) : '')
  const repayment = Number(text)
  const net = netSalary(line)
  const most = Math.max(0, Math.min(line.balance, net))
  return {
    line,
    text,
    repayment,
    amount: net - repayment,
    error:
      repayment > most
        ? texts.checkRepayment.replace('{amount}', formatRupiah(most))
        : undefined,
  }
}
