import { cn } from '@/shared/cn'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { a4Landscape, PaperSheet } from '@/shared/print/paper'
import { PrintHeading } from '@/shared/print/print-heading'
import type { PayLine } from './payroll-requests'
import { type addUp, type LevelRow, moneyColumns, weekdays } from './week-recap'

const texts = messages.payrollPrint
const cell = 'border-[0.2mm] border-current px-[1mm]'
const number = `${cell} text-right tabular-nums`

export type RecapLine = { line: PayLine; levels: LevelRow[] }

type RecapSheetProps = {
  payday: string
  rows: RecapLine[]
  offset: number
  totals: ReturnType<typeof addUp> | null
}

export function RecapSheet({ payday, rows, offset, totals }: RecapSheetProps) {
  const title = texts.recapFor.replace('{date}', formatDay(payday))
  return (
    <PaperSheet paper={a4Landscape} label={title} className="gap-[2mm] px-[7mm] py-[6mm]">
      <PrintHeading title={title} />
      <table className="w-full table-fixed border-collapse text-[2.9mm] leading-none">
        <colgroup>
          <col className="w-[7mm]" />
          <col />
          <col className="w-[7mm]" />
          {weekdays.map((day) => (
            <col key={day} className="w-[9mm]" />
          ))}
          <col className="w-[12mm]" />
          <col className="w-[22mm]" />
          {moneyColumns.map((column) => (
            <col key={column} className="w-[20mm]" />
          ))}
        </colgroup>
        <thead>
          <tr className="h-[7mm] bg-shade/10 font-bold">
            <th className={cell}>{texts.number}</th>
            <th className={cn(cell, 'text-left')}>{messages.worker.name}</th>
            <th className={cell}>{texts.level}</th>
            {weekdays.map((day) => (
              <th key={day} className={cell}>
                {texts.days[day]}
              </th>
            ))}
            <th className={cell}>{texts.pieces}</th>
            <th className={cell}>{texts.wage}</th>
            {moneyColumns.map((column) => (
              <th key={column} className={cell}>
                {texts.columns[column]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ line, levels }, index) => (
            <WorkerRows
              key={line.id}
              line={line}
              levels={levels}
              place={offset + index + 1}
            />
          ))}
          {totals ? (
            <tr className="h-[7mm] bg-shade/10 font-bold">
              <td colSpan={9} className={number}>
                {texts.total}
              </td>
              <td className={cn(cell, 'text-center')}>{formatNumber(totals.pieces)}</td>
              <td className={cell} />
              {totals.money.map((amount, index) => (
                <td key={moneyColumns[index]} className={number}>
                  {formatNumber(amount)}
                </td>
              ))}
            </tr>
          ) : null}
        </tbody>
      </table>
    </PaperSheet>
  )
}

type WorkerRowsProps = { line: PayLine; levels: LevelRow[]; place: number }

function WorkerRows({ line, levels, place }: WorkerRowsProps) {
  return levels.map((row, index) => (
    <tr key={row.level} className="h-[4mm]">
      {index === 0 ? (
        <>
          <td rowSpan={levels.length} className={cn(cell, 'text-center')}>
            {place}
          </td>
          <td rowSpan={levels.length} className={cn(cell, 'truncate font-bold')}>
            {line.worker_code} · {line.worker_name}
          </td>
        </>
      ) : null}
      <td className={cn(cell, 'text-center font-bold')}>
        {messages.printCards.levels[row.level]}
      </td>
      {row.days.map((pieces, day) => (
        <td key={weekdays[day]} className={cn(cell, 'text-center tabular-nums')}>
          {pieces || ''}
        </td>
      ))}
      <td className={cn(cell, 'text-center font-bold tabular-nums')}>
        {row.pieces || ''}
      </td>
      <td className={number}>{row.wage ? formatNumber(row.wage) : ''}</td>
      {index === 0
        ? moneyColumns.map((column) => (
            <td
              key={column}
              rowSpan={levels.length}
              className={cn(number, column === 'transfer_amount' && 'font-bold')}
            >
              {line[column] ? formatNumber(line[column]) : ''}
            </td>
          ))
        : null}
    </tr>
  ))
}
