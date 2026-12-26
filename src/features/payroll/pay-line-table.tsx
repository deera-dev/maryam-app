import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { PayStatusBadge } from './pay-status'
import type { PayLine, PayrollSort } from './payroll-requests'

const texts = messages.payroll
const rupiah = (label: string) => `${label} (Rp)`

export function payLinePage(line: PayLine, payday: string) {
  return line.wage_payment_id
    ? {
        to: '/payroll/slips/$slipId' as const,
        params: { slipId: line.wage_payment_id },
      }
    : {
        to: '/payroll/$payday/$workerId' as const,
        params: { payday, workerId: line.worker_id },
      }
}

export function payLineTable(payday: string): ListTable<PayLine, PayrollSort> {
  return {
    label: messages.worker.title,
    sort: 'name',
    name: ({ worker_code, worker_name }) => `${worker_code} · ${worker_name}`,
    detail: ({ has_account }) => (has_account ? '' : messages.worker.noAccount),
    badge: ({ status }) => <PayStatusBadge status={status} />,
    page: (line) => payLinePage(line, payday),
    columns: [
      {
        id: 'pieces',
        label: texts.pieces,
        sort: 'pieces',
        amount: ({ pieces, cutting_pieces }) => pieces || cutting_pieces,
      },
      {
        id: 'wage',
        label: rupiah(texts.sewingWage),
        amount: ({ sewing_wage }) => sewing_wage || null,
      },
      {
        id: 'finishing-wage',
        label: rupiah(texts.finishingWage),
        amount: ({ finishing_wage }) => finishing_wage || null,
      },
      {
        id: 'cutting-wage',
        label: rupiah(texts.cuttingWage),
        amount: ({ cutting_wage }) => cutting_wage || null,
      },
      {
        id: 'additions',
        label: rupiah(texts.additions),
        amount: ({ additions }) => additions || null,
      },
      {
        id: 'deductions',
        label: rupiah(texts.deductions),
        amount: ({ deductions }) => deductions || null,
      },
      {
        id: 'repayment',
        label: rupiah(texts.repayment),
        amount: ({ repayment }) => repayment || null,
      },
      {
        id: 'new-advances',
        label: rupiah(texts.newAdvances),
        amount: ({ new_advances }) => new_advances || null,
      },
      {
        id: 'transfer',
        label: rupiah(texts.transfer),
        sort: 'transfer',
        amount: ({ transfer_amount }) => transfer_amount,
      },
    ],
  }
}
