import type { PayrollLine } from './payroll-overview'

const nameOf = (line: PayrollLine) => ({
  tailor_code: line.worker_code,
  tailor_name: line.worker_name,
})

export const negativeTransfer = (line: PayrollLine, transfer: number) => ({
  code: 'TRANSFER_NEGATIVE',
  ...nameOf(line),
  transfer_amount: transfer,
})

export function closingWarnings(lines: PayrollLine[]) {
  return lines.flatMap((line) => {
    if (line.wage_payment_id) return []
    if (line.transfer_amount < 0) return [negativeTransfer(line, line.transfer_amount)]
    if (line.has_account || line.transfer_amount === 0) return []
    return [{ code: 'MISSING_PAYMENT_ACCOUNT', ...nameOf(line) }]
  })
}
