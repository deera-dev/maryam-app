import type { PayrollLine } from './payroll-overview'

type Wages = Pick<
  PayrollLine,
  | 'line_id'
  | 'sewing_wage'
  | 'finishing_wage'
  | 'finishing_pieces'
  | 'cutting_wage'
  | 'cutting_pieces'
  | 'additions'
  | 'deductions'
  | 'repayment'
  | 'new_advances'
  | 'transfer_amount'
>

export function fixedAdditions(line: Wages) {
  const otherWage =
    line.transfer_amount +
    line.repayment +
    line.deductions -
    line.new_advances -
    line.additions -
    line.finishing_wage -
    line.cutting_wage -
    line.sewing_wage
  return [
    { amount: line.finishing_wage, notes: `Upah finishing ${line.finishing_pieces} pcs` },
    { amount: line.cutting_wage, notes: `Upah potong ${line.cutting_pieces} pcs` },
    { amount: otherWage, notes: 'Upah lain, rinciannya di Maryam' },
  ]
    .filter(({ amount }) => amount !== 0)
    .map((addition) => ({ ...addition, id: line.line_id, kind: 'other', isFixed: true }))
}
