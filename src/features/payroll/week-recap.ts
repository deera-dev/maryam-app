import type { PayLine } from './payroll-requests'
import type { PayrollDay } from './report-requests'

export const levels = ['easy', 'medium', 'hard'] as const
export type Level = (typeof levels)[number]
export const weekdays = [1, 2, 3, 4, 5, 6] as const

export type LevelRow = { level: Level; days: number[]; pieces: number; wage: number }

export function levelRows(days: PayrollDay[], line: PayLine): LevelRow[] {
  const own = days.filter(
    (day) =>
      day.worker_id === line.worker_id && day.wage_payment_id === line.wage_payment_id,
  )
  return levels.map((level) => {
    const cells = own.filter((day) => day.level === level)
    return {
      level,
      days: weekdays.map((weekday) =>
        cells
          .filter((cell) => cell.weekday === weekday)
          .reduce((sum, cell) => sum + cell.pieces, 0),
      ),
      pieces: cells.reduce((sum, cell) => sum + cell.pieces, 0),
      wage: cells.reduce((sum, cell) => sum + cell.wage, 0),
    }
  })
}

const columns = [
  'sewing_wage',
  'finishing_wage',
  'cutting_wage',
  'additions',
  'deductions',
  'new_advances',
  'repayment',
  'balance_after',
  'transfer_amount',
] as const

export type MoneyColumn = (typeof columns)[number]
export const moneyColumns: readonly MoneyColumn[] = columns

export function addUp(lines: PayLine[]) {
  return {
    pieces: lines.reduce((sum, line) => sum + line.pieces, 0),
    money: columns.map((column) => lines.reduce((sum, line) => sum + line[column], 0)),
  }
}
