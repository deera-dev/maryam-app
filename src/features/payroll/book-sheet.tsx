import { cn } from '@/shared/cn'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { a4Portrait, PaperSheet } from '@/shared/print/paper'
import { PrintHeading } from '@/shared/print/print-heading'
import type { BookWeek, WorkerBook } from './report-requests'

const texts = messages.payrollPrint
const cell = 'border-[0.2mm] border-current px-[1.5mm]'
const number = `${cell} text-right tabular-nums`

type BookSheetProps = {
  book: WorkerBook
  weeks: BookWeek[]
  range: { from: string; until: string }
  offset: number
  isLast: boolean
}

export function BookSheet({ book, weeks, range, offset, isLast }: BookSheetProps) {
  const total = (read: (week: BookWeek) => number) =>
    formatNumber(book.weeks.reduce((sum, week) => sum + read(week), 0))
  const name = `${book.worker_code} · ${book.worker_name}`

  return (
    <PaperSheet paper={a4Portrait} label={name} className="gap-[4mm] p-[12mm]">
      <PrintHeading
        title={texts.bookOf.replace('{name}', name)}
        detail={`${formatDay(range.from)} - ${formatDay(range.until)}`}
      />
      <p className="text-[3.2mm]">
        {book.account_number
          ? `${book.account_provider} ${book.account_number}, ${messages.worker.holder.replace('{name}', book.account_holder ?? '')}`
          : messages.worker.noAccount}
      </p>
      <table className="w-full table-fixed border-collapse text-[3.2mm] leading-tight">
        <thead>
          <tr className="h-[7mm] bg-shade/10 font-bold">
            <th className={cn(cell, 'w-[11mm]')}>{texts.number}</th>
            <th className={cell}>{texts.week}</th>
            <th className={cell}>{messages.cashAdvance.title}</th>
            <th className={cell}>{texts.wage}</th>
            <th className={cell}>{texts.repaid}</th>
            <th className={cell}>{messages.cashAdvance.left}</th>
          </tr>
        </thead>
        <tbody>
          {offset === 0 && book.opening_balance !== 0 ? (
            <tr className="h-[5.5mm]">
              <td className={cell} />
              <td className={cell} colSpan={4}>
                {texts.owedBefore}
              </td>
              <td className={number}>{formatNumber(book.opening_balance)}</td>
            </tr>
          ) : null}
          {weeks.map((week, index) => (
            <tr key={week.pays_on} className="h-[5.5mm]">
              <td className={cn(cell, 'text-center')}>{offset + index + 1}</td>
              <td className={cell}>{formatDay(week.pays_on)}</td>
              <td className={number}>{week.advance ? formatNumber(week.advance) : ''}</td>
              <td className={number}>{week.wage ? formatNumber(week.wage) : ''}</td>
              <td className={number}>
                {week.repayment ? formatNumber(week.repayment) : ''}
              </td>
              <td className={cn(number, 'font-bold')}>{formatNumber(week.balance)}</td>
            </tr>
          ))}
          {isLast ? (
            <tr className="h-[6.5mm] bg-shade/10 font-bold">
              <td colSpan={2} className={number}>
                {texts.total}
              </td>
              <td className={number}>{total(({ advance }) => advance)}</td>
              <td className={number}>{total(({ wage }) => wage)}</td>
              <td className={number}>{total(({ repayment }) => repayment)}</td>
              <td className={number}>
                {formatNumber(book.weeks.at(-1)?.balance ?? book.opening_balance)}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </PaperSheet>
  )
}
