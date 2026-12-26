import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { downloadCsv } from '@/shared/print/csv'
import { Button } from '@/shared/ui/button'
import type { PayLine } from './payroll-requests'

const texts = messages.payrollPrint

function toRows(slips: PayLine[]) {
  return [
    [...texts.transferHeader],
    ...slips.map((slip) => [
      slip.document_number,
      slip.worker_code,
      slip.worker_name,
      slip.account_provider,
      slip.account_number && `'${slip.account_number}`,
      slip.account_holder,
      slip.transfer_amount,
      messages.payroll.statuses[slip.status],
      slip.pieces,
      slip.sewing_wage,
      slip.finishing_wage,
      slip.cutting_wage,
      slip.additions,
      slip.new_advances,
      slip.deductions,
      slip.repayment,
    ]),
  ]
}

export function WeekReports({ payday, lines }: { payday: string; lines: PayLine[] }) {
  const slips = lines.filter(({ wage_payment_id: id }) => id !== null)
  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild variant="outline" size="sm">
        <Link to="/print/payroll/$payday/recap" params={{ payday }}>
          {texts.recap}
        </Link>
      </Button>
      {slips.length > 0 ? (
        <>
          <Button asChild variant="outline" size="sm">
            <Link to="/print/payroll/$payday/slips" params={{ payday }}>
              {texts.slips}
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadCsv(`daftar-transfer-${payday}.csv`, toRows(slips))}
          >
            {texts.transfers}
          </Button>
        </>
      ) : null}
      <Button asChild variant="outline" size="sm">
        <Link to="/print/worker-books">{texts.books}</Link>
      </Button>
    </div>
  )
}
