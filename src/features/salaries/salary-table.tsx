import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { monthInPath } from './salary-month'
import type { SalaryLine, SalarySort } from './salary-requests'
import { SalaryStatusBadge } from './salary-status'

const texts = messages.salary
const rupiah = (label: string) => `${label} (Rp)`

export function salaryLinePage(line: SalaryLine, month: string) {
  return {
    to: '/salaries/staff/$staffId' as const,
    params: { staffId: line.staff_id },
    search: { month: monthInPath(month) },
  }
}

export function salaryTable(month: string): ListTable<SalaryLine, SalarySort> {
  return {
    label: messages.staff.title,
    sort: 'name',
    name: ({ staff_name }) => staff_name,
    detail: ({ is_closed }) => (is_closed ? texts.accountClosed : ''),
    badge: ({ status }) => <SalaryStatusBadge status={status} />,
    page: (line) => salaryLinePage(line, month),
    columns: [
      { id: 'base', label: rupiah(texts.base), amount: ({ base }) => base || null },
      {
        id: 'allowances',
        label: rupiah(texts.allowances),
        amount: ({ allowances }) => allowances || null,
      },
      {
        id: 'additions',
        label: rupiah(texts.kinds.addition),
        amount: ({ additions }) => additions || null,
      },
      {
        id: 'deductions',
        label: rupiah(texts.allDeductions),
        amount: ({ fixed_deductions, deductions }) =>
          fixed_deductions + deductions || null,
      },
      {
        id: 'repayment',
        label: rupiah(texts.repayment),
        amount: ({ repayment }) => repayment || null,
      },
      {
        id: 'amount',
        label: rupiah(texts.received),
        sort: 'amount',
        amount: ({ status, amount }) => (status === 'unset' ? null : amount),
      },
    ],
  }
}
